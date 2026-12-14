import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { unlink } from "node:fs/promises";
import { randomUUID } from "node:crypto";

const R2_KEY_PREFIX = "scorp/";
const LEGACY_R2_KEY_PREFIX = "seocorp/";

/** Clé objet (R2) ou `local:` → chemin relatif média API. */
export function scorpMediaRelativeFromStorageKey(storageKey: string): string {
  if (storageKey.startsWith("local:")) {
    return storageKey.slice("local:".length);
  }
  const stripped = storageKey.replace(/^[^/]+\//, "");
  return stripped.startsWith("/") ? stripped.slice(1) : stripped;
}
function resolveLocalRoot(): string {
  const envRoot = process.env.SCORP_LOCAL_STORAGE_ROOT?.trim();
  if (envRoot) return envRoot.replace(/\/$/, "");
  return path.join(process.cwd(), "storage", "scorp");
}

function localRoots(): string[] {
  const primary = resolveLocalRoot();
  const cwd = process.cwd();
  const roots = new Set<string>([
    primary,
    path.join(cwd, "storage", "scorp"),
    path.join(cwd, "storage", "kingston"),
    path.join(cwd, "storage", "seocorp"),
  ]);
  return [...roots];
}

const LEGACY_LOCAL_ROOTS = [
  "storage/kingston",
  "storage/seocorp",
];

let r2Client: S3Client | null = null;

export function isScorpR2Enabled(): boolean {
  return Boolean(
    process.env.R2_ACCOUNT_ID?.trim() &&
      process.env.R2_ACCESS_KEY_ID?.trim() &&
      process.env.R2_SECRET_ACCESS_KEY?.trim() &&
      process.env.R2_BUCKET_NAME?.trim(),
  );
}

function getR2Client(): S3Client {
  if (r2Client) return r2Client;
  const accountId = process.env.R2_ACCOUNT_ID!.trim();
  r2Client = new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID!.trim(),
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!.trim(),
    },
  });
  return r2Client;
}

function r2Bucket(): string {
  return process.env.R2_BUCKET_NAME!.trim();
}

export function scorpObjectKey(relativePath: string): string {
  return `${R2_KEY_PREFIX}${relativePath.replace(/^\/+/, "")}`;
}

function legacyScorpObjectKey(relativePath: string): string {
  return `${LEGACY_R2_KEY_PREFIX}${relativePath.replace(/^\/+/, "")}`;
}

function localPath(relativePath: string): string {
  return path.join(resolveLocalRoot(), relativePath);
}

/** Écriture à chemin relatif fixe (écrase l’objet existant). */
export async function saveScorpBinaryAtKey(relativePath: string, mimeType: string, data: Buffer): Promise<string> {
  const relative = relativePath.replace(/^\/+/, "");
  if (isScorpR2Enabled()) {
    await getR2Client().send(
      new PutObjectCommand({
        Bucket: r2Bucket(),
        Key: scorpObjectKey(relative),
        Body: data,
        ContentType: mimeType,
      }),
    );
    return scorpObjectKey(relative);
  }
  const full = localPath(relative);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, data);
  return `local:${relative}`;
}

export async function saveScorpBinary(
  parentType: string,
  parentId: string,
  mimeType: string,
  data: Buffer,
): Promise<string> {
  const ext = mimeType.split("/")[1]?.replace(/[^a-z0-9]/gi, "") || "bin";
  const relative = `${parentType}/${parentId}/${randomUUID()}.${ext}`;
  if (isScorpR2Enabled()) {
    await getR2Client().send(
      new PutObjectCommand({
        Bucket: r2Bucket(),
        Key: scorpObjectKey(relative),
        Body: data,
        ContentType: mimeType,
      }),
    );
    return scorpObjectKey(relative);
  }
  const full = localPath(relative);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, data);
  return `local:${relative}`;
}

export function isPublicAvatarMediaPath(segments: string[]): boolean {
  if (segments.length < 3 || segments[0] !== "avatars") return false;
  if (segments.some((s) => s === ".." || s === "." || s.includes("\0") || s.includes("/") || s.includes("\\"))) {
    return false;
  }
  const fileName = segments[segments.length - 1] ?? "";
  if (!/^[a-zA-Z0-9._-]+$/.test(fileName)) return false;
  return true;
}

function pathUnderRoot(resolved: string, root: string): boolean {
  return resolved.startsWith(path.resolve(root));
}

/** Chemins relatifs autorisés pour readScorpMedia (whitelist sécurité). */
export function isAllowedScorpMediaRelativePath(relativePath: string): boolean {
  const normalized = path.posix.normalize(relativePath.replace(/\\/g, "/"));
  if (normalized.startsWith("..")) return false;
  return (
    normalized.startsWith("avatars/") ||
    /^orgs\/[a-z0-9]+\/logo\.(png|jpg|jpeg|webp)$/i.test(normalized) ||
    /^orgs\/[a-z0-9]+\/signature\.(png|jpg|jpeg|webp)$/i.test(normalized) ||
    (normalized.startsWith("contracts/") &&
      (/^contracts\/[a-z0-9]+\/sheet\.(jpg|jpeg|png)$/i.test(normalized) ||
        /^contracts\/[a-z0-9]+\/certified\.pdf$/i.test(normalized) ||
        /^contracts\/[a-z0-9]+\/(full|fiche)\/page-\d{3}\.jpg$/i.test(normalized) ||
        /^contracts\/[a-z0-9]+\/(full|fiche)\/sheet-stacked\.jpg$/i.test(normalized) ||
        /^contracts\/[a-z0-9]+\/page-\d{3}\.jpg$/i.test(normalized))) ||
    /^engagements\/[a-z0-9]+\/v\d+\.pdf$/i.test(normalized) ||
    /^engagements\/[a-z0-9]+\/v\d+\/page-\d{3}\.jpg$/i.test(normalized) ||
    /^engagements\/[a-z0-9]+\/v\d+\/sheet-stacked\.jpg$/i.test(normalized) ||
    /^sentence-sheets\/[a-zA-Z0-9-]+\/sheet\.jpg$/i.test(normalized) ||
    /^sentence-evaluations\/[a-zA-Z0-9-]+\/sheet\.jpg$/i.test(normalized) ||
    /^commis\/bordereau\/[a-zA-Z0-9-]+\/sheet\.jpg$/i.test(normalized) ||
    (normalized.startsWith("inbox/") &&
      /^inbox\/[a-z0-9]+\/[a-f0-9-]{36}-.+$/i.test(normalized)) ||
    (normalized.startsWith("matters/") &&
      (/^matters\/[a-z0-9]+\/evidence\/[a-z0-9-]+\.(jpg|jpeg|png|webp)$/i.test(normalized) ||
        /^matters\/[a-z0-9]+\/(audience-kit|plea-offer|summons|evidence-roll)\/[a-f0-9-]+\.jpg$/i.test(
          normalized,
        ))) ||
    /^legal-acts\/[a-z0-9]+\/rev-\d+\/page-\d+\.jpg$/i.test(normalized) ||
    (normalized.startsWith("b2b/") &&
      (/^b2b\/[a-z0-9]+\/certified\.pdf$/i.test(normalized) ||
        /^b2b\/[a-z0-9]+\/full\/page-\d{3}\.jpg$/i.test(normalized) ||
        /^b2b\/[a-z0-9]+\/full\/sheet-stacked\.jpg$/i.test(normalized))) ||
    /^hosted\/[a-z0-9]+\.(png|jpg|jpeg|webp|gif)$/i.test(normalized)
  );
}

export async function readScorpMedia(
  relativePath: string,
): Promise<{ data: Buffer; mimeType: string } | null> {
  const normalized = path.posix.normalize(relativePath.replace(/\\/g, "/"));
  if (!isAllowedScorpMediaRelativePath(normalized)) {
    return null;
  }
  const ext = path.extname(normalized).slice(1).toLowerCase();
  const mimeByExt: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
    gif: "image/gif",
    pdf: "application/pdf",
  };
  const mimeType = mimeByExt[ext] ?? "application/octet-stream";

  if (isScorpR2Enabled()) {
    const keys = [scorpObjectKey(normalized), legacyScorpObjectKey(normalized)];
    for (const key of keys) {
      try {
        const res = await getR2Client().send(new GetObjectCommand({ Bucket: r2Bucket(), Key: key }));
        const body = res.Body;
        if (!body) continue;
        const chunks: Uint8Array[] = [];
        for await (const chunk of body as AsyncIterable<Uint8Array>) {
          chunks.push(chunk);
        }
        return { data: Buffer.concat(chunks), mimeType: res.ContentType ?? mimeType };
      } catch {
        continue;
      }
    }
    return null;
  }

  const candidates: string[] = [];
  for (const root of localRoots()) {
    candidates.push(path.join(root, normalized));
  }
  for (const legacyRel of LEGACY_LOCAL_ROOTS) {
    candidates.push(path.join(process.cwd(), legacyRel, normalized));
  }

  for (const candidate of candidates) {
    const resolved = path.resolve(candidate);
    const allowed = localRoots().some((root) => pathUnderRoot(resolved, path.resolve(root))) ||
      LEGACY_LOCAL_ROOTS.some((legacyRel) =>
        pathUnderRoot(resolved, path.resolve(process.cwd(), legacyRel)),
      );
    if (!allowed) continue;
    try {
      const data = await readFile(candidate);
      return { data, mimeType };
    } catch {
      continue;
    }
  }
  return null;
}

export function publicAvatarUrl(userId: string, fileName: string): string {
  return `/api/scorp/media/avatars/${userId}/${fileName}`;
}

export async function deleteScorpRelative(relativePath: string): Promise<void> {
  const relative = relativePath.replace(/^\/+/, "");
  if (isScorpR2Enabled()) {
    await getR2Client().send(
      new DeleteObjectCommand({
        Bucket: r2Bucket(),
        Key: scorpObjectKey(relative),
      }),
    );
    return;
  }
  const full = localPath(relative);
  try {
    await unlink(full);
  } catch {
    /* absent */
  }
}
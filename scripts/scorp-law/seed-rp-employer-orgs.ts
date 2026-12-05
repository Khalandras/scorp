/**
 * Crée ou met à jour les fiches employeur RP + logos.
 * Usage: cd apps/web-scorp && npx tsx --env-file=.env ../../scripts/scorp-law/seed-rp-employer-orgs.ts
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  CompensationPolicy,
  EmployerLegalForm,
  SiteRole,
  scorpDb,
} from "@khalandras/db-scorp";
import { defaultPolicyForSector } from "../../apps/web-scorp/src/lib/contracts/compensation-policies";
import { orgLogoRelativePath } from "../../apps/web-scorp/src/lib/contracts/contract-render-storage";
import { saveScorpBinaryAtKey } from "../../apps/web-scorp/src/lib/storage/scorp-storage";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MANIFEST = path.join(__dirname, "seed-rp-employer-orgs.manifest.json");

type ManifestOrg = {
  displayName: string;
  legalName: string;
  addressRp: string;
  defaultSectorId: string;
  legalForm?: keyof typeof EmployerLegalForm;
  representativeName: string;
  logoUrl?: string;
};

function mimeFromUrl(url: string, contentType: string | null): string {
  if (contentType?.startsWith("image/")) return contentType.split(";")[0]!.trim();
  if (url.includes("format=webp")) return "image/webp";
  if (url.includes(".png")) return "image/png";
  if (url.includes(".jpg") || url.includes(".jpeg")) return "image/jpeg";
  return "image/png";
}

function extFromMime(mime: string): string {
  if (mime === "image/webp") return "webp";
  if (mime === "image/jpeg") return "jpg";
  return "png";
}

async function staffCreatorId(): Promise<string> {
  const ceo = await scorpDb.user.findFirst({
    where: { siteRole: SiteRole.CEO, isBanned: false },
    orderBy: { createdAt: "asc" },
  });
  if (ceo) return ceo.id;
  const mgr = await scorpDb.user.findFirst({
    where: { siteRole: SiteRole.MANAGER, isBanned: false },
  });
  if (mgr) return mgr.id;
  const asst = await scorpDb.user.findFirst({
    where: { siteRole: SiteRole.ASSISTANT, isBanned: false },
  });
  if (asst) return asst.id;
  throw new Error("Aucun utilisateur staff en base pour createdByUserId");
}

async function downloadLogo(url: string): Promise<{ buf: Buffer; mime: string }> {
  const res = await fetch(url, { redirect: "follow" });
  if (!res.ok) throw new Error(`HTTP ${res.status} pour ${url}`);
  let buf = Buffer.from(await res.arrayBuffer());
  let mime = mimeFromUrl(url, res.headers.get("content-type"));
  if (buf.length > 512_000) {
    buf = await sharp(buf)
      .resize({ width: 512, height: 512, fit: "inside", withoutEnlargement: true })
      .png({ compressionLevel: 9 })
      .toBuffer();
    mime = "image/png";
  }
  if (buf.length > 512_000) {
    buf = await sharp(buf).resize({ width: 384, height: 384, fit: "inside" }).webp({ quality: 82 }).toBuffer();
    mime = "image/webp";
  }
  if (buf.length > 512_000) throw new Error(`Logo trop lourd après réduction (${buf.length} o)`);
  return { buf, mime };
}

async function main() {
  const raw = await readFile(MANIFEST, "utf8");
  const { orgs } = JSON.parse(raw) as { orgs: ManifestOrg[] };
  const createdByUserId = await staffCreatorId();

  for (const def of orgs) {
    const legalForm = def.legalForm
      ? EmployerLegalForm[def.legalForm]
      : EmployerLegalForm.LTD;
    const compensationPolicy = defaultPolicyForSector(def.defaultSectorId) as CompensationPolicy;

    let org = await scorpDb.employerOrganization.findFirst({
      where: { displayName: def.displayName, status: "ACTIVE" },
    });

    if (!org) {
      org = await scorpDb.employerOrganization.create({
        data: {
          displayName: def.displayName,
          legalName: def.legalName,
          addressRp: def.addressRp,
          defaultSectorId: def.defaultSectorId,
          legalForm,
          compensationPolicy,
          representativeName: def.representativeName,
          ownerUserId: null,
          createdByUserId,
        },
      });
      console.log(`+ créé ${def.displayName} (${org.id})`);
    } else {
      org = await scorpDb.employerOrganization.update({
        where: { id: org.id },
        data: {
          legalName: def.legalName,
          addressRp: def.addressRp,
          defaultSectorId: def.defaultSectorId,
          legalForm,
          compensationPolicy,
          representativeName: def.representativeName,
        },
      });
      console.log(`~ mis à jour ${def.displayName} (${org.id})`);
    }

    if (!def.logoUrl) continue;

    try {
      const { buf, mime } = await downloadLogo(def.logoUrl);
      const ext = extFromMime(mime);
      const key = orgLogoRelativePath(org.id, ext);
      await saveScorpBinaryAtKey(key, mime, buf);
      await scorpDb.employerOrganization.update({
        where: { id: org.id },
        data: { logoStorageKey: key },
      });
      console.log(`  logo → ${key}`);
    } catch (e) {
      console.warn(`  logo échoué pour ${def.displayName}:`, e);
    }
  }
}

main()
  .then(() => scorpDb.$disconnect())
  .catch((e) => {
    console.error(e);
    void scorpDb.$disconnect();
    process.exit(1);
  });
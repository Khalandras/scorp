import { cpSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const standalone = path.join(root, ".next", "standalone");
const serverDir = path.join(standalone, "apps", "web-scorp");
const serverEntry = path.join(serverDir, "server.js");
const staticDir = path.join(root, ".next", "static");
const publicDir = path.join(root, "public");
const rootServerBuild = path.join(root, ".next", "server");
const destNext = path.join(serverDir, ".next");
const destServer = path.join(destNext, "server");

if (!existsSync(serverEntry)) {
  console.error("Build standalone manquant. Lancez npm run build dans apps/web-scorp.");
  process.exit(1);
}

mkdirSync(path.join(destNext, "static"), { recursive: true });
mkdirSync(destServer, { recursive: true });

if (existsSync(staticDir)) {
  cpSync(staticDir, path.join(destNext, "static"), { recursive: true, force: true });
}

if (existsSync(publicDir)) {
  cpSync(publicDir, path.join(serverDir, "public"), { recursive: true, force: true });
}

if (existsSync(rootServerBuild)) {
  for (const name of [
    "middleware-manifest.json",
    "middleware-build-manifest.js",
    "middleware-react-loadable-manifest.js",
  ]) {
    const src = path.join(rootServerBuild, name);
    if (existsSync(src)) {
      cpSync(src, path.join(destServer, name), { force: true });
    }
  }
  const middlewareSrc = path.join(rootServerBuild, "src", "middleware.js");
  if (existsSync(middlewareSrc)) {
    mkdirSync(path.join(destServer, "src"), { recursive: true });
    cpSync(middlewareSrc, path.join(destServer, "src", "middleware.js"), { force: true });
  }
}

console.log("standalone prêt:", serverDir);

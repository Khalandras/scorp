export type Scorp3dSealMode = "procedural" | "gltf";

const SEAL_MODE_ENV = (
  process.env.NEXT_PUBLIC_SCORP_3D_SEAL ?? process.env.NEXT_PUBLIC_SEO_3D_SEAL
)?.trim().toLowerCase();

export function getScorp3dSealMode(): Scorp3dSealMode {
  if (SEAL_MODE_ENV === "gltf") return "gltf";
  return "procedural";
}

/** Fichier généré par `npm run assets:3d-seal` (.gltf ; .glb si binaire dispo en CI). */
export const SCORP_3D_SEAL_URL = "/brand/3d/scorp-hero-seal.gltf";
export const SCORP_3D_CHARTER_HUB_URL = "/brand/3d/scorp-charter-hub.gltf";
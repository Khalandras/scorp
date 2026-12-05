import { revalidatePath } from "next/cache";

export function revalidateCommisSurfaces(matterId?: string) {
  revalidatePath("/portal/tools/commis-bordereau");
  if (matterId) {
    revalidatePath(`/portal/matters/${matterId}`);
  }
}
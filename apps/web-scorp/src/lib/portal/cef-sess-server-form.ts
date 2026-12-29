import { SCORP_CEF_SESS_QUERY } from "@/lib/portal/scorp-cef-sess-constants";

export function formDataWithCefSess(scorp_sess?: string | null): FormData | undefined {
  const raw = scorp_sess?.trim();
  if (!raw) return undefined;
  const formData = new FormData();
  formData.set(SCORP_CEF_SESS_QUERY, raw);
  return formData;
}
import { buildFontFaceCss } from "@/lib/contracts/contract-signature-html";

export function SignatureFontFaces() {
  const css = buildFontFaceCss();
  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}
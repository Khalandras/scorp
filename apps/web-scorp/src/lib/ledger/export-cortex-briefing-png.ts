const WATERMARK =
  "S· CORP. // SUB ROSA · BRIEFING CONFIDENTIEL";

export function exportCortexBriefingPng(): boolean {
  const canvas = document.querySelector(
    "div.ledger-constellation-canvas canvas",
  ) as HTMLCanvasElement | null;
  if (!canvas) return false;

  const scale = 2;
  const pad = 24 * scale;
  const frame = 2 * scale;
  const off = document.createElement("canvas");
  off.width = canvas.width * scale + pad * 2;
  off.height = canvas.height * scale + pad * 2 + 40 * scale;
  const ctx = off.getContext("2d");
  if (!ctx) return false;

  ctx.fillStyle = "#050506";
  ctx.fillRect(0, 0, off.width, off.height);

  ctx.strokeStyle = "rgba(184, 134, 11, 0.45)";
  ctx.lineWidth = frame;
  ctx.strokeRect(pad / 2, pad / 2, off.width - pad, off.height - pad - 32 * scale);

  ctx.drawImage(canvas, pad, pad, canvas.width * scale, canvas.height * scale);

  const stamp = new Date().toLocaleString("fr-FR", {
    dateStyle: "short",
    timeStyle: "short",
  });
  ctx.fillStyle = "rgba(240, 235, 227, 0.55)";
  ctx.font = `${11 * scale}px "JetBrains Mono", ui-monospace, monospace`;
  ctx.textAlign = "center";
  ctx.fillText(WATERMARK, off.width / 2, off.height - 22 * scale);
  ctx.fillStyle = "rgba(184, 134, 11, 0.75)";
  ctx.font = `${10 * scale}px "JetBrains Mono", ui-monospace, monospace`;
  ctx.fillText(stamp, off.width / 2, off.height - 8 * scale);

  off.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "scorp-cortex-briefing.png";
    a.click();
    URL.revokeObjectURL(url);
  }, "image/png");

  return true;
}
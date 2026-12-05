const MASK_SIZE = 300;

export function createRadialBurnMaskUpdater(radialBurnMapEl: SVGFEImageElement | null) {
  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = MASK_SIZE;
  maskCanvas.height = MASK_SIZE;
  const mCtx = maskCanvas.getContext("2d");
  if (!mCtx) return () => {};

  return (progress: number) => {
    mCtx.clearRect(0, 0, MASK_SIZE, MASK_SIZE);
    const innerR = Math.max(0, progress * 210 - 40);
    const outerR = Math.max(1, progress * 240 + 25);
    const grad = mCtx.createRadialGradient(150, 150, innerR, 150, 150, outerR);
    grad.addColorStop(0, "rgb(0, 0, 0)");
    grad.addColorStop(0.65, "rgb(140, 140, 140)");
    grad.addColorStop(1, "rgb(255, 255, 255)");
    mCtx.fillStyle = grad;
    mCtx.fillRect(0, 0, MASK_SIZE, MASK_SIZE);
    radialBurnMapEl?.setAttribute("href", maskCanvas.toDataURL());
  };
}

export function startRadialParchmentBurn(opts: {
  radialBurnMapEl: SVGFEImageElement | null;
  durationMs: number;
  onProgress: (progress: number) => void;
  onComplete?: () => void;
}): () => void {
  const updateMask = createRadialBurnMaskUpdater(opts.radialBurnMapEl);
  updateMask(0);
  const startTime = performance.now();
  let raf = 0;

  const step = (now: number) => {
    const progress = Math.min((now - startTime) / opts.durationMs, 1);
    updateMask(progress);
    opts.onProgress(progress);
    if (progress < 1) {
      raf = requestAnimationFrame(step);
    } else {
      opts.onComplete?.();
    }
  };

  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}
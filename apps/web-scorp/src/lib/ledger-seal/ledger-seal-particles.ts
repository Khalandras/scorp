type Particle = {
  type: "ember" | "ash";
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  decay: number;
  color: string;
};

export function createLedgerSealParticleSystem(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  let particles: Particle[] = [];
  let animActive = false;
  let raf = 0;

  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };

  const spawnRingParticles = (burnRadius: number) => {
    if (!ctx) return;
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;

    for (let i = 0; i < 4; i++) {
      const angle = Math.random() * Math.PI * 2;
      const r = Math.min(148, burnRadius + (Math.random() - 0.5) * 14);
      particles.push({
        type: "ember",
        x: cx + Math.cos(angle) * r,
        y: cy + Math.sin(angle) * r,
        prevX: cx + Math.cos(angle) * r,
        prevY: cy + Math.sin(angle) * r,
        vx: Math.cos(angle) * 0.6 + (Math.random() - 0.5) * 1.4,
        vy: -Math.random() * 3.8 - 1.2,
        size: Math.random() * 2.4 + 1,
        life: 1,
        decay: Math.random() * 0.02 + 0.012,
        color: Math.random() > 0.3 ? "#e8c56a" : "#c45c26",
      });
    }

    if (Math.random() > 0.35) {
      const angle = Math.random() * Math.PI * 2;
      const r = Math.random() * Math.min(145, burnRadius);
      particles.push({
        type: "ash",
        x: cx + Math.cos(angle) * r,
        y: cy + Math.sin(angle) * r,
        prevX: cx + Math.cos(angle) * r,
        prevY: cy + Math.sin(angle) * r,
        vx: (Math.random() - 0.5) * 1.2,
        vy: -Math.random() * 1.6 - 0.4,
        size: Math.random() * 3.5 + 1.5,
        life: 1,
        decay: Math.random() * 0.012 + 0.006,
        color: "#2b2623",
      });
    }
  };

  const render = () => {
    if (!ctx) return;
    if (!animActive && particles.length === 0) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.prevX = p.x;
      p.prevY = p.y;
      p.x += p.vx + Math.sin(p.y * 0.04) * 0.6;
      p.y += p.vy;
      p.life -= p.decay;

      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }

      ctx.globalAlpha = p.life;
      if (p.type === "ember") {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size;
        ctx.shadowBlur = 8;
        ctx.shadowColor = p.color;
        ctx.beginPath();
        ctx.moveTo(p.prevX, p.prevY);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      } else {
        ctx.shadowBlur = 0;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size * 0.7);
      }
    }

    raf = requestAnimationFrame(render);
  };

  return {
    resize,
    spawnRingParticles,
    start() {
      animActive = true;
      resize();
      cancelAnimationFrame(raf);
      render();
    },
    stop() {
      animActive = false;
    },
    dispose() {
      animActive = false;
      particles = [];
      cancelAnimationFrame(raf);
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    },
  };
}
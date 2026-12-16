// @tinta-viva/ink — simulación de tinta hidrocrómica sobre un <canvas>.
// El canvas es una capa de "papel" opaco; cada gota abre un hueco que se
// expande y, al secarse, vuelve a cerrarse.

const clamp = (n) => Math.max(0, Math.min(1, n));
const MAX_DROPS = 175;
const DROP_LIFE = 4100;
const FLOOD_LIFE = 6000;

function makePaper(w, h) {
  const paper = document.createElement("canvas");
  paper.width = w;
  paper.height = h;
  const pc = paper.getContext("2d");
  const data = pc.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    const a = ((Math.imul(i + 7, 1537674193) >>> 23) % 5) - 2;
    data.data.set([244 + a, 242 + a, 236 + a, 255], i * 4);
  }
  pc.putImageData(data, 0, 0);
  return paper;
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{ onActiveChange?: (active: boolean) => void, reducedMotion?: MediaQueryList }} [options]
 */
export function createInkMask(canvas, options = {}) {
  const {
    onActiveChange = () => {},
    reducedMotion = matchMedia("(prefers-reduced-motion: reduce)"),
  } = options;
  const g = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  const paper = makePaper(w, h);

  let drops = [];
  let whole = 0;
  let raf = 0;
  let timer = 0;
  let active = false;

  function hole(x, y, r, alpha, seed) {
    if (r <= 0 || alpha <= 0) return;
    g.save();
    g.translate(x, y);
    g.beginPath();
    for (let k = 0; k < 30; k++) {
      const a = (k * Math.PI) / 15;
      const rr = r * (1 + 0.095 * Math.sin(a * 5 + seed) + 0.06 * Math.cos(a * 8 - seed));
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      k ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    g.closePath();
    const gradient = g.createRadialGradient(0, 0, r * 0.48, 0, 0, r * 1.17);
    gradient.addColorStop(0, `rgba(0,0,0,${alpha})`);
    gradient.addColorStop(0.68, `rgba(0,0,0,${alpha * 0.92})`);
    gradient.addColorStop(1, "transparent");
    g.fillStyle = gradient;
    g.fill();
    g.restore();
  }

  function render(now) {
    raf = 0;
    const reduce = reducedMotion.matches;
    g.globalCompositeOperation = "source-over";
    g.clearRect(0, 0, w, h);
    g.drawImage(paper, 0, 0);
    g.globalCompositeOperation = "destination-out";

    if (whole) {
      const age = now - whole;
      if (age >= FLOOD_LIFE) whole = 0;
      else if (reduce || age < 2200) {
        g.fillStyle = "#000";
        g.fillRect(0, 0, w, h);
      } else {
        const t = clamp((age - 2200) / 3800);
        hole(w / 2, h / 2, 150 * (1 - t), 1 - t, 4);
      }
    }

    drops = drops.filter((d) => now - d.at < DROP_LIFE);
    for (const d of drops) {
      const age = now - d.at;
      const t = reduce ? 1 : clamp(age / 680);
      const end = reduce ? 0 : clamp((age - 1350) / 2750);
      const r = d.r * (0.2 + 0.8 * (1 - (1 - t) ** 2)) * (1 - end * 0.83);
      hole(d.x, d.y, r, 1 - end, d.seed);
      if (d.splash) {
        for (let j = 0; j < 4; j++) {
          const a = j * 1.57 + d.seed;
          const q = r * (1.1 + j * 0.045);
          hole(d.x + Math.cos(a) * q, d.y + Math.sin(a) * q, r * (0.13 - j * 0.016), 1 - end, a);
        }
      }
    }

    const isActive = !!(whole || drops.length);
    if (isActive !== active) {
      active = isActive;
      onActiveChange(active);
    }
    if (!reduce && isActive) request();
  }

  function request() {
    if (!raf) raf = requestAnimationFrame(render);
  }

  function settle() {
    if (reducedMotion.matches) {
      render(performance.now());
      clearTimeout(timer);
      timer = setTimeout(dry, 4200);
    } else request();
  }

  function add(x, y, r, splash) {
    drops.push({ x, y, r, splash, at: performance.now(), seed: (x + y) * 0.13 });
    if (drops.length > MAX_DROPS) drops.splice(0, drops.length - MAX_DROPS);
  }

  /** Gota grande con salpicaduras, en coordenadas del canvas. */
  function splash(x, y) {
    add(x, y, 34, true);
    settle();
  }

  /** Rastro de gotas pequeñas entre dos puntos (arrastre). */
  function trail(x0, y0, x1, y1) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 7));
    for (let i = 1; i <= n; i++) add(x0 + (dx * i) / n, y0 + (dy * i) / n, 16, false);
    settle();
  }

  /** Revela toda la ventana y se seca poco a poco. */
  function flood() {
    drops = [];
    whole = performance.now();
    settle();
  }

  /** Vuelve a tapar la imagen al instante. */
  function dry() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    clearTimeout(timer);
    drops = [];
    whole = 0;
    render(performance.now());
  }

  reducedMotion.addEventListener("change", dry);
  render(performance.now());

  return {
    width: w,
    height: h,
    splash,
    trail,
    flood,
    dry,
    destroy() {
      dry();
      reducedMotion.removeEventListener("change", dry);
    },
  };
}

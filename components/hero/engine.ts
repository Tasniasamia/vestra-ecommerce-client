/* ------------------------------------------------------------------
   RunwayEngine — the physics behind the "Try the Look." carousel.

   React renders the markup once; this class drives the per-frame
   transforms directly on the DOM (12 bodies at 60fps would be far too
   much React work). It owns: measuring, the 3D ring (desktop), the
   classic diagonal line (phones), springs, drag / wheel / keyboard
   input, the light sweep and feet detection.
------------------------------------------------------------------- */

const TAU = Math.PI * 2;
const K = 95; // "balanced" feel stiffness
const C = 2 * Math.sqrt(K); // critically damped
const START = 1.15; // entrance offset in steps

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const mod = (v: number, n: number) => ((v % n) + n) % n;

type Mode = "ring" | "classic";

interface Body {
  el: HTMLElement;
  hit: HTMLElement | null;
  a: number;
  w: number;
  blur: number;
  // classic-line spring state
  x: number;
  v: number;
  g: number;
  goal: number;
  trip: boolean;
  from: number;
}

interface Pointer {
  id: number;
  x0: number;
  y0: number;
  t: number;
  type: string;
  drag: boolean;
  samples: { x: number; time: number }[];
}

export interface EngineOptions {
  root: HTMLElement;
  stage: HTMLElement;
  bodies: HTMLElement[];
  heroes: HTMLElement[];
  looks: number;
  probes: string[];
  reduced: boolean;
  onIndex: (index: number, silent: boolean) => void;
}

const LINE = {
  phone: { ax: 0.3, ay: 22, sx: 0.32, sy: 22, sr: 0.76, ex: 0.55, d: 4 },
  desktop: { ax: 0.4, ay: 36, sx: 0.125, sy: 58, sr: 0.76, ex: 0.38, d: 5 },
};

export class RunwayEngine {
  readonly n: number;
  readonly N: number;
  index = 0;
  target = 0;
  cur = 0;
  vel = 0;
  mode: Mode = "ring";
  phone = false;
  dragging = false;
  visible = false;
  feet: number[];

  private o: EngineOptions;
  private bodies: Body[];
  private W = 0;
  private H = 0;
  private fs = 1;
  private unit = 120;
  private still = false;
  private raf = 0;
  private last = 0;
  private vhLatch = 0;
  private wLatch = 0;
  private ptr: Pointer | null = null;
  private suppressUntil = 0;
  private wheelAcc = 0;
  private wheelLock = 0;
  private resizeTimer = 0;
  private io?: IntersectionObserver;
  private ro?: ResizeObserver;
  private destroyed = false;
  private measured = false;

  constructor(o: EngineOptions) {
    this.o = o;
    this.n = o.looks;
    this.N = o.bodies.length;
    this.feet = new Array(this.n).fill(0);
    this.bodies = o.bodies.map((el, a) => ({
      el,
      hit: el.querySelector<HTMLElement>("[data-rw-go]"),
      a,
      w: 0,
      blur: -1,
      x: 0,
      v: 0,
      g: 0,
      goal: 0,
      trip: false,
      from: 0,
    }));

    const start = o.reduced ? 0 : START;
    this.cur = -start;
    this.measure();
    // Classic: every body begins `start` places further back.
    for (const b of this.bodies) {
      b.goal = mod(b.a - this.target, this.N);
      b.x = b.g = b.goal + start;
    }
    this.renderAll();
    this.setIndex(0, true);
    this.attach();
    this.probeFeet();
  }

  /* ---------------------------------------------------------------- */
  /* Public API                                                        */
  /* ---------------------------------------------------------------- */

  next = () => this.moveTo(Math.round(this.target) + 1);
  prev = () => this.moveTo(Math.round(this.target) - 1);

  go = (i: number) => {
    let d = mod(i - this.index, this.n);
    if (d > this.n / 2) d -= this.n;
    this.moveTo(Math.round(this.target) + d);
  };

  moveTo = (T: number) => {
    this.target = T;
    this.setStill(false);
    this.setIndex(mod(T, this.n));
    this.kick();
  };

  /** Signed (ring) or forward (classic) places from the front. */
  rank(a: number) {
    const base = Math.round(this.target);
    if (this.mode === "ring") {
      let k = mod(a - base, this.N);
      if (k > this.N / 2) k -= this.N;
      return k;
    }
    return mod(a - base, this.N);
  }

  /** Bring a queue body to the front. Returns false if it already is. */
  bringForward(a: number) {
    const k = this.rank(a);
    if (k !== 0 && Math.abs(k) < this.N / 2) {
      this.moveTo(Math.round(this.target) + k);
      return true;
    }
    return false;
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    window.clearTimeout(this.resizeTimer);
    this.io?.disconnect();
    this.ro?.disconnect();
    const s = this.o.stage;
    s.removeEventListener("pointerdown", this.onDown);
    s.removeEventListener("pointermove", this.onMove);
    s.removeEventListener("pointerup", this.onUp);
    s.removeEventListener("pointercancel", this.onUp);
    s.removeEventListener("wheel", this.onWheel);
    s.removeEventListener("keydown", this.onKey);
    s.removeEventListener("click", this.onClickCapture, true);
    window.removeEventListener("resize", this.onResize);
    document.removeEventListener("visibilitychange", this.onVisibility);
  }

  /* ---------------------------------------------------------------- */
  /* Measure                                                           */
  /* ---------------------------------------------------------------- */

  private headerHeight() {
    let h = 0;
    document.querySelectorAll<HTMLElement>("[data-site-header]").forEach((el) => {
      if (el.contains(this.o.root) || el.offsetParent === null) return;
      h += el.getBoundingClientRect().height;
    });
    return h;
  }

  measure = () => {
    const { root, stage } = this.o;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const phone = vw <= 749;

    // Latch phone viewport height — ignore URL-bar resizes.
    if (!this.vhLatch || vw !== this.wLatch || Math.abs(vh - this.vhLatch) >= 160) {
      this.vhLatch = vh;
      this.wLatch = vw;
    }

    const frameH = phone
      ? Math.round((this.vhLatch * clamp(109, 50, 120)) / 100)
      : Math.max(380, vh - this.headerHeight());
    root.style.setProperty("--rw-frame-h", `${frameH}px`);

    const r = stage.getBoundingClientRect();
    this.W = r.width;
    this.H = r.height;

    const mode: Mode = phone ? "classic" : "ring";
    if (this.measured && mode !== this.mode) {
      // Mode switch: land everything on the current target.
      this.cur = this.target;
      this.vel = 0;
      for (const b of this.bodies) {
        b.goal = mod(b.a - this.target, this.N);
        b.x = b.g = b.goal;
        b.v = 0;
        b.trip = false;
      }
    }
    this.mode = mode;
    this.phone = phone;
    this.measured = true;

    this.fs = mode === "ring" ? 1.08 : 1;
    const modelH =
      mode === "ring"
        ? Math.max(200, Math.round((this.H - 34 - 18) / 1.08))
        : Math.max(200, Math.round(this.H - (phone ? 24 : 36) - 18));

    let hx: number;
    let hy: number;
    if (mode === "ring") {
      hx = 0.5 * this.W;
      hy = 34;
    } else {
      const L = phone ? LINE.phone : LINE.desktop;
      hx = L.ax * this.W;
      hy = L.ay;
    }

    stage.style.setProperty("--rw-model-h", `${modelH}px`);
    stage.style.setProperty("--rw-fs", String(this.fs));
    stage.style.setProperty("--rw-hx", `${hx}px`);
    stage.style.setProperty("--rw-hy", `${hy}px`);
    root.style.setProperty("--rw-ax", `${this.W ? ((hx / this.W) * 100).toFixed(2) : 40}%`);

    const w = modelH * 0.5625;
    for (const b of this.bodies) b.w = w;

    this.unit =
      mode === "ring"
        ? Math.max(phone ? 90 : 120, 0.3 * this.W)
        : Math.max(90, this.W * 0.32 * 1.6);

    this.renderAll();
  };

  /* ---------------------------------------------------------------- */
  /* Render                                                            */
  /* ---------------------------------------------------------------- */

  private put(b: Body, x: number, bottom: number, scale: number, op: number, blur: number, z: number) {
    const half = (b.w * scale) / 2;
    if (x + half < -4 || x - half > this.W + 4) op = 0;
    const s = b.el.style;
    s.transform = `translate3d(${x.toFixed(2)}px,${(-bottom).toFixed(2)}px,0) translateX(-50%) scale(${scale.toFixed(4)})`;
    s.opacity = op.toFixed(3);
    s.zIndex = String(z);
    s.visibility = op < 0.01 ? "hidden" : "visible";
    s.pointerEvents = op < 0.5 ? "none" : "";
    const bl = Math.round(blur * 10) / 10;
    if (bl !== b.blur) {
      b.blur = bl;
      s.filter = bl <= 0.05 ? "" : `blur(${bl}px)`;
    }
  }

  private renderRing() {
    const { W, H, cur, fs, N } = this;
    const cx = 0.5 * W;
    const R = (this.phone ? 0.72 : 0.62) * W;
    const P = (this.phone ? 1.9 : 1.65) * W;
    const floor = H - 34;
    const horizon = 0.36 * H;
    const step = TAU / N;

    for (const b of this.bodies) {
      let phi = mod((b.a - cur) * step, TAU);
      if (phi > Math.PI) phi -= TAU;
      const z = R * (1 - Math.cos(phi));
      const persp = P / (P + z);
      const sl = Math.abs(phi) / step;
      const scale = persp * (1 + (fs - 1) * clamp(1 - sl, 0, 1));
      const x = cx + R * Math.sin(phi) * persp;
      const feet = horizon + (floor - horizon) * persp;
      const blur = sl <= 1 ? 1.8 * sl : Math.min(1.8 + (sl - 1) * 2, 6.5);
      let op = clamp((Math.cos(phi) + 0.55) / 0.3, 0, 1);
      if (this.still && sl < 0.02) op = 0; // the hero stands here
      this.put(b, x, H - feet, scale, op, blur, Math.round(scale * 1000));
    }
  }

  private renderClassic() {
    const { W } = this;
    const L = this.phone ? LINE.phone : LINE.desktop;

    for (const b of this.bodies) {
      let k = b.x;
      let e = -1;
      if (b.trip) {
        const span = Math.abs(b.goal - b.from) || 1;
        const u = clamp(Math.abs(b.x - b.from) / span, 0, 1);
        if (b.goal > b.from) {
          if (u < 0.5) e = 2 * u * 1.4;
          else k = b.goal + 2 * (1 - u);
        } else {
          if (u < 0.5) k = b.from + 2 * u;
          else e = 2 * (1 - u) * 1.4;
        }
      } else if (k < 0) {
        e = Math.min(-k, 1.4);
      }

      if (e >= 0) {
        // Walk out past the camera, growing.
        this.put(b, W * (L.ax - L.ex * e), L.ay - 22 * e, 1 + 0.14 * e, Math.max(0, 1 - 1.05 * e), 4 * Math.min(e, 1), 1100);
        continue;
      }

      const scale = Math.pow(L.sr, k);
      let op = k <= L.d - 1 ? 1 - 0.13 * k : Math.max(0, 0.61 * (L.d - k));
      if (this.still && Math.abs(k) < 0.02) op = 0;
      this.put(b, W * (L.ax + L.sx * k), L.ay + L.sy * k, scale, op, Math.min(0.9 * k, 3.2), 1000 - Math.round(10 * k));
    }
  }

  renderAll() {
    if (this.mode === "ring") this.renderRing();
    else this.renderClassic();
  }

  /* ---------------------------------------------------------------- */
  /* Springs + loop                                                    */
  /* ---------------------------------------------------------------- */

  private stepRing(dt: number) {
    if (this.o.reduced) {
      this.cur = this.target;
      this.vel = 0;
      return true;
    }
    const h = dt / 3;
    for (let i = 0; i < 3; i++) {
      const acc = -K * (this.cur - this.target) - C * this.vel;
      this.vel += acc * h;
      this.cur += this.vel * h;
    }
    if (Math.abs(this.cur - this.target) <= 0.0005 && Math.abs(this.vel) <= 0.0005) {
      this.cur = this.target;
      this.vel = 0;
      return true;
    }
    return false;
  }

  private stepClassic(dt: number) {
    let settled = true;
    const h = dt / 3;
    for (const b of this.bodies) {
      const goal = mod(b.a - this.target, this.N);
      if (Math.abs(goal - b.goal) > this.N / 2) {
        b.trip = true;
        b.from = b.x;
      }
      b.goal = goal;

      if (this.o.reduced) {
        b.x = b.g = goal;
        b.v = 0;
        b.trip = false;
        continue;
      }

      const tau = this.dragging ? 0.016 : b.trip ? 0.1 : 0.03 + 0.04 * Math.min(goal, 4);
      for (let i = 0; i < 3; i++) {
        b.g += (goal - b.g) * (1 - Math.exp(-h / tau));
        const acc = -K * (b.x - b.g) - C * b.v;
        b.v += acc * h;
        b.x += b.v * h;
      }
      if (b.trip && Math.abs(b.x - goal) < 0.02) b.trip = false;
      if (Math.abs(b.x - goal) < 0.0006 && Math.abs(b.v) < 0.0006 && Math.abs(b.g - goal) < 0.0006) {
        b.x = b.g = goal;
        b.v = 0;
      } else {
        settled = false;
      }
    }
    return settled;
  }

  private setStill(v: boolean) {
    if (this.still === v) return;
    this.still = v;
    this.o.root.classList.toggle("rw--still", v);
  }

  kick = () => {
    if (this.destroyed || this.raf || !this.visible || document.hidden) return;
    this.last = 0;
    this.raf = requestAnimationFrame(this.frame);
  };

  private frame = (t: number) => {
    this.raf = 0;
    const dt = this.last ? Math.min(0.034, (t - this.last) / 1000) : 1 / 60;
    this.last = t;
    const settled = this.mode === "ring" ? this.stepRing(dt) : this.stepClassic(dt);
    if (settled && !this.dragging) {
      this.setStill(true);
      this.renderAll();
      return;
    }
    this.setStill(false);
    this.renderAll();
    if (this.visible && !document.hidden) this.raf = requestAnimationFrame(this.frame);
  };

  /* ---------------------------------------------------------------- */
  /* Index                                                             */
  /* ---------------------------------------------------------------- */

  private setIndex(i: number, silent = false) {
    // Queue-body accessibility: only near neighbours are reachable.
    const reach = this.mode === "ring" ? 2 : 3;
    for (const b of this.bodies) {
      const k = this.rank(b.a);
      const on = k !== 0 && Math.abs(k) <= reach;
      if (b.hit) {
        b.hit.tabIndex = on ? 0 : -1;
        b.hit.setAttribute("aria-hidden", on ? "false" : "true");
      }
      if (on) b.el.removeAttribute("aria-hidden");
      else b.el.setAttribute("aria-hidden", "true");
    }

    if (!silent && i === this.index) return;
    this.index = i;
    if (!silent && !this.o.reduced) this.sweep();
    this.o.onIndex(i, silent);
  }

  private sweep() {
    const s = this.o.stage;
    s.classList.remove("is-sweep");
    void s.offsetWidth;
    s.classList.add("is-sweep");
  }

  /* ---------------------------------------------------------------- */
  /* Input                                                             */
  /* ---------------------------------------------------------------- */

  private attach() {
    const s = this.o.stage;
    s.addEventListener("pointerdown", this.onDown);
    s.addEventListener("pointermove", this.onMove);
    s.addEventListener("pointerup", this.onUp);
    s.addEventListener("pointercancel", this.onUp);
    s.addEventListener("wheel", this.onWheel, { passive: false });
    s.addEventListener("keydown", this.onKey);
    s.addEventListener("click", this.onClickCapture, true);
    window.addEventListener("resize", this.onResize);
    document.addEventListener("visibilitychange", this.onVisibility);

    this.io = new IntersectionObserver(
      ([entry]) => {
        this.visible = entry.isIntersecting;
        if (this.visible) this.kick();
        else {
          cancelAnimationFrame(this.raf);
          this.raf = 0;
        }
      },
      { threshold: 0 },
    );
    this.io.observe(this.o.root);

    this.ro = new ResizeObserver(() => {
      this.measure();
      this.kick();
    });
    this.ro.observe(s);
  }

  private onResize = () => {
    window.clearTimeout(this.resizeTimer);
    this.resizeTimer = window.setTimeout(() => {
      this.measure();
      this.kick();
    }, 120);
  };

  private onVisibility = () => {
    if (!document.hidden) this.kick();
  };

  private onDown = (e: PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    this.ptr = {
      id: e.pointerId,
      x0: e.clientX,
      y0: e.clientY,
      t: this.target,
      type: e.pointerType,
      drag: false,
      samples: [{ x: e.clientX, time: e.timeStamp }],
    };
  };

  private onMove = (e: PointerEvent) => {
    const p = this.ptr;
    if (!p || e.pointerId !== p.id) return;
    if (p.type === "mouse" && e.buttons === 0) {
      this.onUp(e);
      return;
    }
    const dx = e.clientX - p.x0;
    const dy = e.clientY - p.y0;
    p.samples.push({ x: e.clientX, time: e.timeStamp });
    if (p.samples.length > 6) p.samples.shift();

    if (!p.drag) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > 1.2 * Math.abs(dy)) {
        p.drag = true;
        this.dragging = true;
        this.o.root.classList.add("is-dragging");
        try {
          this.o.stage.setPointerCapture(p.id);
        } catch {
          /* ignore */
        }
      } else if (Math.abs(dy) > 10) {
        this.ptr = null; // vertical scroll wins
        return;
      } else {
        return;
      }
    }

    this.target = p.t - dx / this.unit;
    this.setStill(false);
    this.kick();
  };

  private onUp = (e: PointerEvent) => {
    const p = this.ptr;
    if (!p || e.pointerId !== p.id) return;
    this.ptr = null;
    if (!p.drag) return;

    this.dragging = false;
    this.o.root.classList.remove("is-dragging");
    this.suppressUntil = performance.now() + 60;

    const s = p.samples;
    const f = s[0];
    const l = s[s.length - 1];
    const vx = l.time > f.time ? (l.x - f.x) / (l.time - f.time) : 0;
    const dx = e.clientX - p.x0;
    const sign = -1;
    const from = Math.round(p.t);

    if (this.phone) {
      if (Math.abs(dx) > 30 || Math.abs(vx) > 0.3) this.moveTo(from + sign * (dx > 0 ? 1 : -1));
      else this.moveTo(from);
      return;
    }

    let i = Math.round(this.target + (sign * vx * 160) / this.unit);
    if (i === from && Math.abs(vx) > 0.3) i = from + (vx > 0 ? -1 : 1);
    this.moveTo(clamp(i, from - 2, from + 2));
  };

  private onClickCapture = (e: MouseEvent) => {
    if (performance.now() < this.suppressUntil) {
      e.stopPropagation();
      e.preventDefault();
    }
  };

  private onWheel = (e: WheelEvent) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    const now = performance.now();
    if (now < this.wheelLock) return;
    this.wheelAcc += e.deltaX;
    if (Math.abs(this.wheelAcc) > 45) {
      if (this.wheelAcc > 0) this.next();
      else this.prev();
      this.wheelAcc = 0;
      this.wheelLock = now + 520;
    }
  };

  private onKey = (e: KeyboardEvent) => {
    if (e.target !== this.o.stage) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      this.next();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      this.prev();
    }
  };

  /* ---------------------------------------------------------------- */
  /* Feet detection                                                    */
  /* ---------------------------------------------------------------- */

  private probeFeet() {
    this.o.probes.forEach((url, look) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.decoding = "async";
      img.onload = () => {
        if (this.destroyed) return;
        try {
          const w = 48;
          const h = Math.max(1, Math.round((img.naturalHeight * w) / img.naturalWidth));
          const c = document.createElement("canvas");
          c.width = w;
          c.height = h;
          const ctx = c.getContext("2d", { willReadFrequently: true });
          if (!ctx) return;
          ctx.drawImage(img, 0, 0, w, h);
          const d = ctx.getImageData(0, 0, w, h).data;
          let lastRow = -1;
          for (let y = h - 1; y >= 0 && lastRow < 0; y--) {
            for (let x = 0; x < w; x++) {
              if (d[(y * w + x) * 4 + 3] > 40) {
                lastRow = y;
                break;
              }
            }
          }
          if (lastRow < 0) return;
          const foot = clamp((h - 1 - lastRow) / h, 0, 0.4);
          this.feet[look] = foot;
          const v = foot.toFixed(4);
          this.o.heroes[look]?.style.setProperty("--rw-foot", v);
          for (const b of this.bodies) if (b.a % this.n === look) b.el.style.setProperty("--rw-foot", v);
        } catch {
          /* tainted canvas — keep offset 0 */
        }
      };
      img.src = url;
    });
  }
}

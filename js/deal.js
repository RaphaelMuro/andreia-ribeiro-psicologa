(() => {
  if (matchMedia("(max-width: 719px)").matches) {
    const list = document.querySelector("[data-deal] .services__list");
    if (!list || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let waiting = [...list.children];
    waiting.forEach((item) => item.classList.add("is-waiting"));
    let queued = false;
    const check = () => {
      queued = false;
      const top = list.getBoundingClientRect().top;
      const line = innerHeight * 0.88;
      waiting = waiting.filter((item) => {
        if (top + item.offsetTop > line) return true;
        item.classList.add("is-in");
        return false;
      });
      if (!waiting.length) removeEventListener("scroll", onScroll);
    };
    const onScroll = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(check);
    };
    addEventListener("scroll", onScroll, { passive: true });
    check();
    return;
  }
  const lite = false;
  const SEG = 24;
  const HALF = SEG / 2;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (t) => t * t * (3 - 2 * t);

  const section = document.querySelector("[data-deal]");
  const pane = section.querySelector("[data-pane]");
  const stage = section.querySelector("[data-stage]");
  const light = section.querySelector("[data-light]");
  const sources = [...section.querySelectorAll("[data-face]")];
  const opts = {
    columns: Number(section.dataset.columns || 2),
    aspect: Number(section.dataset.aspect || 0.62),
    length: lite ? 2.6 : Number(section.dataset.length || 3.2),
    curl: lite ? 0 : Number(section.dataset.curl || 60),
    headroom: 0.2,
    footroom: 0.1,
  };

  const maskFill =
    "radial-gradient(circle at 100% 0%, #000 calc(var(--fill) * 150% - 40%), transparent calc(var(--fill) * 150%))";

  const buildFace = (source) => {
    const wrap = document.createDocumentFragment();
    const plain = document.createElement("div");
    plain.className = "deal-layer";
    plain.append(source.cloneNode(true));
    const lit = document.createElement("div");
    lit.className = "deal-layer deal-lit";
    if (lite) {
      lit.style.opacity = "var(--fill)";
    } else {
      lit.style.maskImage = maskFill;
      lit.style.webkitMaskImage = maskFill;
    }
    lit.append(source.cloneNode(true));
    const shade = document.createElement("span");
    shade.className = "deal-layer deal-shade";
    const edgeRight = document.createElement("span");
    edgeRight.className = "deal-layer deal-edge-r";
    const edgeLeft = document.createElement("span");
    edgeLeft.className = "deal-layer deal-edge-l";
    if (lite) wrap.append(plain, lit, shade);
    else wrap.append(plain, lit, shade, edgeRight, edgeLeft);
    return wrap;
  };

  const pct = (v) => `calc(${(v * 100).toFixed(3)}% - 1px)`;

  const buildStrip = (source, side, k) => {
    const a = side > 0 ? 0.5 + k / SEG : 0.5 - (k + 1) / SEG;
    const b = 1 - a - 1 / SEG;
    const strip = document.createElement("div");
    strip.className = "deal-3d";
    strip.style.cssText = "position:absolute;top:0;height:100%";
    strip.style.width = k === 0 ? `${100 / SEG}%` : "100%";
    if (side > 0) {
      strip.style.left = k === 0 ? "50%" : "100%";
      strip.style.transformOrigin = "0 50%";
      strip.style.transform = `rotateY(calc(var(--r) * ${k === 0 ? 0.5 : 1}deg))`;
    } else {
      strip.style.right = k === 0 ? "50%" : "100%";
      strip.style.transformOrigin = "100% 50%";
      strip.style.transform = `rotateY(calc(var(--l) * ${k === 0 ? -0.5 : -1}deg))`;
    }
    const slice = document.createElement("div");
    slice.style.cssText = "position:absolute;top:0;height:100%;overflow:hidden;border-radius:var(--radius)";
    slice.style.left = `${(-a * SEG * 100).toFixed(3)}%`;
    slice.style.width = `${SEG * 100}%`;
    slice.style.clipPath = `inset(0 ${pct(b)} 0 ${pct(a)})`;
    slice.append(buildFace(source));
    strip.append(slice);
    if (k + 1 < HALF) {
      const hinge = document.createElement("div");
      hinge.className = "deal-3d";
      hinge.style.cssText = "position:absolute;inset:0";
      hinge.append(buildStrip(source, side, k + 1));
      strip.append(hinge);
    }
    return strip;
  };

  const cards = sources.map((source) => {
    const card = document.createElement("div");
    card.className = "deal-card deal-3d";
    const strips = document.createElement("div");
    strips.className = "deal-3d";
    strips.style.cssText = "position:absolute;inset:0";
    if (!lite) strips.append(buildStrip(source, 1, 0), buildStrip(source, -1, 0));
    const flat = document.createElement("div");
    flat.style.cssText = "position:absolute;inset:0;overflow:hidden;border-radius:var(--radius);visibility:hidden";
    flat.append(buildFace(source));
    card.append(strips, flat);
    stage.append(card);
    return card;
  });

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const total = cards.length;
  let frameId = 0;
  let then = performance.now();
  let progress = -1;
  let paneW = 0;
  let paneH = 0;
  let size = { w: 0, h: 0 };
  let grid = [];
  let overflow = 0;
  let sides = [];
  let box = { y: 0, h: 0 };
  const glow = { x: 0, y: 0, tx: 0, ty: 0 };
  let running = false;
  let visible = true;

  let lastW = 0;
  const layout = () => {
    if (lite && paneW && pane.clientWidth === lastW) return;
    lastW = pane.clientWidth;
    paneW = pane.clientWidth;
    paneH = pane.clientHeight;
    const phone = paneW < 640;
    const cols = phone ? 1 : Math.min(opts.columns, total);
    const rows = Math.ceil(total / cols);
    const gap = phone ? 14 : Math.min(22, Math.max(12, paneW * 0.014));
    const availW = Math.min(paneW * 0.9, 1100);
    const availH = paneH * (1 - opts.headroom - opts.footroom);
    const w = phone
      ? Math.min(availW, 520)
      : Math.min(
          (availW - gap * (cols - 1)) / cols,
          (availH - gap * (rows - 1)) / rows / opts.aspect,
        );
    size = { w, h: w * opts.aspect };
    const totalW = cols * w + (cols - 1) * gap;
    const totalH = rows * size.h + (rows - 1) * gap;
    overflow = Math.max(0, totalH - availH);
    const top = paneH * opts.headroom + Math.max(0, (availH - totalH) / 2) - paneH / 2;
    sides = cards.map((_, i) => (cols === 1 ? (i % 2 ? 1 : -1) : i % cols < cols / 2 ? -1 : 1));
    grid = cards.map((_, i) => ({
      x: -totalW / 2 + (i % cols) * (w + gap) + w / 2,
      y: top + Math.floor(i / cols) * (size.h + gap) + size.h / 2,
    }));
    box = { y: top, h: totalH };
    cards.forEach((card) => {
      card.style.width = `${w}px`;
      card.style.height = `${size.h}px`;
      card.style.margin = `${-size.h / 2}px 0 0 ${-w / 2}px`;
    });
    pane.style.perspective = `${Math.max(900, paneW * 1.1)}px`;
    section.style.height = `calc(${opts.length} * 100svh + ${Math.round(overflow * 1.6)}px)`;
  };

  const frame = (now) => {
    const dt = Math.min(0.05, (now - then) / 1000);
    then = now;
    const rect = section.getBoundingClientRect();
    const target = reduced ? 1 : clamp(-rect.top / Math.max(1, rect.height - paneH));
    progress = progress < 0 ? target : progress + (target - progress) * (1 - Math.exp(-dt * 7));
    pane.style.setProperty("--p", progress.toFixed(4));

    const start = 0.04;
    const flight = total > 1 ? (0.8 - start) / (1 + (total - 1) * 0.32) : 0.76;
    const step = flight * 0.32;
    const panT = clamp((progress - (start + flight * 0.8)) / (0.95 - (start + flight * 0.8)));
    const pan = overflow * smooth(panT);
    pane.style.setProperty("--pan", pan.toFixed(1));

    let landed = 0;
    cards.forEach((card, i) => {
      const gx = grid[i].x;
      const gy = grid[i].y - pan;
      const s = sides[i];
      const run = reduced ? 9 : (progress - start - i * step) / flight;
      const t = clamp(run);
      const e = 1 - (1 - t) ** 1.45;
      const u = 1 - e;
      const fromX = gx + s * paneW * 0.2;
      const fromY = paneH / 2 + size.h * 0.75 + paneH * 0.08;
      const viaX = gx + s * paneW * 0.03;
      const viaY = gy + paneH * 0.3;
      const x = u * u * fromX + 2 * u * e * viaX + e * e * gx;
      const y = u * u * fromY + 2 * u * e * viaY + e * e * gy;
      const z = lite ? 0 : Math.sin(Math.PI * t) * 140;
      const v = (1 - t) ** 1.5;
      const rx = (lite ? 18 : 28) * v;
      const ry = -s * (lite ? 40 : 62) * v ** 1.3;
      const rz = -s * (lite ? 24 : 58) * v ** 1.2;
      card.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;
      card.style.visibility = t <= 0 ? "hidden" : "visible";

      const bend = reduced ? 0 : opts.curl * (1 - t) ** 1.2;
      const inner = bend / HALF;
      const outer = (bend * 0.08) / HALF;
      const flat = lite || bend < 0.25;
      card.children[0].style.visibility = flat ? "hidden" : "";
      card.children[1].style.visibility = flat ? "" : "hidden";
      card.style.setProperty("--r", (s < 0 ? inner : outer).toFixed(3));
      card.style.setProperty("--l", (s < 0 ? outer : inner).toFixed(3));
      const facing = Math.cos((ry * Math.PI) / 180) * Math.cos((rx * Math.PI) / 180);
      card.style.setProperty("--sh", (0.35 * (1 - facing * facing)).toFixed(3));
      const edge = Math.min(0.32, bend / 320).toFixed(3);
      card.style.setProperty("--edge-r", s < 0 ? edge : "0");
      card.style.setProperty("--edge-l", s < 0 ? "0" : edge);
      const fill = reduced ? 0 : smooth(clamp(t / 0.55)) * (1 - smooth(clamp((run - 0.95) / 0.4)));
      card.style.setProperty("--fill", fill.toFixed(3));
      landed += smooth(clamp((t - 0.6) / 0.4)) / total;
    });
    pane.style.setProperty("--form", landed.toFixed(3));

    if (lite) {
      if (visible && Math.abs(target - progress) > 1e-4) frameId = requestAnimationFrame(frame);
      else running = false;
      return;
    }

    const k = 1 - Math.exp(-dt * 6);
    glow.x += (glow.tx - glow.x) * k;
    glow.y += (glow.ty - glow.y) * k;
    light.style.setProperty("--gx", `${(paneW / 2 + glow.x).toFixed(1)}px`);
    light.style.setProperty("--gy", `${(paneH / 2 + glow.y).toFixed(1)}px`);

    const moving =
      Math.abs(target - progress) > 1e-4 ||
      Math.abs(glow.tx - glow.x) + Math.abs(glow.ty - glow.y) > 0.5;
    if (visible && moving) frameId = requestAnimationFrame(frame);
    else running = false;
  };

  const wake = () => {
    if (running || !visible) return;
    running = true;
    then = performance.now();
    frameId = requestAnimationFrame(frame);
  };

  const watcher = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      wake();
    },
    { rootMargin: "100px" },
  );
  watcher.observe(section);
  addEventListener("scroll", wake, { passive: true });

  layout();
  const resizer = new ResizeObserver(() => {
    layout();
    wake();
  });
  resizer.observe(pane);

  const rest = () => {
    glow.tx = 0;
    glow.ty = box.y + box.h / 2;
    wake();
  };
  rest();
  if (!lite) pane.addEventListener("pointermove", (event) => {
    const bounds = pane.getBoundingClientRect();
    glow.tx = event.clientX - bounds.left - bounds.width / 2;
    glow.ty = event.clientY - bounds.top - bounds.height / 2;
    wake();
  });
  pane.addEventListener("pointerleave", rest);
  section.classList.add("is-ready");
})();

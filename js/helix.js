{
  const THOUGHTS = [
    "E se der tudo errado?",
    "Não consigo desligar a cabeça",
    "Brigamos de novo pelo mesmo motivo",
    "Será que eu sou suficiente?",
    "Tenho vergonha de falar sobre isso",
    "Preciso dar conta de tudo",
    "Perdi a vontade e não sei por quê",
    "Ninguém parece me entender",
    "Durmo pensando, acordo pensando",
    "A gente não conversa mais",
    "Sinto culpa o tempo todo",
    "Quero recomeçar e não sei como",
    "Meu coração dispara do nada",
    "Evito o assunto para não brigar",
    "Tenho medo de não ser normal",
    "Cuido de todos, menos de mim",
    "Sinto que estou sempre cansada",
    "Não sei mais o que eu quero",
    "A intimidade virou obrigação",
    "Penso demais antes de dormir",
    "Me cobro mais do que deveria",
    "Parece que estou travada",
    "Tenho receio de pedir ajuda",
    "Quero me sentir bem comigo",
    "Faço tudo no automático",
    "Não consigo dizer não",
    "Estou sempre esperando o pior",
    "O desejo sumiu e eu não entendo",
    "Comparo minha vida com a dos outros",
    "Quero entender meus sentimentos",
  ];
  const THEMES = [
    { bg: "#3b4a80", ink: "#fffdf9", line: "#c2a36b" },
    { bg: "#fffdf9", ink: "#232c52", line: "#c2a36b" },
    { bg: "#c2a36b", ink: "#2e2925", line: "#fffdf9" },
    { bg: "#2e2925", ink: "#efe2cf", line: "#c2a36b" },
  ];
  const compact = matchMedia("(max-width: 719px)").matches;
  const SLICES = compact ? 2 : 4;
  const CW = compact ? 420 : 720;
  const CH = compact ? 280 : 480;
  const PER_TURN = 7;

  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const seg = (p, a, b) => clamp01((p - a) / (b - a));
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeSine = (t) => 0.5 - 0.5 * Math.cos(Math.PI * t);
  const px = (v) => v.toFixed(2) + "px";

  const section = document.querySelector("[data-helix]");
  const stage = section.querySelector(".thoughts__stage");
  const view = section.querySelector(".thoughts__view");
  const group = section.querySelector(".thoughts__group");
  const screw = section.querySelector(".thoughts__screw");
  const head = section.querySelector(".thoughts__head");
  const foot = section.querySelector(".thoughts__foot");
  const grid = section.querySelector(".thoughts__grid");
  const gridTitle = section.querySelector(".thoughts__title");
  const cards = [...section.querySelectorAll(".thoughts__card")];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const wrapLines = (ctx, text, max) => {
    const lines = [];
    let line = "";
    text.split(" ").forEach((word) => {
      const test = line ? line + " " + word : word;
      if (ctx.measureText(test).width > max && line) {
        lines.push(line);
        line = word;
      } else line = test;
    });
    lines.push(line);
    return lines;
  };

  const paint = (text, index) =>
    new Promise((resolve) => {
      const canvas = document.createElement("canvas");
      canvas.width = CW;
      canvas.height = CH;
      const ctx = canvas.getContext("2d");
      ctx.scale(CW / 720, CH / 480);
      const theme = THEMES[index % THEMES.length];
      ctx.fillStyle = theme.bg;
      ctx.fillRect(0, 0, 720, 480);
      ctx.strokeStyle = theme.line;
      ctx.lineWidth = 2;
      ctx.strokeRect(26, 26, 668, 428);
      ctx.fillStyle = theme.line;
      ctx.font = '600 150px "Cormorant Garamond", Georgia, serif';
      ctx.fillText("“", 58, 160);
      ctx.fillStyle = theme.ink;
      ctx.font = 'italic 600 66px "Cormorant Garamond", Georgia, serif';
      const lines = wrapLines(ctx, text, 580);
      const lead = 74;
      const top = 290 - ((lines.length - 1) * lead) / 2;
      lines.forEach((line, i) => ctx.fillText(line, 70, top + i * lead));
      canvas.toBlob((blob) => resolve(URL.createObjectURL(blob)), "image/jpeg", compact ? 0.8 : 0.88);
    });

  const ribbon = THOUGHTS.slice().reverse();
  const total = ribbon.length;
  const slices = [];
  const L = { W: 0, H: 0, R: 0, ch: 0, pitch: 0, dTheta: 0, persp: 0, over: 0 };
  const shade = new Float32Array(total * SLICES * 2).fill(-1);
  let cur = 0;
  let last = performance.now();
  let frameId = 0;
  let visible = true;

  const layout = () => {
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    if (!W || !H) return;
    L.W = W;
    L.H = H;
    const U = Math.max(Math.min(W, H * 1.6), H * 0.62);
    const cw = U * 0.4;
    L.ch = cw / 1.5;
    L.dTheta = (Math.PI * 2) / PER_TURN;
    L.R = cw / L.dTheta;
    L.pitch = L.ch * 1.34;
    L.persp = U * 1.05;
    view.style.perspective = px(L.persp);
    const sw = 2 * L.R * Math.sin(L.dTheta / SLICES / 2);
    const dy = (L.pitch * (L.dTheta / SLICES)) / (Math.PI * 2);
    const skew = (Math.atan2(dy, sw) * 180) / Math.PI;
    slices.forEach((el, k) => {
      const back = k % 2;
      const i = Math.floor(k / (2 * SLICES));
      const j = Math.floor(k / 2) % SLICES;
      const a = i * L.dTheta + (j + 0.5) * (L.dTheta / SLICES);
      const y = -(L.pitch * a) / (Math.PI * 2);
      el.style.width = px(sw + 2);
      el.style.height = px(L.ch);
      el.style.backgroundSize = px(sw * SLICES) + " " + px(L.ch);
      el.style.backgroundPosition = px(1 - (back ? SLICES - 1 - j : j) * sw) + " 0px";
      el.style.transform =
        `rotateY(${((a * 180) / Math.PI).toFixed(3)}deg) ` +
        `translate3d(${px(-sw / 2 - 1)},${px(y - L.ch / 2 + dy / 2)},${px(L.R)}) ` +
        `skewY(${(-skew).toFixed(3)}deg)` +
        (back ? ` translateX(${px(sw + 2)}) rotateY(180deg)` : "");
    });
    const nav = document.querySelector("nav");
    if (nav) section.style.setProperty("--nav-h", px(nav.offsetHeight));
    L.over = Math.max(0, grid.scrollHeight - H);
    draw(true);
  };

  const draw = (force) => {
    const p = cur;
    const { W, H } = L;
    if (!W) return;

    if (reduced) {
      const out = 1 - seg(p, 0.04, 0.2);
      head.style.opacity = out;
      foot.style.opacity = out;
      group.style.visibility = "hidden";
      const t = seg(p, 0.42, 0.58);
      grid.style.visibility = t > 0 ? "visible" : "hidden";
      gridTitle.style.opacity = t;
      cards.forEach((card) => {
        card.style.opacity = t;
        card.style.transform = "none";
      });
      return;
    }

    const split = easeInOut(seg(p, 0.08, 0.36));
    head.style.setProperty("--split", px(split * W * 0.95));
    head.style.opacity = split >= 1 ? 0 : 1;
    const fade = seg(p, 0, 0.06);
    foot.style.opacity = 1 - fade;
    foot.style.transform = `translateY(${px(fade * 40)})`;

    const t = seg(p, 0.02, 0.62);
    if (t <= 0 || t >= 1) {
      group.style.visibility = "hidden";
    } else {
      group.style.visibility = "visible";
      const rise = easeSine(t) * 0.35 + t * 0.65;
      const phi = -0.85 * Math.PI + t * 2.1 * Math.PI;
      const span = (L.pitch * ((total - 1) * L.dTheta)) / (Math.PI * 2);
      const reach = H / 2 + span / 2 + L.ch * 1.6;
      const lift = reach - rise * 2 * reach;
      const screwY = -(L.pitch * phi) / (Math.PI * 2);
      const centre = -(span / 2) + screwY;
      group.style.transform =
        `translate3d(0px,${px(lift - centre)},${px(-L.R)}) rotateX(-6deg)`;
      screw.style.transform =
        `rotateY(${((phi * 180) / Math.PI).toFixed(3)}deg) translateY(${px(screwY)})`;
      slices.forEach((el, k) => {
        const i = Math.floor(k / (2 * SLICES));
        const j = Math.floor(k / 2) % SLICES;
        const a = i * L.dTheta + (j + 0.5) * (L.dTheta / SLICES) + phi;
        const c = k % 2 ? -Math.cos(a) : Math.cos(a);
        if (c < -0.05) return;
        const b = 0.66 + 0.34 * Math.max(0, c);
        if (compact) return;
        if (force || Math.abs(b - shade[k]) > 0.015) {
          shade[k] = b;
          el.style.filter = `brightness(${b.toFixed(3)})`;
        }
      });
    }

    const titleT = seg(p, 0.5, 0.6);
    gridTitle.style.opacity = titleT;
    gridTitle.style.transform = `translateY(${px((1 - titleT) * 24)})`;
    grid.style.visibility = titleT > 0 ? "visible" : "hidden";
    grid.style.transform = `translateY(${px(-L.over * easeInOut(seg(p, 0.8, 1)))})`;
    const cols = W < 720 ? 2 : 3;
    cards.forEach((card, i) => {
      const start = 0.53 + i * 0.026;
      const landed = easeOut(seg(p, start, start + 0.1));
      if (landed <= 0) {
        card.style.opacity = 0;
        return;
      }
      const k = 1 - landed;
      const row = Math.floor(i / cols);
      const col = i % cols;
      let dx = 0;
      let dy = 0;
      if (row > 0) dy = H * 0.9;
      else if (col === 0) dx = -W;
      else if (col === cols - 1) dx = W;
      else dy = -H * 0.9;
      card.style.opacity = Math.min(1, landed * 3);
      if (!compact) card.style.filter = k > 0.01 ? `blur(${(k * 7).toFixed(2)}px)` : "";
      card.style.transform =
        `translate(${px(dx * k)},${px(dy * k)}) perspective(${px(L.persp)}) ` +
        `rotateX(${(k * 16).toFixed(2)}deg) scale(${(1 + 0.4 * k).toFixed(3)})`;
    });
  };

  const target = () => {
    const rect = section.getBoundingClientRect();
    const run = rect.height - stage.offsetHeight;
    return run > 0 ? clamp01(-rect.top / run) : 0;
  };

  const tick = (now) => {
    const dt = Math.min(64, now - last);
    last = now;
    const goal = target();
    if (reduced) cur = goal;
    else {
      cur += (goal - cur) * (1 - Math.exp(-dt / 110));
      if (Math.abs(goal - cur) < 0.00005) cur = goal;
    }
    const settled = cur === goal;
    if (!settled || !idle) draw();
    idle = settled;
    frameId = visible && !settled ? requestAnimationFrame(tick) : 0;
  };

  let idle = false;
  const wake = () => {
    if (frameId || !visible) return;
    idle = false;
    last = performance.now();
    frameId = requestAnimationFrame(tick);
  };

  const start = async () => {
    const fonts = Promise.all([
      document.fonts.load('italic 600 66px "Cormorant Garamond"'),
      document.fonts.load('600 150px "Cormorant Garamond"'),
    ]).catch(() => undefined);
    await Promise.race([fonts, new Promise((r) => setTimeout(r, 2500))]);
    const urls = await Promise.all(ribbon.map(paint));
    urls.forEach((url) => {
      for (let j = 0; j < SLICES * 2; j++) {
        const el = document.createElement("div");
        el.className = "thoughts__slice";
        el.style.backgroundImage = `url("${url}")`;
        screw.append(el);
        slices.push(el);
      }
    });
    section.classList.add("is-ready");
    let lastW = 0;
    const resizer = new ResizeObserver(() => {
      if (compact && lastW === stage.clientWidth) return;
      lastW = stage.clientWidth;
      layout();
      wake();
    });
    resizer.observe(stage);
    layout();
    cur = target();
    draw(true);
    const watcher = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      wake();
    });
    watcher.observe(section);
    addEventListener("scroll", wake, { passive: true });
  };

  if (!compact) start();
}

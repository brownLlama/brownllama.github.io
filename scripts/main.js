const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/* =========================================================
   Language: English lives in the HTML, German in scripts/i18n-de.js.
   t(key, english) is for strings built in JS.
   ========================================================= */
const DE = window.I18N_DE || {};
let lang = document.documentElement.lang === "de" ? "de" : "en";
const t = (key, en) => (lang === "de" && DE[key]) || en;
const fmt = (str, vars) => str.replace(/\{(\w+)\}/g, (_, k) => vars[k]);
const i18nOriginal = new Map();

function applyLang() {
  $$("[data-i18n]").forEach((el) => {
    if (!i18nOriginal.has(el)) i18nOriginal.set(el, el.innerHTML);
    const de = DE[el.dataset.i18n];
    el.innerHTML = lang === "de" && de ? de : i18nOriginal.get(el);
  });
  document.documentElement.lang = lang;
  const btn = $("#lang-toggle");
  btn.textContent = lang === "de" ? "EN" : "DE";
  btn.setAttribute("aria-label", lang === "de" ? "Switch to English" : "Auf Deutsch lesen");
  const desc = $('meta[name="description"]');
  if (!desc.dataset.en) desc.dataset.en = desc.content;
  desc.content = t("meta.description", desc.dataset.en);
  document.dispatchEvent(new Event("langchange"));
}
$("#lang-toggle").addEventListener("click", () => {
  lang = lang === "de" ? "en" : "de";
  try {
    localStorage.setItem("lang", lang);
  } catch {}
  applyLang();
});

/* =========================================================
   Theme: dark by default, light on request, remembered
   ========================================================= */
(function themeToggle() {
  const root = document.documentElement;
  const btn = $("#theme-toggle");
  const meta = $('meta[name="theme-color"]');
  const current = () => (root.dataset.theme === "light" ? "light" : "dark");
  function sync() {
    const light = current() === "light";
    meta.content = light ? "#eceff4" : "#2e3440";
    btn.setAttribute("aria-label", light ? t("theme.toDark", "Switch to dark mode") : t("theme.toLight", "Switch to light mode"));
  }
  btn.addEventListener("click", () => {
    root.dataset.theme = current() === "light" ? "dark" : "light";
    try {
      localStorage.setItem("theme", current());
    } catch {}
    sync();
  });
  document.addEventListener("langchange", sync);
  sync();
})();

/* =========================================================
   Recruiter mode: the whole CV in one screen (also at /#tldr)
   ========================================================= */
(function recruiterMode() {
  const dlg = $("#tldr");
  const open = () => {
    if (!dlg.open) dlg.showModal();
  };
  $$("[data-open-tldr]").forEach((b) => b.addEventListener("click", open));
  $$("[data-close-tldr]", dlg).forEach((b) => b.addEventListener("click", () => dlg.close()));
  // click on the dimmed backdrop closes it
  dlg.addEventListener("click", (e) => e.target === dlg && dlg.close());
  if (location.hash === "#tldr") open();
})();

/* =========================================================
   🦙 The llama. One hand-drawn SVG, reused everywhere.
   Legs and head are separate parts so CSS can walk, spit and hum.
   ========================================================= */
const LLAMA_SVG = `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
  <g class="llama__legs">
    <rect class="leg leg--a" x="17" y="40" width="4.5" height="18" rx="2.2"/>
    <rect class="leg leg--b" x="23.5" y="40" width="4.5" height="18" rx="2.2"/>
    <rect class="leg leg--b" x="34" y="40" width="4.5" height="18" rx="2.2"/>
    <rect class="leg leg--a" x="40.5" y="40" width="4.5" height="18" rx="2.2"/>
  </g>
  <g class="llama__body">
    <ellipse class="fur" cx="13" cy="30" rx="3.2" ry="4.2"/>
    <rect class="fur" x="12.5" y="26" width="35" height="17" rx="8.5"/>
    <rect class="blanket" x="19" y="25.5" width="17" height="10" rx="2.5"/>
    <rect class="stripe" x="19" y="29.5" width="17" height="2"/>
    <g class="llama__head">
      <rect class="fur" x="39" y="10" width="9" height="26" rx="4.5"/>
      <ellipse class="fur" cx="42.6" cy="5" rx="1.7" ry="4.6"/>
      <ellipse class="fur" cx="46.4" cy="5" rx="1.7" ry="4.6"/>
      <rect class="fur" x="40" y="7.5" width="17" height="9.5" rx="4.75"/>
      <circle class="eye" cx="49.5" cy="11" r="1.4"/>
      <circle class="cheek" cx="51" cy="14.3" r="1.3"/>
      <path class="mouth" d="M54.5 14.2q1.4 .8 2.3 0"/>
    </g>
  </g>
</svg>`;
function makeLlama(host) {
  host.classList.add("llama");
  host.innerHTML = LLAMA_SVG;
  return host;
}
$$("[data-llama]").forEach(makeLlama);

/* Fire `fn` once when `el` first scrolls into view. */
function onFirstView(el, fn, threshold = 0.3) {
  const io = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      fn();
    },
    { threshold }
  );
  io.observe(el);
}

/* =========================================================
   Mobile nav
   ========================================================= */
const toggle = $("#nav-toggle");
const links = $("#nav-links");
function setMenu(open) {
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? t("nav.close", "Close menu") : t("nav.open", "Open menu"));
  links.classList.toggle("is-open", open);
  document.body.style.overflow = open ? "hidden" : "";
}
toggle.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") !== "true"));
$$("a", links).forEach((a) => a.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", (e) => e.key === "Escape" && setMenu(false));

/* =========================================================
   Nav state + scroll progress
   ========================================================= */
const nav = $(".nav");
const progress = $(".progress");
const scrollLlama = $("#scroll-llama");
let lastY = window.scrollY;
let walkTimer;
function onScroll() {
  const y = window.scrollY;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const p = max > 0 ? Math.min(1, y / max) : 0;
  progress.style.transform = `scaleX(${p})`;
  // the llama walks the progress bar, facing the way you scroll
  scrollLlama.style.transform = `translateX(${p * (window.innerWidth - scrollLlama.offsetWidth)}px)`;
  if (y !== lastY) {
    scrollLlama.classList.toggle("is-left", y < lastY);
    scrollLlama.classList.add("is-walking");
    clearTimeout(walkTimer);
    walkTimer = setTimeout(() => scrollLlama.classList.remove("is-walking"), 160);
  }
  nav.classList.toggle("is-scrolled", y > 20);
  nav.classList.toggle("is-hidden", y > lastY && y > 500 && !links.classList.contains("is-open"));
  lastY = y;
}
window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", onScroll);
onScroll();

/* =========================================================
   Active section: top nav + lineage DAG
   ========================================================= */
const sectionIds = ["top", "problems", "about", "query", "work", "experience", "contact"];
const lineageItems = $$(".lineage li");
const lineageFill = $(".lineage__fill");
const navLinks = $$('a[href^="#"]', links);
function setActive(id) {
  const i = sectionIds.indexOf(id);
  lineageItems.forEach((li, j) => {
    li.classList.toggle("is-active", j === i);
    li.classList.toggle("is-done", j < i);
  });
  lineageFill.style.transform = `scaleY(${i / (sectionIds.length - 1)})`;
  navLinks.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === `#${id}`));
}
const sectionObserver = new IntersectionObserver(
  (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
  { rootMargin: "-45% 0px -50% 0px" }
);
sectionIds.forEach((id) => sectionObserver.observe(document.getElementById(id)));
setActive("top");

/* =========================================================
   Reveal on scroll (staggered between siblings)
   ========================================================= */
const revealObserver = new IntersectionObserver(
  (entries) =>
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("is-visible");
      revealObserver.unobserve(e.target);
    }),
  { threshold: 0.15 }
);
$$(".reveal").forEach((el) => {
  const sibs = [...el.parentElement.children].filter((c) => c.classList.contains("reveal"));
  el.style.setProperty("--delay", `${Math.min(sibs.indexOf(el), 6) * 0.1}s`);
  revealObserver.observe(el);
});
$$("#runlog p").forEach((p, i) => (p.style.transitionDelay = `${0.3 + i * 0.28}s`));

/* =========================================================
   HERO DEMO: raw → clean → model → serve
   ========================================================= */
(function pipelineDemo() {
  const body = $("#demo-body");
  const file = $("#demo-file");
  const status = $("#demo-status");
  const steps = $$("#demo-steps li");
  const demo = $(".demo");
  const caption = $("#demo-caption");
  const llama = $("#demo-llama");
  const defaultCaption = caption.textContent;

  // the cleaning llama spits a droplet at a cell; resolves when it lands
  async function spitAt(target) {
    const d = demo.getBoundingClientRect();
    const l = llama.getBoundingClientRect();
    const t = target.getBoundingClientRect();
    const x0 = l.left - d.left + l.width * 0.1; // mouth (llama is mirrored)
    const y0 = l.top - d.top + l.height * 0.22;
    const x1 = t.left - d.left + t.width / 2;
    const y1 = t.top - d.top + t.height / 2;
    llama.classList.add("is-spitting");
    const drop = document.createElement("span");
    drop.className = "spit";
    demo.appendChild(drop);
    const arc = Math.min(y0, y1) - 40;
    try {
      const flight = drop.animate(
        [
          { transform: `translate(${x0}px, ${y0}px) scale(0.5)` },
          { transform: `translate(${(x0 + x1) / 2}px, ${arc}px) scale(1)`, offset: 0.5 },
          { transform: `translate(${x1}px, ${y1}px) scale(1.4)`, opacity: 0.3 },
        ],
        { duration: 320, easing: "cubic-bezier(.3,.6,.6,1)" }
      );
      // never let a paused/throttled animation stall the cleaning loop
      await Promise.race([flight.finished, sleep(450)]);
    } finally {
      drop.remove();
      llama.classList.remove("is-spitting");
    }
  }

  // a llama shearing log, as messy as real exports get
  const cols = ["shorn_on", "llama", "farm", "wool_kg"];
  // [raw, clean] per cell; dup rows get removed during cleaning
  const rows = [
    { raw: ["2024/03/03", "wooly joe", " cusco", "3,20 kg"], clean: ["2024-03-03", "Wooly Joe", "Cusco", "3.20"] },
    { raw: ["03.03.24", "Wooly Joe", "Cusco", "3.2"], dup: true },
    { raw: ["2024-03-04", "Nube", "PUNO", "NULL"], clean: ["2024-03-04", "Nube", "Puno", "2.80"] },
    { raw: ["4 Mar 2024", "pepe", "Púno", "4.1"], clean: ["2024-03-04", "Pepe", "Puno", "4.10"] },
    { raw: ["2024-03-05", "Chaski", "arequipa", "#REF!"], clean: ["2024-03-05", "Chaski", "Arequipa", "3.60"] },
    { raw: ["2024-03-05", "Paca", "Cusco", "2,9"], clean: ["2024-03-05", "Paca", "Cusco", "2.90"] },
  ];
  const issueCount = rows.reduce((n, r) => n + (r.dup ? 1 : r.raw.filter((v, i) => v !== r.clean[i]).length), 0);

  const agg = {};
  rows.filter((r) => !r.dup).forEach((r) => {
    const farm = r.clean[2];
    agg[farm] = agg[farm] || { llamas: 0, wool: 0 };
    agg[farm].llamas++;
    agg[farm].wool += parseFloat(r.clean[3]);
  });
  const aggRows = Object.entries(agg).sort((a, b) => b[1].wool - a[1].wool);
  const kg = (n, d = 2) => n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });

  let visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(demo);
  // sleep that also pauses while the demo is off-screen or the tab is hidden
  async function wait(ms) {
    await sleep(ms);
    while (!visible || document.hidden) await sleep(250);
  }

  function setStep(i) {
    steps.forEach((s, j) => {
      s.classList.toggle("is-active", j === i);
      s.classList.toggle("is-done", j < i);
    });
  }
  function setStatus(text, kind) {
    status.textContent = text;
    status.className = `demo__status mono is-${kind}`;
  }

  function renderRaw() {
    const head = cols.map((c, i) => `<th class="${i === 3 ? "num" : ""}">${c}</th>`).join("");
    const trs = rows
      .map(
        (r, ri) =>
          `<tr data-row="${ri}">${r.raw
            .map((v, ci) => `<td class="${ci === 3 ? "num" : ""}" data-col="${ci}">${esc(v.trim() === v ? v : `␣${v.trim()}`)}</td>`)
            .join("")}</tr>`
      )
      .join("");
    body.innerHTML = `<table><thead><tr>${head}</tr></thead><tbody>${trs}</tbody></table>`;
  }

  function markIssues() {
    rows.forEach((r, ri) => {
      const tr = body.querySelector(`[data-row="${ri}"]`);
      if (r.dup) {
        tr.classList.add("is-dup");
        tr.lastElementChild.insertAdjacentHTML("beforeend", '<span class="flag">dup</span>');
        return;
      }
      r.raw.forEach((v, ci) => v !== r.clean[ci] && tr.children[ci].classList.add("is-bad"));
    });
  }

  function renderModel() {
    body.innerHTML = `<table><thead><tr><th>farm</th><th class="num">llamas</th><th class="num">wool_kg</th></tr></thead><tbody>${aggRows
      .map(([f, a]) => `<tr><td>${f}</td><td class="num">${a.llamas}</td><td class="num">${kg(a.wool)}</td></tr>`)
      .join("")}</tbody></table>
      <p class="bars__note" style="margin-top:1rem">✓ assert unique(llama, shorn_on) · ✓ not_null(wool_kg) · ✓ accepted_values(farm)</p>`;
  }

  function renderBars(animate = true) {
    const max = aggRows[0][1].wool;
    body.innerHTML = `<div class="bars"><p class="bars__title">${t("demo.chart", "Wool by farm · spring shearing 2024")}</p>${aggRows
      .map(
        ([f, a]) => `<div class="bar"><span>${f}</span><span class="bar__track"><span class="bar__fill" data-w="${(a.wool / max) * 100}"></span></span><span class="bar__val">${kg(a.wool, 1)} kg</span></div>`
      )
      .join("")}<p class="bars__note">${t("demo.note", "● refreshed after every shearing · 0 manual steps")}</p></div>`;
    const fills = $$(".bar__fill", body);
    const go = () => fills.forEach((f) => (f.style.width = `${f.dataset.w}%`));
    animate ? requestAnimationFrame(() => requestAnimationFrame(go)) : go();
  }

  if (reduceMotion) {
    steps.forEach((s) => s.classList.add("is-done"));
    file.textContent = "dashboard · wool_by_farm";
    setStatus("● live", "ok");
    renderBars(false);
    return;
  }

  (async function loop() {
    for (;;) {
      // 1. extract
      setStep(0);
      file.textContent = "raw_shearing_log.csv";
      setStatus("extracting…", "run");
      renderRaw();
      await wait(900);
      markIssues();
      setStatus(`⚠ ${issueCount} issues`, "warn");
      await wait(1600);

      // 2. clean
      setStep(1);
      caption.textContent = t("demo.spit", "// my llama only spits at dirty data");
      caption.classList.add("is-llama");
      let left = issueCount;
      setStatus(`cleaning · ${left} left`, "run");
      for (let ri = 0; ri < rows.length; ri++) {
        const r = rows[ri];
        const tr = body.querySelector(`[data-row="${ri}"]`);
        if (r.dup) {
          await spitAt(tr.children[1]);
          tr.classList.add("is-gone");
          await wait(380);
          tr.remove();
          setStatus(`cleaning · ${--left} left`, "run");
          continue;
        }
        for (let ci = 0; ci < cols.length; ci++) {
          const td = tr.children[ci];
          if (!td.classList.contains("is-bad")) continue;
          await spitAt(td);
          td.classList.replace("is-bad", "is-fixing");
          await wait(140);
          td.textContent = r.clean[ci];
          td.classList.replace("is-fixing", "is-fixed");
          setStatus(`cleaning · ${--left} left`, "run");
          await wait(170);
        }
      }
      file.textContent = "stg_shearing_log";
      setStatus("✓ 0 issues", "ok");
      caption.textContent = t("hero.caption", defaultCaption);
      caption.classList.remove("is-llama");
      await wait(1300);

      // 3. model
      setStep(2);
      file.textContent = "fct_wool_by_farm.sqlx";
      setStatus("building…", "run");
      renderModel();
      await wait(900);
      setStatus("✓ tests passed", "ok");
      await wait(1700);

      // 4. serve
      setStep(3);
      file.textContent = "dashboard · wool_by_farm";
      setStatus("● live", "ok");
      renderBars();
      await wait(4200);
    }
  })();
})();

/* =========================================================
   LAB: delayed-feedback microswimmers (M.Sc. thesis, Uni Leipzig)
   Each particle self-propels at constant speed v toward its target,
   but the laser acts on its position δt ago:
     dxᵢ/dt = v · unit( Fᵢ ) + noise
     Fᵢ = unit(Tᵢ − xᵢ(t−δt))  +  Σⱼ s(dᵢⱼ − d₀) · unit(xⱼ − xᵢ)|(t−δp)
   Alone: circular orbit with T = 4·δt and R = 2vδt/π.
   As a chain: neighbours lock in anti-phase, next-nearest in phase.
   ========================================================= */
(function swimmerLab() {
  const canvas = $("#lab-canvas");
  const ctx = canvas.getContext("2d");
  const stageBtns = $$(".lab__stage");
  const slider = $("#lab-delay");
  const sliderVal = $("#lab-delay-val");
  const stat = $("#lab-stat");
  const herd = $("#lab-herd");
  const hint = $("#lab-hint");

  // world units (the canvas is scaled to fit)
  const W = 500;
  const H = 280;
  const N = 9;
  const SP = 50; // target spacing d₀
  const Y0 = H / 2;
  const h = 1 / 120; // sim step [s]
  const V = 40; // swim speed [units/s]
  const D_BROWN = 140; // diffusion, feedback off (exaggerated so the chaos reads)
  const D_ACTIVE = 1; // diffusion under feedback
  const DP = 0.35; // particle (interaction) delay [s], as in the pair experiment
  const UM = 4.1; // world units per µm (particle Ø ≈ 2.19 µm)
  const HIST = Math.ceil(1 / h) + 2; // enough history for the max delay
  const TRAIL = 150;
  const CORR_WIN = 300; // samples @ 30 Hz → 10 s window

  const C = {
    ring: "#434c5e",
    muted: "#8a93a6",
    target: "#616e88",
    laser: "#a3be8c",
    core: "#eceff4",
    halo: "#88c0d0",
    anti: "#d08770",
    link: "#4c566a",
  };

  const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());

  let stage = 0;
  let dT = +slider.value;
  let simT = 0;
  let stepN = 0;
  const P = Array.from({ length: N }, (_, i) => ({
    x: 0,
    y: 0,
    tx: SP * (i - (N - 1) / 2) + W / 2,
    ty: Y0,
    lx: 0, // laser spot
    ly: 0,
    ghost: false,
    sign: 1, // correlation sign vs reference, for colouring
    trail: [],
    ang: [], // unwrapped angle samples around target, for measured T
  }));
  // position history ring buffer: hist[k][i] = [x, y]
  const hist = new Float32Array(HIST * N * 2);
  let head = 0;
  const xs = Array.from({ length: N }, () => []); // x-displacement samples for correlation
  let corr = new Array(N).fill(0);

  function scatter() {
    P.forEach((p) => {
      p.x = 20 + Math.random() * (W - 40);
      p.y = 20 + Math.random() * (H - 40);
      p.trail = [];
      p.ang = [];
    });
    for (let k = 0; k < HIST; k++) record();
  }
  function record() {
    head = (head + 1) % HIST;
    const o = head * N * 2;
    P.forEach((p, i) => {
      hist[o + 2 * i] = p.x;
      hist[o + 2 * i + 1] = p.y;
    });
  }
  function past(i, lag) {
    const k = (head - Math.min(HIST - 1, Math.round(lag / h)) + HIST) % HIST;
    const o = k * N * 2 + 2 * i;
    return [hist[o], hist[o + 1]];
  }

  function step() {
    const coupled = stage === 2;
    const noise = Math.sqrt(2 * (stage === 0 ? D_BROWN : D_ACTIVE) * h);
    const next = P.map((p, i) => {
      if (stage === 0) return [p.x + noise * gauss(), p.y + noise * gauss()];
      // ghost: zero delay, no interaction. It just sits on its target.
      const [ox, oy] = p.ghost ? [p.x, p.y] : past(i, dT);
      let fx = p.tx - ox;
      let fy = p.ty - oy;
      let m = Math.hypot(fx, fy) || 1;
      fx /= m;
      fy /= m;
      if (coupled && !p.ghost) {
        for (const j of [i - 1, i + 1]) {
          if (j < 0 || j >= N || P[j].ghost) continue;
          const [ax, ay] = past(i, DP);
          const [bx, by] = past(j, DP);
          const dx = bx - ax;
          const dy = by - ay;
          const d = Math.hypot(dx, dy) || 1;
          // attract when stretched past d₀, repel when squeezed
          const s = Math.max(-1, Math.min(1, (d - SP) / 10));
          fx += (s * dx) / d;
          fy += (s * dy) / d;
        }
      }
      m = Math.hypot(fx, fy) || 1;
      fx /= m;
      fy /= m;
      // the laser heats the far side; the particle swims away from it
      p.lx = p.x - fx * 7;
      p.ly = p.y - fy * 7;
      return [p.x + V * fx * h + noise * gauss(), p.y + V * fy * h + noise * gauss()];
    });
    next.forEach(([x, y], i) => {
      const p = P[i];
      // walls of the sample cell
      p.x = x < 6 ? 12 - x : x > W - 6 ? 2 * (W - 6) - x : x;
      p.y = y < 6 ? 12 - y : y > H - 6 ? 2 * (H - 6) - y : y;
    });
    record();
    simT += h;
    stepN++;

    if (stepN % 2 === 0)
      P.forEach((p) => {
        p.trail.push(p.x, p.y);
        if (p.trail.length > TRAIL * 2) p.trail.splice(0, 2);
      });
    if (stepN % 4 === 0)
      P.forEach((p, i) => {
        xs[i].push(p.x - p.tx);
        if (xs[i].length > CORR_WIN) xs[i].shift();
      });
    if (stepN % 12 === 0)
      P.forEach((p) => {
        const a = Math.atan2(p.y - p.ty, p.x - p.tx);
        const prev = p.ang.length ? p.ang[p.ang.length - 1] : null;
        if (prev === null) p.ang.push(a);
        else {
          const d = a - prev;
          p.ang.push(prev + Math.atan2(Math.sin(d), Math.cos(d))); // unwrap
        }
        if (p.ang.length > 50) p.ang.shift();
      });
  }

  // Pearson correlation of x-displacements, as in the thesis (eq. 2.7)
  function pearson(a, b) {
    const n = Math.min(a.length, b.length);
    if (n < 30) return 0;
    let ma = 0,
      mb = 0;
    for (let k = 0; k < n; k++) {
      ma += a[k];
      mb += b[k];
    }
    ma /= n;
    mb /= n;
    let num = 0,
      va = 0,
      vb = 0;
    for (let k = 0; k < n; k++) {
      const da = a[k] - ma;
      const db = b[k] - mb;
      num += da * db;
      va += da * da;
      vb += db * db;
    }
    return va && vb ? num / Math.sqrt(va * vb) : 0;
  }

  function measuredPeriod() {
    const w = [];
    P.forEach((p) => {
      if (p.ghost || p.ang.length < 30) return;
      if (Math.hypot(p.x - p.tx, p.y - p.ty) > 40) return; // still being herded in
      const n = p.ang.length;
      w.push(Math.abs(p.ang[n - 1] - p.ang[0]) / ((n - 1) * 12 * h));
    });
    if (w.length < 3) return null;
    const mean = w.reduce((s, v) => s + v, 0) / w.length;
    return mean > 0.1 ? (2 * Math.PI) / mean : null;
  }

  /* ---------- readouts ---------- */
  function updateReadouts() {
    const ref = P.findIndex((p) => !p.ghost);
    corr = P.map((p, j) => (p.ghost ? 0 : pearson(xs[ref], xs[j])));
    P.forEach((p, j) => (p.sign = corr[j] < -0.15 ? -1 : 1));

    let order = 0;
    let links = 0;
    for (let j = 0; j < N - 1; j++) {
      if (P[j].ghost || P[j + 1].ghost) continue;
      order -= pearson(xs[j], xs[j + 1]);
      links++;
    }
    order = links ? order / links : 0;

    if (stage === 0) {
      stat.innerHTML = t("lab.stat0", "laser off · the beads drift at random");
    } else if (stage === 1) {
      const T = measuredPeriod();
      stat.innerHTML = fmt(t("lab.stat1", "one lap takes <b>{T}</b> · about 4 × the {lag} s lag"), {
        T: T ? T.toFixed(2) + " s" : "…",
        lag: dT.toFixed(2),
      });
    } else {
      stat.innerHTML = fmt(t("lab.stat2", "neighbours moving in opposite step: <b>{p}%</b>"), { p: Math.max(0, Math.round(order * 100)) });
    }
    herd.textContent = stage === 2 && order > 0.6 ? t("lab.herd", "· the herd walks in step 🦙") : "";
  }

  /* ---------- drawing ---------- */
  let scale = 1;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = canvas.clientWidth || W;
    scale = cw / W;
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(H * scale * dpr);
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const R = (2 * V * dT) / Math.PI;

    // targets
    if (stage > 0) {
      ctx.strokeStyle = C.target;
      ctx.lineWidth = 1 / scale;
      P.forEach((p) => {
        ctx.beginPath();
        ctx.moveTo(p.tx - 4, p.ty);
        ctx.lineTo(p.tx + 4, p.ty);
        ctx.moveTo(p.tx, p.ty - 4);
        ctx.lineTo(p.tx, p.ty + 4);
        ctx.stroke();
        if (stage === 1 && !p.ghost) {
          ctx.setLineDash([2, 3]);
          ctx.beginPath();
          ctx.arc(p.tx, p.ty, R, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      });
    }

    // springs between neighbours
    if (stage === 2) {
      ctx.strokeStyle = C.link;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      for (let j = 0; j < N - 1; j++) {
        const a = P[j];
        const b = P[j + 1];
        if (a.ghost || b.ghost) continue;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    // trails
    ctx.lineWidth = 1;
    P.forEach((p) => {
      const t = p.trail;
      if (t.length < 4) return;
      ctx.strokeStyle = stage === 2 && p.sign < 0 ? C.anti : C.halo;
      ctx.globalAlpha = p.ghost ? 0.1 : 0.3;
      ctx.beginPath();
      ctx.moveTo(t[0], t[1]);
      for (let k = 2; k < t.length; k += 2) ctx.lineTo(t[k], t[k + 1]);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;

    // laser spots (532 nm)
    if (stage > 0)
      P.forEach((p) => {
        if (p.ghost) return;
        const g = ctx.createRadialGradient(p.lx, p.ly, 0, p.lx, p.ly, 7);
        g.addColorStop(0, "rgba(163,190,140,0.95)");
        g.addColorStop(1, "rgba(163,190,140,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.lx, p.ly, 7, 0, Math.PI * 2);
        ctx.fill();
      });

    // particles, darkfield style: bright core and a soft halo
    P.forEach((p) => {
      const tint = stage === 2 && p.sign < 0 ? C.anti : C.halo;
      if (p.ghost) {
        ctx.strokeStyle = C.muted;
        ctx.setLineDash([2, 2]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        return;
      }
      ctx.fillStyle = tint;
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = C.core;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = tint;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    });

    // instrument overlay
    ctx.font = `${10}px "JetBrains Mono", monospace`;
    ctx.fillStyle = C.muted;
    ctx.textBaseline = "top";
    ctx.fillText(stage === 0 ? "laser off" : "laser on", 10, 10);
    ctx.textAlign = "right";
    ctx.fillText(`t = ${simT.toFixed(1)} s`, W - 10, 10);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillRect(10, H - 14, 10 * UM, 2);
    ctx.fillText("10 µm", 10 + 10 * UM + 6, H - 10);
  }

  /* ---------- stages & controls ---------- */
  const HINTS = () => [
    t("lab.h0", "Laser off: the beads just drift."),
    t("lab.h1", "Drag the lag slider: more lag, bigger and slower circles."),
    t("lab.h2", "Orange beads move against blue ones. Click a bead to switch it off. More lag makes the pattern messier."),
  ];
  let hinted = false;
  hint.textContent = t("lab.hint", "Watch the laser catch the beads, or pick a step.");
  document.addEventListener("langchange", () => {
    hint.textContent = hinted ? HINTS()[stage] : t("lab.hint", "Watch the laser catch the beads, or pick a step.");
    updateReadouts();
  });
  let auto = [];
  function setStage(s, fromUser = false) {
    if (fromUser) {
      auto.forEach(clearTimeout);
      auto = [];
    }
    if (s === 0) {
      P.forEach((p) => (p.ghost = false));
      if (stage !== 0) xs.forEach((a) => (a.length = 0));
    }
    if (s !== stage) xs.forEach((a) => (a.length = 0));
    stage = s;
    stageBtns.forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.stage === s)));
    hint.textContent = HINTS()[s];
    hinted = true;
    if (reduceMotion) settle();
  }
  stageBtns.forEach((b) => b.addEventListener("click", () => setStage(+b.dataset.stage, true)));

  slider.addEventListener("input", () => {
    dT = +slider.value;
    sliderVal.textContent = `${dT.toFixed(2)} s`;
    P.forEach((p) => (p.ang = []));
    xs.forEach((a) => (a.length = 0));
    if (reduceMotion) settle();
  });

  canvas.addEventListener("click", (e) => {
    if (stage === 0) return;
    const r = canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    const y = ((e.clientY - r.top) / r.height) * H;
    let best = -1;
    let bd = 18;
    P.forEach((p, i) => {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    if (best < 0) return;
    P[best].ghost = !P[best].ghost;
    P[best].trail = [];
    xs.forEach((a) => (a.length = 0));
    if (reduceMotion) settle();
  });

  // reduced motion: jump straight to the settled state of the chosen stage
  function settle() {
    for (let k = 0; k < 40 / h; k++) step();
    updateReadouts();
    draw();
  }

  let running = false;
  let raf;
  let last = 0;
  let acc = 0;
  let frame = 0;
  function loop(now) {
    acc += Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    while (acc >= h) {
      step();
      acc -= h;
    }
    draw();
    if (++frame % 10 === 0) updateReadouts();
    if (running) raf = requestAnimationFrame(loop);
  }
  function start() {
    if (running || reduceMotion) return;
    running = true;
    last = 0;
    raf = requestAnimationFrame(loop);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }

  resize();
  scatter();
  if (reduceMotion) setStage(2);
  else draw();
  updateReadouts();
  window.addEventListener("resize", () => {
    resize();
    draw();
  });
  new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop())).observe(canvas);
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  // play the story once, unprompted: chaos → orbits → a chain in step
  if (!reduceMotion)
    onFirstView(
      canvas,
      () => {
        auto = [setTimeout(() => setStage(1), 3500), setTimeout(() => setStage(2), 14000)];
      },
      0.6
    );
})();
/* =========================================================
   QUERY CONSOLE: a tiny SQL engine over my CV
   ========================================================= */
(function queryConsole() {
  const DB = {
    why_hire_me: {
      cols: ["reason", "evidence"],
      rows: [
        ["owns pipelines end to end", "10+ sources → 50+ Dataform models → dashboards used by 100+ people"],
        ["already speaks your stack", "BigQuery · Dataform · SQL · Python · Airflow · Airbyte · Looker Studio · Power BI"],
        ["proven at scale", "10+ client platforms · ~100 GB a day · 25+ pipeline runs a day"],
        ["automates the boring parts", "reporting + alerting that saves 4–5 hours of manual work a week"],
        ["tests every number before trusting it", "physics training + quality checks built into every pipeline"],
        ["explains it simply", "see the thesis section: lasers and beads, no equations"],
        ["works in two languages", "English (native level) · German (C1)"],
        ["low maintenance", "only spits at dirty data 🦙"],
      ],
    },
    experience: {
      cols: ["company", "role", "start", "end", "stack"],
      rows: [
        ["Verlag Nürnberger Presse", "Data Engineer / Analyst", "2025-02", null, "GCP · BigQuery · Dataform · Cloud Run · Workflows · Looker Studio"],
        ["datadice", "Data Analyst", "2022-02", "2025-01", "GCP · BigQuery · Airflow · Airbyte · Docker · Python"],
      ],
    },
    skills: {
      cols: ["category", "tools"],
      rows: [
        ["languages", "Python, SQL, Bash"],
        ["cloud", "BigQuery, Dataform, Cloud Run, Workflows, Scheduler, Cloud Storage"],
        ["engineering", "Git, Docker, Terraform, CI/CD, Airflow, Airbyte"],
        ["analytics", "Looker Studio, Power BI, data modelling"],
        ["ai_tools", "Codex, Opencode"],
        ["human", "analytical thinking, team player, explains things simply"],
      ],
    },
    education: {
      cols: ["degree", "university", "period", "thesis"],
      rows: [
        ["M.Sc. Physics", "Universität Leipzig", "2019 → 2021", "Oscillation and Synchronised Motion Induced by Delayed Interaction"],
        ["B.Sc. Physics", "Universität Leipzig", "2014 → 2019", "Optimisation of Tabletop MRE for Characterisation of Collagen and Heparin Gels"],
      ],
    },
    certifications: {
      cols: ["name", "provider"],
      rows: [
        ["Google Data Analytics Specialization", "Coursera"],
        ["Machine Learning A–Z: Hands-On Python & R in Data Science", "Udemy"],
        ["BigQuery + Data Studio Grundlagen: Baue dein eigenes DWH", "Udemy"],
        ["SQL for Data Science", null],
      ],
    },
    languages: {
      cols: ["language", "level"],
      rows: [
        ["English", "native level"],
        ["German", "C1"],
      ],
    },
    fun_facts: {
      cols: ["fact"],
      rows: [
        ["Wrote a physics thesis on getting tiny particles to move in step (scroll up to watch them)"],
        ["Plays guitar"],
        ["Grows things in the garden"],
        ["Always has a book on the go"],
        ["Loves to travel"],
        ["Maintains a hand-tuned Neovim config: github.com/brownLlama/llama-nvim"],
      ],
    },
    llamas: {
      cols: ["name", "species", "job", "spits_at"],
      rows: [
        ["Sanu", "human (honorary llama)", "data analytics engineer", "dirty data"],
        ["brownLlama", "llama", "GitHub handle, since forever", "merge conflicts"],
        ["the hero llama", "llama", "data cleaning (see top of page)", "NULL, #REF!, duplicates"],
        ["the scroll llama", "llama", "reading progress (see bottom of screen)", null],
        ["the footer llama", "llama", "security", "nobody. very calm. click it."],
      ],
    },
    contact: {
      cols: ["channel", "value"],
      rows: [
        ["email", "inbox.sanu@gmail.com"],
        ["linkedin", "linkedin.com/in/sanu-maharjan"],
        ["github", "github.com/brownLlama"],
        ["location", "Germany"],
      ],
    },
  };

  const out = $("#console-out");
  const input = $("#console-q");
  const form = $("#console-form");
  const chips = $$("#console-chips .chip");

  class QueryError extends Error {}

  function highlight(q) {
    return esc(q)
      .replace(/\b(SELECT|FROM|WHERE|ORDER BY|LIMIT|SHOW TABLES|LIKE|ASC|DESC|AND|COUNT)\b/gi, '<span class="kw">$1</span>')
      .replace(/(&#39;|')(.*?)\1/g, '<span class="str">\'$2\'</span>');
  }

  function execute(raw) {
    const q = raw.trim().replace(/;+\s*$/, "").replace(/\s+/g, " ");
    if (!q) throw new QueryError("Empty query. Try SELECT * FROM experience;");
    if (/^(show tables|help|\\dt)$/i.test(q)) {
      return {
        cols: ["table_name", "row_count"],
        rows: Object.entries(DB).map(([k, v]) => [k, v.rows.length]),
      };
    }
    if (/^(drop|delete|update|insert|truncate|alter|create)\b/i.test(q)) {
      throw new QueryError("Access Denied: dataset sanu-maharjan:cv is read-only.\n<b>Nice try. The llamas are watching. 🦙 Want write access? Hire me.</b>");
    }
    const m = q.match(
      /^select (.+?) from ([\w.`-]+)(?: where (\w+) (=|like) '([^']*)')?(?: order by (\w+)(?: (asc|desc))?)?(?: limit (\d+))?$/i
    );
    if (!m) throw new QueryError("Syntax error: this tiny engine speaks SELECT … FROM … [WHERE col = / LIKE '…'] [ORDER BY …] [LIMIT n].\n<b>Try SHOW TABLES;</b>");
    const [, colExpr, tblRaw, wCol, wOp, wVal, oCol, oDir, lim] = m;
    const tname = tblRaw.replace(/`/g, "").split(".").pop().toLowerCase();
    const t = DB[tname];
    if (!t) throw new QueryError(`Not found: Table sanu-maharjan:cv.${esc(tname)}\n<b>Try SHOW TABLES;</b>`);

    const colIdx = (c) => {
      const i = t.cols.indexOf(c.toLowerCase());
      if (i < 0) throw new QueryError(`Unrecognized name: ${esc(c)}\n<b>Columns in ${tname}: ${t.cols.join(", ")}</b>`);
      return i;
    };

    let rows = t.rows.slice();
    if (wCol) {
      const i = colIdx(wCol);
      const v = wVal.toLowerCase();
      const rx = new RegExp(`^${v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*").replace(/_/g, ".")}$`, "i");
      rows = rows.filter((r) => (wOp.toLowerCase() === "=" ? String(r[i] ?? "").toLowerCase() === v : rx.test(String(r[i] ?? ""))));
    }
    if (oCol) {
      const i = colIdx(oCol);
      const dir = (oDir || "asc").toLowerCase() === "desc" ? -1 : 1;
      rows.sort((a, b) => String(a[i] ?? "").localeCompare(String(b[i] ?? ""), undefined, { numeric: true }) * dir);
    }
    if (lim) rows = rows.slice(0, Number(lim));

    if (/^count\(\*\)$/i.test(colExpr.trim())) return { cols: ["count"], rows: [[rows.length]] };
    if (colExpr.trim() === "*") return { cols: t.cols, rows };
    const idx = colExpr.split(",").map((c) => colIdx(c.trim()));
    return { cols: idx.map((i) => t.cols[i]), rows: rows.map((r) => idx.map((i) => r[i])) };
  }

  function run(q) {
    const t0 = performance.now();
    let html = `<p class="console__echo">${highlight(q)}</p>`;
    try {
      const res = execute(q);
      const ms = ((performance.now() - t0) / 1000 + 0.012 + Math.random() * 0.03).toFixed(3);
      html += `<table><thead><tr><th class="idx">#</th>${res.cols.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${res.rows
        .map(
          (r, ri) =>
            `<tr>${[ri + 1, ...r]
              .map(
                (v, ci) =>
                  `<td class="${ci === 0 ? "idx" : ""}" style="animation-delay:${ri * 70}ms">${v === null ? '<span class="null">NULL</span>' : esc(v)}</td>`
              )
              .join("")}</tr>`
        )
        .join("")}</tbody></table>
        <p class="console__meta">✓ Query complete · ${res.rows.length} row${res.rows.length === 1 ? "" : "s"} · ${ms} s <span>· 0 B billed (this one's on me)</span></p>`;
    } catch (err) {
      if (!(err instanceof QueryError)) throw err;
      html += `<p class="console__err">${err.message}</p>`;
    }
    out.innerHTML = html;
  }

  let typing = 0;
  async function typeAndRun(q, speed = 22) {
    const id = ++typing;
    chips.forEach((c) => c.classList.toggle("is-active", c.dataset.q === q));
    if (reduceMotion) {
      input.value = q;
    } else {
      input.value = "";
      for (const ch of q) {
        if (id !== typing) return; // another query started
        input.value += ch;
        await sleep(speed);
      }
      await sleep(150);
    }
    if (id === typing) run(q);
  }

  chips.forEach((c) => c.addEventListener("click", () => typeAndRun(c.dataset.q, 14)));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    typing++;
    chips.forEach((c) => c.classList.toggle("is-active", c.dataset.q === input.value.trim()));
    run(input.value);
  });

  onFirstView($(".console"), () => typeAndRun("SELECT * FROM experience;", 35), 0.4);
})();

/* =========================================================
   CASE FILES: tabs + a pipeline you can click through.
   The first time a case shows up, its DAG "runs" once.
   ========================================================= */
(function caseFiles() {
  const tabs = $$(".cases__tab");
  const panels = $$(".case");

  panels.forEach((panel) => {
    const items = $$(".dag li", panel);
    const note = $(".case__note", panel);
    panel.k = 0;
    panel.show = (k) => {
      panel.k = k;
      items.forEach((li, j) => {
        li.classList.toggle("is-active", j === k);
        li.classList.toggle("is-done", j < k);
      });
      const node = items[k];
      note.innerHTML = `<b>${esc($("i", node).textContent)}</b>${$(".dag__note", node).innerHTML}`;
    };
    items.forEach((li, k) =>
      $(".dag__node", li).addEventListener("click", () => {
        panel.runId = null; // a click takes over from the auto-run
        panel.show(k);
      })
    );
    panel.show(0);
  });

  async function run(panel) {
    if (reduceMotion || panel.ran) return;
    panel.ran = true;
    const id = (panel.runId = {});
    const n = $$(".dag li", panel).length;
    for (let k = 0; k < n; k++) {
      if (panel.runId !== id) return;
      panel.show(k);
      await sleep(1700);
    }
  }

  function select(i, focus) {
    tabs.forEach((tab, j) => {
      tab.setAttribute("aria-selected", String(j === i));
      tab.tabIndex = j === i ? 0 : -1;
    });
    panels.forEach((p, j) => (p.hidden = j !== i));
    if (focus) tabs[i].focus();
    run(panels[i]);
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => select(i));
    tab.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      select((i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length, true);
    });
  });
  onFirstView($(".cases"), () => run(panels[0]), 0.35);
  document.addEventListener("langchange", () => panels.forEach((p) => p.show(p.k)));
})();

/* =========================================================
   Toast (used by the llama easter egg)
   ========================================================= */
const toast = $("#toast");
let toastTimer;
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add("is-on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-on"), 2200);
}

/* =========================================================
   🦙 Footer pasture: a llama wanders; click it for a fact
   ========================================================= */
(function pasture() {
  const field = $("#pasture");
  const btn = $("#pasture-llama");
  const bubble = $("#llama-bubble");
  const facts = [
    "Llamas hum to talk to each other. Hmmmm. 🎵",
    "A group of llamas is a herd. Scroll up to the lab, mine walk in sync.",
    "Llamas only spit when annoyed. I only spit at dirty data.",
    "brownLlama has been my handle for years. The llama is non-negotiable.",
    "Llamas are great guards. So are Dataform assertions.",
    "No llamas were harmed in the cleaning of this data.",
    "Fun fact: a llama never ships to prod on a Friday.",
    "Psst. Type “llama” anywhere on the page.",
  ].map((f, i) => () => t(`llama.f${i}`, f));
  const touch = window.matchMedia("(hover: none) and (pointer: coarse)").matches;
  if (touch) facts[7] = () => t("llama.f7t", "Psst. Tap me 5 times, fast.");
  let taps = [];
  let factIdx = Math.floor(Math.random() * facts.length);
  let x = 40;
  let target = 40;
  let pauseUntil = 0;
  let talking = false;
  let running = false;
  let last = 0;

  function place() {
    btn.style.transform = `translateX(${x}px)`;
  }
  function tick(now) {
    if (!running) return;
    const dt = Math.min(50, now - (last || now));
    last = now;
    const maxX = field.clientWidth - btn.offsetWidth;
    if (!talking && now > pauseUntil) {
      const dx = target - x;
      if (Math.abs(dx) < 1) {
        btn.classList.remove("is-walking");
        pauseUntil = now + 1200 + Math.random() * 3500; // graze a bit
        target = Math.random() * maxX;
      } else {
        btn.classList.add("is-walking");
        btn.classList.toggle("is-left", dx < 0);
        x += Math.sign(dx) * Math.min(Math.abs(dx), dt * 0.045);
        place();
      }
    }
    requestAnimationFrame(tick);
  }
  function start() {
    if (running || reduceMotion) return;
    running = true;
    last = 0;
    requestAnimationFrame(tick);
  }

  let hideTimer;
  btn.addEventListener("click", () => {
    talking = true;
    btn.classList.remove("is-walking");
    btn.classList.add("is-humming");
    const now = Date.now();
    taps = taps.filter((t0) => now - t0 < 3000).concat(now);
    if (taps.length >= 5) {
      taps = [];
      bubble.textContent = t("llama.call", "Hmmmm! 🎵 (that's llama for “everyone, run!”)");
      startStampede();
    } else {
      bubble.textContent = facts[factIdx++ % facts.length]();
    }
    bubble.classList.toggle("is-right", x > field.clientWidth - 280);
    bubble.classList.add("is-on");
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      bubble.classList.remove("is-on");
      btn.classList.remove("is-humming");
      talking = false;
    }, 3800);
  });

  place();
  new IntersectionObserver(([e]) => (e.isIntersecting ? start() : (running = false))).observe(field);
})();

/* =========================================================
   🦙 Secret: type "llama" anywhere → a stampede.
   Every herd is different: coats, sizes, ornaments, babies (crias)
   running next to a parent, and the odd golden llama.
   Realism notes:
   - legs have a hip and a knee, and gallop in a rotary pattern
   - stride time is computed from size and speed, so hooves move at
     ground speed while planted (no moonwalking)
   - nearer llamas are bigger, lower on screen and faster (parallax)
   ========================================================= */
const startStampede = (function stampede() {
  let buffer = "";
  let busy = false;
  document.addEventListener("keydown", (e) => {
    if (e.target.closest?.("input, textarea, [contenteditable]") || e.key.length !== 1) return;
    buffer = (buffer + e.key.toLowerCase()).slice(-5);
    if (buffer === "llama") {
      buffer = "";
      run();
    }
  });

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const chance = (p) => Math.random() < p;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // real llama coats: fur, a darker shade (far side, wool texture), muzzle, foot pads
  const COATS = [
    { fur: "#f1ede4", shade: "#d3cbbb", muzzle: "#f7f3ec" }, // white
    { fur: "#dcc19c", shade: "#bb9c74", muzzle: "#ecdcc6" }, // fawn
    { fur: "#b07f55", shade: "#8c6140", muzzle: "#cba27f" }, // light brown
    { fur: "#7b4f35", shade: "#5d3a26", muzzle: "#9c745c" }, // brown
    { fur: "#4a3326", shade: "#33231a", muzzle: "#6e5546", dark: true }, // dark brown
    { fur: "#2e2a27", shade: "#1f1c1a", muzzle: "#55504b", dark: true }, // black
    { fur: "#9b948b", shade: "#7a746c", muzzle: "#bdb7ae" }, // grey
    { fur: "#a5542f", shade: "#823e20", muzzle: "#c47c5a" }, // red
  ];
  const GOLD = { fur: "#e6c27a", shade: "#c49a4c", muzzle: "#f3dfae" };
  const CLOTH = ["#88c0d0", "#bf616a", "#a3be8c", "#b48ead", "#ebcb8b", "#5e81ac", "#d08770"];
  const PAD = "#3d3733";
  let uid = 0;

  // hips in SVG units; knees sit 21 units lower, feet reach the ground at y≈95
  const LEGS = {
    hindFar: [25, 57],
    frontFar: [58, 57],
    hindNear: [30, 58],
    frontNear: [63, 58],
  };
  const PHASE = {
    gallop: { hindFar: 0, hindNear: 0.1, frontNear: 0.45, frontFar: 0.55 }, // rotary gallop
    pace: { hindNear: 0, frontNear: 0, hindFar: 0.5, frontFar: 0.5 }, // llamas pace: same-side legs together
  };

  function leg(name, gait, upper, lower, hind) {
    const [x, y] = LEGS[name];
    const k = y + 21; // knee / hock
    const w = hind ? 5.2 : 4.4; // hind thighs are broader
    const delay = `animation-delay:calc(var(--cyc) * ${-PHASE[gait][name]})`;
    return `<g class="hl-leg hl-${gait}" style="transform-origin:${x}px ${y}px;${delay}">
      <path d="M${x - w} ${y - 4}C${x - w} ${y + 7} ${x - 2.6} ${k - 6} ${x - 2.1} ${k}L${x + 2.1} ${k}C${x + 2.6} ${k - 6} ${x + w} ${y + 7} ${x + w} ${y - 4}Z" fill="${upper}"/>
      <g class="hl-shin hl-${gait}" style="transform-origin:${x}px ${k}px;${delay}">
        <circle cx="${x}" cy="${k}" r="2.2" fill="${lower}"/>
        <rect x="${x - 1.7}" y="${k}" width="3.4" height="${94 - k}" rx="1.7" fill="${lower}"/>
        <path d="M${x - 2.2} ${92.6}C${x - 2.7} ${95.2} ${x + 4.8} ${95.6} ${x + 5.4} ${93.7}C${x + 4.8} ${92.2} ${x + 1} ${91.9} ${x - 2.2} ${92.6}Z" fill="${PAD}"/>
        <path d="M${x + 2.6} ${92.6}l.9 1.9M${x + 4.6} ${92.9}q.9 .3 .8 1.1" stroke="#1d1a18" stroke-width=".45" fill="none" stroke-linecap="round"/>
      </g>
    </g>`;
  }

  const BODY = "M20 47C28 42 46 42 58 43C64 44 68 49 68 55C68 61 64 65 58 65C50 66 40 66 32 64C26 63 18 61 15 55C13 51 15 48 20 47Z";
  const NECK = "M58 47C60 34 62 24 66 14L75 16C73 26 71 38 69.5 54C66 57 60 55 58 47Z";
  const HEAD = "M66 14C66 9 70 7 74 8C79 9 84 11 87 14C89 16 89 19 87 21C85 23 81 23 78 22C75 21 72 20 70 21C68 21 66 18 66 14Z";
  // short curved strokes that read as wool
  const WOOL = [[24, 50], [31, 47.5], [38, 51], [45, 47.5], [52, 50], [27, 56.5], [35, 57], [43, 55], [50, 57], [57, 53], [62, 47], [64.5, 36], [66, 26], [63.5, 42]];

  function fringe(x0, x1, y, r) {
    // the long fibre hanging under belly and chest
    let d = `M${x0} ${y - 1}`;
    for (let x = x0; x < x1; x += r * 2) d += `q${r} ${r * 1.9} ${r * 2} 0`;
    return d + "Z";
  }

  function llamaSvg(o) {
    const c = o.coat;
    const id = `hlg${++uid}`;
    const headFur = o.twoTone || c.fur;
    const lowNear = o.socks ? "#f3efe7" : c.fur;
    const lowFar = o.socks ? "#d6cfc2" : c.shade;
    const g = o.gait;
    const [c1, c2, c3] = o.cloth;
    const fr = o.fluffy ? 1.7 : 1.1;
    let s = `<svg viewBox="6 -6 88 104" aria-hidden="true">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/>
      </linearGradient></defs>
      <ellipse class="hl-shadow hl-${g}" cx="42" cy="95.4" rx="28" ry="2.4" fill="rgba(15,18,24,0.3)"/>
      <g class="hl-bob hl-${g}">
        <path class="hl-tail" d="M18 49C12 45.5 9.5 48.5 10.5 52.5C12.5 54 16 52 18.5 50.5Z" fill="${c.shade}"/>
        ${leg("hindFar", g, c.shade, lowFar, true)}
        ${leg("frontFar", g, c.shade, lowFar, false)}
        <path d="${BODY}" fill="${c.fur}"/>
        <path d="${fringe(28, 62, 65.2, fr)}" fill="${c.fur}"/>`;
    if (o.patches) {
      s += `<path d="M36 50C40 46 48 47 50 51C51 56 44 59 39 57C35 56 34 53 36 50Z" fill="${o.patches}"/>
        <path d="M18 50C20 47 25 47 26 51C26 55 21 56 19 54Z" fill="${o.patches}"/>`;
    }
    s += `${leg("hindNear", g, c.fur, lowNear, true)}${leg("frontNear", g, c.fur, lowNear, false)}
        <path d="${BODY}" fill="url(#${id})"/>
        <path d="${WOOL.slice(0, 10).map(([x, y]) => `M${x} ${y}q1.6 -1.3 3.2 0`).join("")}" stroke="${c.shade}" stroke-width=".7" fill="none" stroke-linecap="round" opacity=".55"/>`;
    if (o.blanket) {
      s += `<path d="M32 43.6C40 42.2 47 42.2 54 43.2L55 56.2C47 57.2 40 57.2 31.4 56.2Z" fill="${c1}"/>
        <path d="M31.8 47.4C40 46.4 47 46.4 54.3 47.2L54.4 49C47 48.3 40 48.3 31.8 49.2Z" fill="${c2}"/>
        <path d="M31.6 51.6C40 50.8 47 50.8 54.6 51.6L54.7 53.2C47 52.6 40 52.6 31.6 53.4Z" fill="${c3}"/>`;
      for (let x = 32.4; x < 54.6; x += 1.9) s += `<rect x="${x}" y="56.2" width=".8" height="2.4" rx=".4" fill="${c2}"/>`;
    } else if (o.bags) {
      s += `<path d="M34 41.6C40 40.4 46 40.4 52 41.4L52 46.4L34 46.6Z" fill="#9a6e48"/>
        <rect x="35" y="45" width="15.5" height="13" rx="3" fill="#7f5a3b"/>
        <rect x="35" y="45" width="15.5" height="4.4" rx="1.8" fill="#9a6e48"/>
        <rect x="42" y="48.2" width="2" height="2.4" rx=".4" fill="#ebcb8b"/>
        <path d="M37 45.5l-1 13M48.6 45.5l1 13" stroke="#5f4229" stroke-width=".5"/>`;
    }
    // neck and head move together, counter to the body
    s += `<g class="hl-neck">
        <path d="${NECK}" fill="${headFur}"/>
        <path d="${fringe(64, 71, 55, fr)}" fill="${headFur}"/>`;
    if (o.patches) s += `<path d="M63.8 30C66 26 70 27 70.2 31C70.2 35 66 37 64.4 34Z" fill="${o.patches}"/>`;
    s += `<path d="${NECK}" fill="url(#${id})" opacity=".7"/>
        <path d="${WOOL.slice(10).map(([x, y]) => `M${x} ${y}q1.4 -1.1 2.8 0`).join("")}" stroke="${c.shade}" stroke-width=".6" fill="none" stroke-linecap="round" opacity=".5"/>`;
    if (o.scarf) {
      s += `<path class="hl-flutter" style="transform-origin:62px 36px" d="M62.5 35L54 37.5L55.2 41.6L63 37.6Z" fill="${c2}"/>
        <path d="M61.6 33.6L72.4 35.2L72.1 38.6L61.1 37Z" fill="${c1}"/>`;
    }
    if (o.bell) {
      s += `<path d="M60.6 39L71.6 40.6L71.4 42.8L60.2 41.3Z" fill="${c1}"/>
        <g class="hl-swing" style="transform-origin:71px 42.6px">
          <rect x="70.6" y="42.6" width=".8" height="1.6" fill="#4c566a"/>
          <path d="M68.6 47.4Q68.6 44 71 44Q73.4 44 73.4 47.4Z" fill="#ebcb8b" stroke="#b48b3e" stroke-width=".4"/>
        </g>`;
    }
    s += `<g class="hl-head">
          <g class="hl-ears">
            <path d="M65 10.5C63.5 6 63.5 1 66 -1.8C67.5 1.5 68.5 6 68.5 10Z" fill="${c.shade}"/>
            <path d="M67.5 10C66.5 5 67 0 70.5 -2.5C71.5 1 72 5 71.5 9.5Z" fill="${headFur}"/>
            <path d="M68.6 8.6C68.2 5 68.6 1.6 70.2 -.4" stroke="${c.shade}" stroke-width=".7" fill="none" opacity=".7"/>`;
    if (o.tassels) {
      s += `<g class="hl-swing" style="transform-origin:70.8px 1px">
              <path d="M70.8 1L72.6 7.6" stroke="${c2}" stroke-width=".6"/>
              <circle cx="72.8" cy="8.8" r="1.7" fill="${c1}"/><circle cx="71.3" cy="7.8" r="1.2" fill="${c2}"/><circle cx="74.2" cy="7.9" r="1.2" fill="${c3}"/>
            </g>`;
    }
    s += `</g>
          <path d="${HEAD}" fill="${headFur}"/>
          <path d="M80 14.5C83 13 88 14 88.4 17.5C88.6 20.5 85 22.6 81.5 21.8C79 21.2 78.4 16 80 14.5Z" fill="${c.muzzle}"/>
          <path d="${HEAD}" fill="url(#${id})" opacity=".6"/>`;
    if (c.dark) s += `<ellipse cx="76.5" cy="13" rx="2.6" ry="1.9" fill="${c.muzzle}" opacity=".8"/>`;
    s += `<path d="M74.6 13.2C75.4 11.8 77.6 11.6 78.4 12.9C77.6 14.3 75.6 14.5 74.6 13.2Z" fill="#17130f"/>
          <circle cx="77.4" cy="12.6" r=".5" fill="#fff" opacity=".9"/>
          <path d="M75 12.3l-.7 -1M76 11.8l-.3 -1.1M77.2 11.7l.1 -1.1" stroke="#17130f" stroke-width=".35" stroke-linecap="round"/>
          <path d="M85.6 15.6q1 .3 1.3 1.3" stroke="#2a2420" stroke-width=".55" fill="none" stroke-linecap="round"/>
          <path d="M87.6 19.6q-1.9 .9 -4.2 .3M87.5 19.7v1.3" stroke="#2a2420" stroke-width=".45" fill="none" stroke-linecap="round"/>`;
    if (o.flower) {
      s += `<g>${[0, 72, 144, 216, 288]
        .map((a) => `<circle cx="${73.2 + 1.3 * Math.cos((a * Math.PI) / 180)}" cy="${7.6 + 1.3 * Math.sin((a * Math.PI) / 180)}" r="1.05" fill="${c1}"/>`)
        .join("")}<circle cx="73.2" cy="7.6" r=".75" fill="#ebcb8b"/></g>`;
    }
    if (o.crown) {
      s += `<path d="M63.5 7.5L64.5 3L66.5 5.5L68 2L69.5 5.5L71.5 3L72.5 7.5Z" fill="#ebcb8b" stroke="#c28a3a" stroke-width=".4"/>`;
    }
    s += `</g></g></g></svg>`;
    return s;
  }

  function randomLlama() {
    const coat = pick(COATS);
    const o = { coat, cloth: [pick(CLOTH), pick(CLOTH), pick(CLOTH)] };
    const look = Math.random();
    if (look < 0.15) o.patches = pick(COATS.filter((x) => x !== coat)).fur;
    else if (look < 0.28) o.twoTone = pick(COATS.filter((x) => x !== coat)).fur;
    else if (look < 0.4) o.socks = true;
    o.fluffy = chance(0.3);
    if (chance(0.45)) o.blanket = true;
    else if (chance(0.25)) o.bags = true;
    o.tassels = chance(0.45);
    o.bell = chance(0.2);
    o.scarf = !o.bell && chance(0.15);
    o.flower = !o.tassels && chance(0.15);
    return o;
  }

  // a puff of dust kicked up by the back hooves: it trails a little behind
  // and fades within half a second, so there is never dust without a llama
  function dust(runner, size, speed, dir) {
    const p = document.createElement("span");
    p.className = "hl-dust";
    p.style.cssText = `width:${size * 0.24}px;height:${size * 0.24}px;${dir > 0 ? "left" : "right"}:14%`;
    runner.prepend(p);
    p.animate(
      [
        { transform: "translate(0, 0) scale(0.4)", opacity: 0.55 },
        { transform: `translate(${-dir * speed * 0.16}px, ${-size * 0.08}px) scale(1.4)`, opacity: 0 },
      ],
      { duration: 450, easing: "cubic-bezier(.2,.7,.4,1)" }
    ).onfinish = () => p.remove();
  }

  function run() {
    if (busy || reduceMotion) {
      showToast(t("toast.stampede", "🦙 Stampede! You found the secret llamas."));
      return;
    }
    busy = true;
    const W = window.innerWidth;
    const H = window.innerHeight;
    const unit = clamp(W / 1200, 0.55, 1.15); // smaller herd on phones
    const dir = chance(0.5) ? 1 : -1;
    const golden = chance(0.1);
    showToast(golden ? t("toast.golden", "🦙 Stampede! …and was that a golden llama? ✨") : t("toast.stampede", "🦙 Stampede! You found the secret llamas."));

    const herd = document.createElement("div");
    herd.className = "stampede";
    herd.setAttribute("aria-hidden", "true");

    // adults: z = depth (0 far … 1 near)
    const n = Math.round(rand(12, 17) * (W < 640 ? 0.65 : 1));
    const members = Array.from({ length: n }, () => {
      const z = Math.random();
      const pace = z < 0.5 && chance(0.25);
      return {
        z,
        look: randomLlama(),
        size: (50 + 95 * z) * unit * rand(0.9, 1.1),
        speed: (150 + 240 * z) * unit * rand(0.93, 1.07) * (pace ? 0.7 : 1),
        gait: pace ? "pace" : "gallop",
        start: Math.pow(Math.random(), 1.4) * 2.6, // most of the herd early, a few stragglers
        bottom: 2 + (1 - z) * 26,
      };
    });
    if (golden) {
      const m = members.reduce((a, b) => (Math.abs(b.z - 0.7) < Math.abs(a.z - 0.7) ? b : a));
      Object.assign(m.look, { coat: GOLD, crown: true, twoTone: null, patches: null, socks: false });
      m.golden = true;
    }
    // crias: little ones keeping up with a parent
    members
      .filter((m) => m.z > 0.35 && m.gait === "gallop")
      .slice(0, Math.round(rand(2, 4)))
      .forEach((parent) => {
        const look = randomLlama();
        look.coat = chance(0.6) ? parent.look.coat : look.coat;
        look.bags = look.bell = false;
        members.push({
          ...parent,
          z: parent.z + 0.01,
          look,
          size: parent.size * rand(0.5, 0.58),
          start: parent.start + rand(-0.25, 0.3),
          bottom: parent.bottom - 1.2,
          golden: false,
        });
      });

    let longest = 0;
    const timers = [];
    members.forEach((m) => {
      const S = m.size;
      // stride time so planted hooves move exactly at ground speed
      const cyc = clamp(((m.gait === "gallop" ? 0.98 : 0.54) * S) / m.speed, 0.22, 0.85);
      const runner = document.createElement("div");
      runner.className = "hl-runner" + (m.z < 0.35 ? " hl-far" : "") + (m.golden ? " hl-golden" : "");
      runner.style.cssText = `width:${S}px;bottom:${m.bottom}vh;z-index:${Math.round(m.z * 100) + 1};--cyc:${cyc.toFixed(3)}s`;
      const leap = document.createElement("div");
      leap.className = "hl-leap";
      leap.innerHTML = llamaSvg({ ...m.look, gait: m.gait });
      if (dir < 0) leap.firstElementChild.style.transform = "scaleX(-1)";
      runner.appendChild(leap);
      herd.appendChild(runner);

      const x0 = dir > 0 ? -S - 40 : W + 40;
      const x1 = dir > 0 ? W + 40 : -S - 40;
      const dur = (Math.abs(x1 - x0) / m.speed) * 1000;
      const delay = m.start * 1000;
      runner.animate([{ transform: `translateX(${x0}px)` }, { transform: `translateX(${x1}px)` }], {
        duration: dur,
        delay,
        easing: "linear",
        fill: "both",
      });
      // a few show-offs leap once mid-run
      if (chance(0.3) && m.gait === "gallop") {
        leap.animate(
          [
            { transform: "translateY(0) rotate(0deg)" },
            { transform: `translateY(${-S * 0.3}px) rotate(${-dir * 6}deg)`, offset: 0.45, easing: "ease-in" },
            { transform: "translateY(0) rotate(0deg)" },
          ],
          { duration: cyc * 1700, delay: delay + dur * rand(0.25, 0.6), easing: "ease-out" }
        );
      }
      if (m.z > 0.3) {
        const startDust = setTimeout(() => {
          timers.push(setInterval(() => dust(runner, S, m.speed, dir), cyc * 1000));
        }, delay);
        timers.push(startDust);
      }
      longest = Math.max(longest, delay + dur);
    });

    document.body.appendChild(herd);
    setTimeout(() => {
      timers.forEach((id) => (clearTimeout(id), clearInterval(id)));
      herd.remove();
      busy = false;
    }, longest + 1000);
  }

  // shareable: brownllama.github.io/#stampede
  const fromLink = () => location.hash === "#stampede" && setTimeout(run, 700);
  window.addEventListener("hashchange", fromLink);
  fromLink();

  return run;
})();


/* =========================================================
   For the curious ones who open DevTools
   ========================================================= */
console.log(
  "%c🦙 -- you opened the console. we'd get along.\n%cSELECT * FROM sanu WHERE problem = 'your messy data';\n→ inbox.sanu@gmail.com\n(also try: type “llama” on the page)",
  "color:#88c0d0;font:14px monospace",
  "color:#a3be8c;font:12px monospace"
);

// last: switch to the saved language once every module has its English text
applyLang();

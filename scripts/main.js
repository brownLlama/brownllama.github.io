const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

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
  toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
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
const sectionIds = ["top", "problems", "about", "query", "experience", "contact"];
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

  const cols = ["order_date", "customer", "city", "revenue"];
  // [raw, clean] per cell; dup rows get removed during cleaning
  const rows = [
    { raw: ["2024/01/03", "ACME gmbh", " berlin", "1.200,50 €"], clean: ["2024-01-03", "Acme GmbH", "Berlin", "1200.50"] },
    { raw: ["03.01.24", "Acme GmbH", "Berlin", "1200.5"], dup: true },
    { raw: ["2024-01-04", "Nord AG", "MUNICH", "NULL"], clean: ["2024-01-04", "Nord AG", "Munich", "760.00"] },
    { raw: ["4 Jan 2024", "nord ag", "München", "980"], clean: ["2024-01-04", "Nord AG", "Munich", "980.00"] },
    { raw: ["2024-01-05", "Polar Ltd", "hamburg", "#REF!"], clean: ["2024-01-05", "Polar Ltd", "Hamburg", "1430.00"] },
    { raw: ["2024-01-05", "Frost & Co", "Berlin", "2,310"], clean: ["2024-01-05", "Frost & Co", "Berlin", "2310.00"] },
  ];
  const issueCount = rows.reduce((n, r) => n + (r.dup ? 1 : r.raw.filter((v, i) => v !== r.clean[i]).length), 0);

  const agg = {};
  rows.filter((r) => !r.dup).forEach((r) => {
    const city = r.clean[2];
    agg[city] = agg[city] || { orders: 0, revenue: 0 };
    agg[city].orders++;
    agg[city].revenue += parseFloat(r.clean[3]);
  });
  const aggRows = Object.entries(agg).sort((a, b) => b[1].revenue - a[1].revenue);
  const money = (n, d = 2) => n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });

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
    body.innerHTML = `<table><thead><tr><th>city</th><th class="num">orders</th><th class="num">revenue_eur</th></tr></thead><tbody>${aggRows
      .map(([c, a]) => `<tr><td>${c}</td><td class="num">${a.orders}</td><td class="num">${money(a.revenue)}</td></tr>`)
      .join("")}</tbody></table>
      <p class="bars__note" style="margin-top:1rem">✓ assert unique(order_id) · ✓ not_null(revenue) · ✓ accepted_values(city)</p>`;
  }

  function renderBars(animate = true) {
    const max = aggRows[0][1].revenue;
    body.innerHTML = `<div class="bars"><p class="bars__title">Revenue by city · Jan 2024</p>${aggRows
      .map(
        ([c, a]) => `<div class="bar"><span>${c}</span><span class="bar__track"><span class="bar__fill" data-w="${(a.revenue / max) * 100}"></span></span><span class="bar__val">€${money(a.revenue, 0)}</span></div>`
      )
      .join("")}<p class="bars__note">● refreshed daily at 06:00 · 0 manual steps</p></div>`;
    const fills = $$(".bar__fill", body);
    const go = () => fills.forEach((f) => (f.style.width = `${f.dataset.w}%`));
    animate ? requestAnimationFrame(() => requestAnimationFrame(go)) : go();
  }

  if (reduceMotion) {
    steps.forEach((s) => s.classList.add("is-done"));
    file.textContent = "dashboard · revenue_by_city";
    setStatus("● live", "ok");
    renderBars(false);
    return;
  }

  (async function loop() {
    for (;;) {
      // 1. extract
      setStep(0);
      file.textContent = "raw_orders.csv";
      setStatus("extracting…", "run");
      renderRaw();
      await wait(900);
      markIssues();
      setStatus(`⚠ ${issueCount} issues`, "warn");
      await wait(1600);

      // 2. clean
      setStep(1);
      caption.textContent = "// my llama only spits at dirty data";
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
      file.textContent = "stg_orders";
      setStatus("✓ 0 issues", "ok");
      caption.textContent = defaultCaption;
      caption.classList.remove("is-llama");
      await wait(1300);

      // 3. model
      setStep(2);
      file.textContent = "fct_revenue_by_city.sqlx";
      setStatus("building…", "run");
      renderModel();
      await wait(900);
      setStatus("✓ tests passed", "ok");
      await wait(1700);

      // 4. serve
      setStep(3);
      file.textContent = "dashboard · revenue_by_city";
      setStatus("● live", "ok");
      renderBars();
      await wait(4200);
    }
  })();
})();

/* =========================================================
   LAB: Kuramoto model (M.Sc. thesis nod)
   dθᵢ/dt = ωᵢ + K·r·sin(ψ − θᵢ)
   ========================================================= */
(function kuramotoLab() {
  const canvas = $("#lab-canvas");
  const ctx = canvas.getContext("2d");
  const btn = $("#lab-toggle");
  const readout = $("#lab-r");
  const herd = $("#lab-herd");
  const showR = () => {
    readout.textContent = r.toFixed(2);
    herd.textContent = r > 0.9 ? "· the herd walks in step 🦙" : "";
  };
  const N = 80;
  const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
  const osc = Array.from({ length: N }, () => {
    const w = 1 + 0.4 * gauss();
    return { w, th: Math.random() * Math.PI * 2, c: w < 0.8 ? "#5e81ac" : w < 1.2 ? "#88c0d0" : "#8fbcbb" };
  });
  let K = 0;
  let r = 0;
  let psi = 0;
  let size = 320;
  let dpr = 1;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    size = canvas.clientWidth || 320;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function order() {
    let x = 0,
      y = 0;
    osc.forEach((o) => {
      x += Math.cos(o.th);
      y += Math.sin(o.th);
    });
    r = Math.hypot(x, y) / N;
    psi = Math.atan2(y, x);
  }

  function step(dt) {
    order();
    osc.forEach((o) => (o.th += (o.w + K * r * Math.sin(psi - o.th)) * dt));
  }

  function draw() {
    const c = size / 2;
    const R = size * 0.36;
    ctx.clearRect(0, 0, size, size);
    // rings
    ctx.strokeStyle = "#434c5e";
    ctx.lineWidth = 1;
    [0.55, 1, 1.25].forEach((k) => {
      ctx.beginPath();
      ctx.arc(c, c, R * k, 0, Math.PI * 2);
      ctx.stroke();
    });
    // oscillators: radius encodes natural frequency
    osc.forEach((o) => {
      const rr = R * (0.78 + Math.max(-0.4, Math.min(0.4, o.w - 1)) * 0.9);
      ctx.fillStyle = o.c;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(c + rr * Math.cos(o.th), c + rr * Math.sin(o.th), 3.2, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    // order parameter vector
    const ex = c + R * r * Math.cos(psi);
    const ey = c + R * r * Math.sin(psi);
    ctx.strokeStyle = "#ebcb8b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.fillStyle = "#ebcb8b";
    ctx.beginPath();
    ctx.arc(ex, ey, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(c, c, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  let running = false;
  let raf;
  let frame = 0;
  function loop() {
    step(0.022);
    step(0.022);
    draw();
    if (++frame % 6 === 0) showR();
    if (running) raf = requestAnimationFrame(loop);
  }
  function start() {
    if (running || reduceMotion) return;
    running = true;
    raf = requestAnimationFrame(loop);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }

  function setCoupling(on) {
    K = on ? 2.4 : 0;
    btn.setAttribute("aria-pressed", String(on));
    btn.textContent = on ? "Decouple ⇹" : "Couple ⇄";
    if (!on) osc.forEach((o) => (o.th += (Math.random() - 0.5) * 3)); // shake things up again
    if (reduceMotion) {
      for (let i = 0; i < 800; i++) step(0.02);
      order();
      draw();
      showR();
    }
  }
  btn.addEventListener("click", () => setCoupling(K === 0));

  resize();
  order();
  draw();
  showR();
  window.addEventListener("resize", () => {
    resize();
    draw();
  });
  new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop())).observe(canvas);
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  // show the effect once, unprompted
  if (!reduceMotion) onFirstView(canvas, () => setTimeout(() => K === 0 && setCoupling(true), 1800), 0.6);
})();

/* =========================================================
   QUERY CONSOLE: a tiny SQL engine over my CV
   ========================================================= */
(function queryConsole() {
  const DB = {
    experience: {
      cols: ["company", "role", "start", "end", "stack"],
      rows: [
        ["Verlag Nürnberger Presse", "Data Engineer / Analyst", "2025-02", null, "GCP · BigQuery · Dataform · Cloud Run · Workflows · LLMs"],
        ["datadice", "Data Analyst", "2022-02", "2025-01", "GCP · BigQuery · Airflow · Airbyte · Docker · Python"],
      ],
    },
    skills: {
      cols: ["category", "tools"],
      rows: [
        ["languages", "Python, SQL, Bash"],
        ["cloud", "BigQuery, Dataform, Cloud Run, Workflows, Scheduler, Cloud Storage"],
        ["engineering", "Git, Docker, Terraform, CI/CD, Airflow, Airbyte"],
        ["analytics", "Looker Studio, Power BI, time-series forecasting"],
        ["ai", "LLM agents, Codex, Opencode"],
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
        ["Wrote a physics thesis on synchronising oscillators (scroll up and press Couple)"],
        ["Plays guitar"],
        ["Grows things in the garden"],
        ["Always has a book on the go"],
        ["Loves to travel"],
        ["Maintains a hand-tuned Neovim config: github.com/brownLlama/llama_nvim"],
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
        ["location", "Neu-Ulm, Germany"],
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
   Copy email
   ========================================================= */
const toast = $("#toast");
let toastTimer;
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add("is-on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-on"), 2200);
}
$("#copy-email").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText("inbox.sanu@gmail.com");
    showToast("✓ copied · the llama approves 🦙");
  } catch {
    showToast("inbox.sanu@gmail.com");
  }
});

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
  ];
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
    bubble.textContent = facts[factIdx++ % facts.length];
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
   🦙 Secret: type "llama" anywhere → stampede
   ========================================================= */
(function stampede() {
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

  function run() {
    showToast("🦙 Stampede! You found the secret llamas.");
    if (busy || reduceMotion) return;
    busy = true;
    const herd = document.createElement("div");
    herd.className = "stampede";
    herd.setAttribute("aria-hidden", "true");
    let longest = 0;
    for (let i = 0; i < 12; i++) {
      const size = 34 + Math.random() * 56;
      const dur = 2.6 + Math.random() * 2.6;
      const delay = Math.random() * 1.6;
      longest = Math.max(longest, dur + delay);
      const runner = document.createElement("div");
      runner.className = "runner is-walking is-running";
      runner.style.cssText = `width:${size}px;bottom:${4 + Math.random() * 38}vh;animation-duration:${dur}s;animation-delay:${delay}s;z-index:${Math.round(size)}`;
      runner.appendChild(makeLlama(document.createElement("span")));
      herd.appendChild(runner);
    }
    document.body.appendChild(herd);
    setTimeout(() => {
      herd.remove();
      busy = false;
    }, (longest + 0.5) * 1000);
  }
})();

/* =========================================================
   For the curious ones who open DevTools
   ========================================================= */
console.log(
  "%c🦙 -- you opened the console. we'd get along.\n%cSELECT * FROM sanu WHERE problem = 'your messy data';\n→ inbox.sanu@gmail.com\n(also try: type “llama” on the page)",
  "color:#88c0d0;font:14px monospace",
  "color:#a3be8c;font:12px monospace"
);

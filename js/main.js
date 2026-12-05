/* Third Rail Talent — page behaviour. No libraries. Loaded after config.js and data.js. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const CFG = window.TRT_CONFIG || {};
  const TALENT = window.TRT_TALENT || [];
  const AGENTS = window.TRT_AGENTS || [];
  const DEMO = !CFG.web3formsKey || CFG.web3formsKey === "YOUR_ACCESS_KEY_HERE";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- 1. Roster: build flip cards from data.js ---------- */
  const grid = $("#roster-grid");
  grid.innerHTML = TALENT.map((t, i) => {
    const tags = esc(t.tags.join(" · "));
    return `
    <li class="tcard reveal" data-cats="${t.cats.join(" ")}" style="--tilt:${i % 2 ? 1 : -1}">
      <div class="tcard__inner">
        <button class="tcard__face tcard__front" type="button" aria-label="${esc(t.name)}, ${tags}. Show details">
          <img src="img/${t.img}" alt="${esc(t.name)}, ${tags}" loading="lazy" width="800" height="1067" style="object-position:${t.focus}">
          <span class="tcard__name">${esc(t.name)}</span>
          <span class="tcard__role">${tags}</span>
          <span class="tcard__hint"><i></i>Check dates</span>
        </button>
        <div class="tcard__face tcard__back" inert>
          <p class="eyebrow">Third Rail Talent</p>
          <h3>${esc(t.name)}</h3>
          <p class="tcard__role">${tags}</p>
          <p class="tcard__line">${esc(t.line)}</p>
          <button class="btn btn--primary btn--sm js-check" type="button" data-talent="${esc(t.name)}">Check dates →</button>
          <button class="tcard__close js-unflip" type="button">← Back</button>
        </div>
      </div>
    </li>`;
  }).join("");

  const setFlip = (card, on, focus = true) => {
    card.classList.toggle("is-flipped", on);
    $(".tcard__front", card).inert = on;
    $(".tcard__back", card).inert = !on;
    if (focus) (on ? $(".js-check", card) : $(".tcard__front", card)).focus({ preventScroll: true });
  };
  const unflipAll = (except) => $$(".tcard.is-flipped").forEach((c) => c !== except && setFlip(c, false, false));

  grid.addEventListener("click", (e) => {
    const card = e.target.closest(".tcard");
    if (!card) return;
    if (e.target.closest(".js-check")) {
      const name = e.target.closest(".js-check").dataset.talent;
      const sel = $("#talent-select");
      sel.value = name;
      setFlip(card, false, false);
      $("#availability").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
      setTimeout(() => $("#project-select").focus({ preventScroll: true }), reduce ? 0 : 700);
    } else if (e.target.closest(".js-unflip")) {
      setFlip(card, false);
    } else if (e.target.closest(".tcard__front")) {
      unflipAll(card);
      setFlip(card, true);
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const card = document.activeElement && document.activeElement.closest(".tcard.is-flipped");
    if (card) setFlip(card, false);
  });

  /* ---------- 2. Roster filter (subway line bullets) ---------- */
  const lines = $$(".line");
  const count = $("#roster-count");
  lines.forEach((btn) => btn.addEventListener("click", () => {
    const f = btn.dataset.filter;
    lines.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    unflipAll();
    let shown = 0;
    $$(".tcard", grid).forEach((card) => {
      const show = f === "all" || card.dataset.cats.split(" ").includes(f);
      card.hidden = !show;
      if (show) shown++;
    });
    count.textContent = `Showing ${shown} of ${TALENT.length}`;
  }));

  /* ---------- 3. Fill the talent and agent dropdowns ---------- */
  $("#talent-select").innerHTML =
    `<option value="">Choose talent</option>` +
    TALENT.map((t) => `<option>${esc(t.name)}</option>`).join("") +
    `<option>Not sure yet, recommend someone</option>`;
  $("#agent-select").innerHTML =
    `<option>Any agent</option>` + AGENTS.map((a) => `<option>${esc(a.name)}</option>`).join("");

  /* ---------- 4. Agents list ---------- */
  $("#agents-list").innerHTML = AGENTS.map((a) => `
    <li class="agent reveal">
      <img src="img/${a.img}" alt="${esc(a.name)}" loading="lazy" width="600" height="800">
      <div>
        <h3>${esc(a.name)}</h3>
        <p class="agent__title">${esc(a.title)}</p>
        <p class="agent__line">${esc(a.line)}</p>
        <button class="btn btn--outline btn--sm" type="button" data-open-call data-agent="${esc(a.name)}">Book office hours</button>
      </div>
    </li>`).join("");

  /* ---------- 5. Book a call dialog ---------- */
  const dialog = $("#call-dialog");
  document.addEventListener("click", (e) => {
    const opener = e.target.closest("[data-open-call]");
    if (opener) {
      $("#agent-select").value = opener.dataset.agent || "Any agent";
      closeMenu();
      dialog.showModal();
      return;
    }
    if (e.target.closest("[data-close-call]")) { dialog.close(); return; }
    // A click on the dimmed area outside the box lands on the <dialog> element itself, outside its rectangle.
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    }
  });

  /* ---------- 6. Forms → Web3Forms (or demo mode) ---------- */
  $$(".js-form").forEach((form) => form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("button[type=submit]", form);
    const status = $(".form__status", form);
    const label = btn.textContent;
    btn.disabled = true;
    btn.textContent = "Sending…";
    status.textContent = "";
    try {
      if (DEMO) {
        await new Promise((r) => setTimeout(r, 600));
      } else {
        const fd = new FormData(form);
        fd.append("access_key", CFG.web3formsKey);
        const res = await fetch("https://api.web3forms.com/submit", { method: "POST", headers: { Accept: "application/json" }, body: fd });
        const json = await res.json();
        if (!json.success) throw new Error(json.message || "Send failed");
      }
      const done = document.createElement("div");
      done.className = "form-success";
      done.tabIndex = -1;
      done.innerHTML =
        `<p class="eyebrow">Doors closing</p><h3>You're <em>on board.</em></h3><p>${esc(form.dataset.success)}</p>` +
        (DEMO ? `<p class="form-success__demo">Demo mode: nothing was sent.</p>` : "");
      form.hidden = true;
      form.after(done);
      done.focus({ preventScroll: true });
    } catch (err) {
      status.textContent = `That didn't go through. Please try again, or email ${CFG.email}.`;
      btn.disabled = false;
      btn.textContent = label;
    }
  }));

  /* ---------- 7. Line map: stations + progress ---------- */
  const stations = $$("[data-station]");
  const mapList = $("#linemap-list");
  mapList.innerHTML = stations.map((s, i) =>
    `<li><a href="#${s.id}"><span>${String(i + 1).padStart(2, "0")} · ${esc(s.dataset.station)}</span></a></li>`).join("");
  const mapItems = $$("li", mapList);
  let ticking = false;
  const updateLine = () => {
    ticking = false;
    const mid = scrollY + innerHeight * 0.5;
    const tops = stations.map((s) => s.getBoundingClientRect().top + scrollY);
    const n = tops.length;
    let p = 0, active = -1;
    if (mid >= tops[n - 1]) { p = 1; active = n - 1; }
    else if (mid > tops[0]) {
      for (let i = 0; i < n - 1; i++) {
        if (mid < tops[i + 1]) { active = i; p = (i + (mid - tops[i]) / (tops[i + 1] - tops[i])) / (n - 1); break; }
      }
    }
    document.documentElement.style.setProperty("--line-progress", p.toFixed(4));
    mapItems.forEach((li, i) => {
      li.classList.toggle("is-passed", i < active);
      li.classList.toggle("is-active", i === active);
      if (i === active) $("a", li).setAttribute("aria-current", "true"); else $("a", li).removeAttribute("aria-current");
    });
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(updateLine); } };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  updateLine();

  /* ---------- 8. Hero departure board ---------- */
  const board = $("#board");
  const boardText = $("#board-text");
  const STOPS = [
    { text: "THE ROSTER · 7 TALENT", href: "#roster", label: "The Roster" },
    { text: "AVAILABILITY · REQUEST A HOLD", href: "#availability", label: "Check availability" },
    { text: "THE AGENTS · OFFICE HOURS", href: "#agents", label: "The Agents" },
    { text: "MEMBERSHIP · NOW BOARDING", href: "#membership", label: "Membership" },
    { text: "JOIN THIRD RAIL · SUBMISSIONS OPEN", href: "#join", label: "Join Third Rail" }
  ];
  const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let stop = 0, flapTimer;
  const flap = (text) => {
    clearTimeout(flapTimer);
    if (reduce) { boardText.textContent = text; return; }
    let frame = 0;
    const total = 16;
    const tick = () => {
      boardText.textContent = [...text].map((c, i) =>
        c === " " || c === "·" || frame >= 4 + total * (i / text.length) ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0]).join("");
      if (frame++ < total + 4) flapTimer = setTimeout(tick, 45);
    };
    tick();
  };
  setInterval(() => {
    if (document.hidden || board.matches(":hover, :focus-visible")) return;
    stop = (stop + 1) % STOPS.length;
    board.href = STOPS[stop].href;
    board.setAttribute("aria-label", `Next stop: ${STOPS[stop].label}`);
    flap(STOPS[stop].text);
  }, 4000);

  /* ---------- 9. Membership pass tilt (mouse only) ---------- */
  const pass = $("#pass");
  if (pass && !reduce && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const wrap = pass.parentElement;
    wrap.addEventListener("pointermove", (e) => {
      const r = wrap.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      pass.style.transform = `rotateY(${(x * 12).toFixed(2)}deg) rotateX(${(-y * 10).toFixed(2)}deg)`;
      pass.style.setProperty("--glow-x", `${((x + 0.5) * 100).toFixed(1)}%`);
      pass.style.setProperty("--glow-y", `${((y + 0.5) * 100).toFixed(1)}%`);
    });
    wrap.addEventListener("pointerleave", () => { pass.style.transform = ""; });
  }

  /* ---------- 10. Scroll reveal ---------- */
  const reveals = $$(".reveal");
  if (reduce || !("IntersectionObserver" in window)) {
    reveals.forEach((el) => el.classList.add("is-in"));
  } else {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    reveals.forEach((el) => io.observe(el));
  }

  /* ---------- 11. Mobile menu + sticky bar ---------- */
  const toggle = $(".nav__toggle");
  function closeMenu() {
    document.body.classList.remove("menu-open");
    toggle.setAttribute("aria-expanded", "false");
  }
  toggle.addEventListener("click", () => {
    const open = !document.body.classList.contains("menu-open");
    document.body.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  });
  $$(".nav__links a").forEach((a) => a.addEventListener("click", closeMenu));
  // Hide the sticky bar while someone is typing so it never covers a field.
  document.addEventListener("focusin", (e) => {
    if (e.target.matches("input, select, textarea")) document.body.classList.add("is-typing");
  });
  document.addEventListener("focusout", () => document.body.classList.remove("is-typing"));
})();

(function () {
  "use strict";
  var CHECKOUT = {
    basico: "https://pay.cakto.com.br/xrb7k7e_1067647",
    premium: "https://pay.cakto.com.br/nooa24f"
  };
  var PRICE = { basico: 19.9, premium: 27.9 };
  var FEE = 0.99;
  var UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "src", "sck", "fbclid", "xcod"];
  var K_UTM = "louveme:utms", K_ONCE = "louveme:track-once", K_DRAFT = "louveme:draft:v3", K_FLOW = "louveme:flow:v3", K_ORDER = "louveme:pedido";

  function store(s) { try { return s === "l" ? window.localStorage : window.sessionStorage; } catch (e) { return null; } }
  function get(s, k, d) { try { var v = store(s).getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function set(s, k, v) { try { store(s).setItem(k, JSON.stringify(v)); } catch (e) {} }
  var brl = function (n) { return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }); };

  /* ---------- tracking (espera o pixel da Utmify carregar) ---------- */
  var queue = [];
  function flush() {
    if (typeof window.fbq !== "function") return false;
    while (queue.length) {
      var e = queue.shift();
      try { window.fbq(e.std ? "track" : "trackCustom", e.name, e.params); } catch (x) {}
    }
    return true;
  }
  var tries = 0, timer = setInterval(function () { if (flush() || ++tries > 60) clearInterval(timer); }, 250);
  function track(name, params, std) {
    queue.push({ name: name, params: params || {}, std: !!std });
    try { (window.dataLayer = window.dataLayer || []).push(Object.assign({ event: name }, params || {})); } catch (x) {}
    flush();
  }
  function trackOnce(key, name, params, std) {
    var done = get("s", K_ONCE, []);
    if (done.indexOf(key) > -1) return;
    done.push(key); set("s", K_ONCE, done); track(name, params, std);
  }

  /* ---------- UTMs: guarda e repassa para o checkout ---------- */
  (function saveUtms() {
    try {
      var q = new URLSearchParams(location.search), got = get("s", K_UTM, {}), any = false;
      UTM_KEYS.forEach(function (k) { var v = q.get(k); if (v) { got[k] = v; any = true; } });
      if (any) { set("s", K_UTM, got); set("l", K_UTM, got); }
    } catch (e) {}
  })();
  function withUtms(url) {
    try {
      var u = new URL(url), saved = Object.assign({}, get("l", K_UTM, {}), get("s", K_UTM, {})), q = new URLSearchParams(location.search);
      UTM_KEYS.forEach(function (k) { var v = q.get(k) || saved[k]; if (v && !u.searchParams.has(k)) u.searchParams.set(k, v); });
      return u.toString();
    } catch (e) { return url; }
  }

  /* ---------- foto do hero: aparece suave, sem bloco vazio ---------- */
  document.querySelectorAll(".hero-img img").forEach(function (im) {
    var ok = function () { im.classList.add("ok"); };
    if (im.complete && im.naturalWidth) ok(); else { im.addEventListener("load", ok); im.addEventListener("error", ok); }
  });

  /* ---------- Natal: prazo e faixa ---------- */
  (function xmas() {
    var now = Date.now();
    var deadline = Date.UTC(2026, 11, 24, 3, 0, 0);   /* 23/12/2026 23:59:59 em Fortaleza (UTC-3) */
    var over = Date.UTC(2026, 11, 26, 3, 0, 0);       /* depois de 25/12: some a faixa de Natal */
    if (now >= deadline) document.querySelectorAll("[data-xmas-deadline]").forEach(function (el) { el.hidden = true; });
    if (now >= over) ["xmasBar", "xmasCard"].forEach(function (id) { var el = document.getElementById(id); if (el) el.hidden = true; });
  })();

  /* ---------- players ---------- */
  var current = null;
  function fmt(s) { if (!isFinite(s)) return "0:00"; s = Math.floor(s); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }
  document.querySelectorAll(".player").forEach(function (p) {
    var btn = p.querySelector(".play"), fill = p.querySelector(".pfill"), cur = p.querySelector(".pcur"), dur = p.querySelector(".pdur"), bar = p.querySelector(".pbar");
    var audio = null;
    function icon(playing) { btn.innerHTML = '<svg><use href="#i-' + (playing ? "pause" : "play") + '"/></svg>'; }
    function ensure() {
      if (audio) return audio;
      audio = new Audio(p.dataset.src); audio.preload = "metadata";
      audio.addEventListener("timeupdate", function () { fill.style.width = (audio.currentTime / audio.duration * 100 || 0) + "%"; cur.textContent = fmt(audio.currentTime); });
      audio.addEventListener("loadedmetadata", function () { dur.textContent = fmt(audio.duration); });
      audio.addEventListener("ended", function () { icon(false); });
      audio.addEventListener("pause", function () { icon(false); });
      audio.addEventListener("play", function () { icon(true); });
      return audio;
    }
    btn.addEventListener("click", function () {
      var a = ensure();
      if (a.paused) {
        if (current && current !== a) current.pause();
        current = a; a.play().catch(function () {});
        trackOnce("play:" + p.dataset.name, "PlayDemo", { demo: p.dataset.name });
      } else a.pause();
    });
    bar.addEventListener("click", function (e) {
      var a = ensure(), r = bar.getBoundingClientRect();
      if (a.duration) a.currentTime = (e.clientX - r.left) / r.width * a.duration;
    });
  });

  /* ---------- formulário (uma tela) ---------- */
  var MOMENTS = ["Natal", "Aniversário", "Homenagem", "Gratidão", "Outro"];
  var PLAN_LABEL = {
    basico: "Plano Básico · R$ 20,89 com taxa — 1 música personalizada em 3 versões",
    premium: "Plano Premium · R$ 28,89 com taxa — 5 músicas, 3 versões de cada (15 faixas) + Kit Digital"
  };
  var d = Object.assign({ experience: "story", recipientName: "", moment: "", momentOther: "", specialStory: "", whatsapp: "", email: "", plan: "", code: "" }, get("s", K_DRAFT, {}));
  try { ["louveme:draft:v2", "louveme:draft:v3", "louveme:flow:v2"].forEach(function (k) { window.localStorage.removeItem(k); }); } catch (e) {}
  if (MOMENTS.indexOf(d.moment) < 0) d.moment = "";
  var flow = get("s", K_FLOW, { consent: false });
  var $ = function (id) { return document.getElementById(id); };
  var card = $("fcard");
  if (!card) return;

  function code() { var c = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", s = ""; for (var i = 0; i < 5; i++) s += c[Math.floor(Math.random() * c.length)]; return "LM-" + s; }
  if (!d.code) d.code = code();
  function save() { set("s", K_DRAFT, d); set("s", K_FLOW, { consent: $("consent").checked }); }

  function renderOpts(id, list, key, extra) {
    var box = $(id); box.innerHTML = "";
    list.forEach(function (val) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "opt" + (extra ? " " + extra : ""); b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", d[key] === val ? "true" : "false");
      b.textContent = (key === "plan" ? PLAN_LABEL[val] : val);
      b.addEventListener("click", function () {
        d[key] = val; save(); clearErr(key); renderOpts(id, list, key, extra);
        if (key === "plan") { renderTotal(); track("SelectPlan", { plan: val }); }
        if (key === "moment") renderMomentOther(true);
      });
      box.appendChild(b);
    });
  }
  function setExperience(x) { d.experience = x === "kids" ? "kids" : "story"; track("SelectExperience", { experience: d.experience }); save(); renderAll(); }

  ["recipientName", "momentOther", "specialStory", "whatsapp", "email"].forEach(function (k) {
    var el = $(k); el.value = d[k] || "";
    el.addEventListener("input", function () { d[k] = el.value; save(); clearErr(k); if (k === "recipientName") $("orderWho").textContent = el.value.trim(); });
  });
  $("consent").checked = !!flow.consent;
  $("consent").addEventListener("change", function () { save(); clearErr("consent"); });

  function renderMomentOther(focus) {
    var on = d.moment === "Outro";
    $("f-momentOther").hidden = !on;
    if (on && focus) $("momentOther").focus();
  }
  function momentText() { return d.moment === "Outro" && (d.momentOther || "").trim() ? "Outro: " + d.momentOther.trim() : d.moment; }
  function renderTotal() {
    var t = $("total"), p = d.plan;
    $("premiumNote").hidden = p !== "premium";
    if (!p) { t.textContent = ""; return; }
    t.innerHTML = "Total no pagamento: <strong>" + brl(PRICE[p] + FEE) + "</strong> (" + brl(PRICE[p]) + " + " + brl(FEE) + " de taxa)." +
      (p === "basico" ? " Se aceitar o upgrade Premium de " + brl(8) + " oferecido no pagamento: " + brl(PRICE.basico + 8 + FEE) + "." : "");
  }
  function renderAll() {
    renderOpts("o-moment", MOMENTS, "moment");
    renderOpts("o-plan", ["basico", "premium"], "plan", "plan");
    $("fexp").textContent = "Louve.me " + (d.experience === "kids" ? "Kids" : "Story");
    renderTotal(); renderMomentOther(false);
    $("orderCode").textContent = d.code; $("orderWho").textContent = (d.recipientName || "").trim();
    $("next").textContent = "Ir para o pagamento →";
  }

  function clearErr(k) { var e = card.querySelector('[data-err="' + k + '"]'); if (e) { e.textContent = ""; e.classList.remove("on"); } }
  function showErrs(errs) {
    card.querySelectorAll(".err[data-err]").forEach(function (e) { e.textContent = ""; e.classList.remove("on"); });
    Object.keys(errs).forEach(function (k) { var e = card.querySelector('[data-err="' + k + '"]'); if (e) { e.textContent = errs[k]; e.classList.add("on"); } });
    var first = card.querySelector(".err.on"); if (first) first.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  function phone(v) {
    var n = (v || "").replace(/\D/g, "");
    if (n.indexOf("00") === 0) n = n.slice(2);
    if (n.length === 10 || n.length === 11) n = "55" + n;
    if (n.indexOf("55") === 0 && (n.length === 12 || n.length === 13)) return "+" + n;
    if (n.length >= 8 && n.length <= 15 && v.trim().charAt(0) === "+") return "+" + n;
    return null;
  }
  function validate() {
    var e = {}, len = function (v) { return (v || "").trim().length; };
    if (len(d.recipientName) < 2) e.recipientName = "Informe o nome de quem vai receber (pelo menos 2 letras).";
    if (MOMENTS.indexOf(d.moment) < 0) e.moment = "Escolha a ocasião.";
    else if (d.moment === "Outro" && len(d.momentOther) < 2) e.momentOther = "Escreva qual é a ocasião.";
    if (len(d.specialStory) < 5) e.specialStory = "Conte em poucas linhas a história ou a mensagem.";
    if (!phone(d.whatsapp)) e.whatsapp = "Número inválido. Use DDD + número, ex.: (11) 99999-9999.";
    if (!len(d.email)) e.email = "Informe seu e-mail: ele é usado no comprovante e na entrega.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email.trim())) e.email = "Confira o e-mail.";
    if (!d.plan) e.plan = "Escolha um plano para continuar.";
    if (!$("consent").checked) e.consent = "Marque a autorização para continuar.";
    return e;
  }
  $("next").addEventListener("click", function () {
    var e = validate(); showErrs(e);
    if (Object.keys(e).length) { track("FormError", { fields: Object.keys(e).join(",") }); return; }
    submit();
  });

  /* pixel: formulário visto (ao aparecer na tela) e formulário iniciado (primeiro toque) */
  if ("IntersectionObserver" in window) {
    var seen = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { trackOnce("view_form", "ViewForm"); seen.disconnect(); } }, { threshold: 0.25 });
    seen.observe(card);
  } else trackOnce("view_form", "ViewForm");
  var startForm = function () { trackOnce("start_form", "StartForm"); };
  card.addEventListener("focusin", startForm); card.addEventListener("pointerdown", startForm);

  var sending = false;
  function submit() {
    if (sending) return;
    sending = true;
    var btn = $("next"); btn.disabled = true; btn.textContent = "Abrindo o pagamento…";
    var plan = d.plan, order = Object.assign({}, d, { whatsapp: phone(d.whatsapp), email: d.email.trim(), moment: momentText(), code: d.code, createdAt: new Date().toISOString(), utms: Object.assign({}, get("l", K_UTM, {}), get("s", K_UTM, {})) });
    set("l", K_ORDER, order);
    var total = Math.round((PRICE[plan] + FEE) * 100) / 100;   /* total com a taxa: 20,89 / 28,89 */
    trackOnce("lead", "Lead", { content_name: plan, value: total, currency: "BRL" }, true);
    /* InitiateCheckout do pixel 1653830012927284: dispara 1 vez por plano na sessão, no clique final, antes de ir para a Cakto */
    trackOnce("ic:" + plan, "InitiateCheckout", { content_name: plan, value: total, currency: "BRL", num_items: 1 }, true);
    track("GoToCheckout", { plan: plan, value: total, currency: "BRL" });
    setTimeout(function () {
      setTimeout(function () { sending = false; btn.disabled = false; renderAll(); $("submitErr").textContent = "O pagamento não abriu? Seu pedido está salvo. Toque em ir para o pagamento de novo."; $("submitErr").classList.add("on"); }, 8000);
      location.href = withUtms(CHECKOUT[plan]);
    }, 350);
  }

  /* atalhos: botões de experiência e de plano pré-selecionam */
  document.querySelectorAll("[data-exp]").forEach(function (a) { a.addEventListener("click", function () { setExperience(a.dataset.exp); }); });
  document.querySelectorAll("[data-plan]").forEach(function (a) { a.addEventListener("click", function () { d.plan = a.dataset.plan; save(); renderAll(); track("SelectPlan", { plan: a.dataset.plan }); }); });
  window.addEventListener("pageshow", function (e) { if (e.persisted) { sending = false; renderAll(); } });

  save();
  renderAll();

  /* CTA fixo no celular: aparece depois do topo e some perto do formulário */
  var sticky = $("sticky"), hero = document.querySelector(".hero"), form = $("criar");
  if (sticky && "IntersectionObserver" in window) {
    var heroOut = false, formIn = false;
    var upd = function () { sticky.classList.toggle("on", heroOut && !formIn); };
    new IntersectionObserver(function (en) { heroOut = !en[0].isIntersecting; upd(); }).observe(hero);
    new IntersectionObserver(function (en) { formIn = en[0].isIntersecting; upd(); }, { rootMargin: "0px 0px -20% 0px" }).observe(form);
  }
})();

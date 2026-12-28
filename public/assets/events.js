/* Famevest Events — progressive enhancement only. All content is in the HTML. */
(function () {
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var today = new Date(); today.setHours(0, 0, 0, 0);
  var D = function (s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); };
  var MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

  // edition date

  // mobile menu
  var mb = $("#menuBtn");
  if (mb) mb.addEventListener("click", function () { var n = $("#navlinks"); n.classList.toggle("open"); mb.setAttribute("aria-expanded", n.classList.contains("open")); });

  // past labels (based on the visitor's date)
  $$(".erow").forEach(function (r) { if (D(r.dataset.end) < today) { r.classList.add("is-past"); var p = $(".past-pill", r); if (p) p.hidden = false; } });
  $$(".ehead .past-pill").forEach(function (p) { if (D(p.dataset.end) < today) p.hidden = false; });

  // copy link
  $$("[data-copy]").forEach(function (b) { b.addEventListener("click", function () {
    var t = b.textContent;
    (navigator.clipboard ? navigator.clipboard.writeText(b.dataset.copy) : Promise.reject()).then(function () { b.textContent = "Link copied"; }, function () { b.textContent = b.dataset.copy; });
    setTimeout(function () { b.textContent = t; }, 2200);
  }); });

  // Supabase (insert-only). window.FV_SB = {url, key} is written into the page at build time.
  // Returns "ok" (saved or already saved), "err", or "off" (not configured yet).
  function fvSend(table, row) {
    var c = window.FV_SB || {}; if (!c.url || !c.key) return Promise.resolve("off");
    var h = { "Content-Type": "application/json", "apikey": c.key, "Prefer": "return=minimal" }; if (/^eyJ/.test(c.key)) h.Authorization = "Bearer " + c.key;
    return fetch(c.url.replace(/\/+$/, "") + "/rest/v1/" + table, { method: "POST", headers: h, body: JSON.stringify(row) })
      .then(function (r) { return r.ok || r.status === 409 ? "ok" : "err"; }, function () { return "err"; });
  }
  var FAIL = "Something went wrong and nothing was sent. Please try again in a moment.";
  var lc = function (v) { return (v || "").trim().toLowerCase(); };
  function utm() { var o = {}; try { new URLSearchParams(location.search).forEach(function (v, k) { if (/^utm_|^ref$/.test(k)) o[k] = v; }); } catch (x) {} return Object.keys(o).length ? o : null; }
  function busy(f, on) { var b = f.querySelector("button:not([type=button])"); if (!b) return; if (on) { b.dataset.t = b.textContent; b.disabled = true; b.textContent = "Sending…"; } else { b.disabled = false; if (b.dataset.t) b.textContent = b.dataset.t; } }
  function remember(em) { try { localStorage.setItem("fv-email", JSON.stringify(em)); } catch (x) {} }

  // newsletter forms
  $$(".nlf").forEach(function (f) { f.addEventListener("submit", function (e) { e.preventDefault();
    var ok = f.parentNode.querySelector(".ok"); if (!f.checkValidity()) return;
    var show = function (m, bad) { ok.textContent = m; ok.hidden = false; ok.classList.toggle("err", !!bad); };
    if (f.website && f.website.value) { show("Thanks."); f.reset(); return; }
    var em = lc(f.querySelector("input[type=email]").value), src = /^story/.test(f.dataset.src) ? f.dataset.src : "events_" + f.dataset.src;
    busy(f, true);
    fvSend("subscribers", { email: em, source: ("newsletter_" + src).slice(0, 80), page: location.pathname.slice(0, 300), utm: utm() }).then(function (r) {
      busy(f, false); if (r === "err") { show(FAIL, true); return; }
      show("Thanks. Check your inbox to confirm your Famevest Weekly subscription."); f.reset(); remember(em);
      try { localStorage.setItem("fv-nl", "true"); (window.dataLayer = window.dataLayer || []).push({ event: "newsletter_signup", src: src, page: location.pathname }); } catch (x) {}
    });
  }); });

  // story analytics: Index referrals and CTA clicks (organic clicks come from Search Console)
  var dl = function (o) { try { (window.dataLayer = window.dataLayer || []).push(o); } catch (x) {} };
  $$("[data-ix]").forEach(function (a) { a.addEventListener("click", function () { dl({ event: "index_referral", entity: a.dataset.ix, page: location.pathname }); }); });
  $$("[data-cta]").forEach(function (a) { a.addEventListener("click", function () { dl({ event: "story_cta", dest: a.dataset.cta, page: location.pathname }); }); });

  // story contents: highlight the section in view
  var toc = $$(".toc a");
  if (toc.length && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) toc.forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#" + en.target.id); }); }); }, { rootMargin: "-20% 0px -70% 0px" });
    toc.forEach(function (a) { var t = document.getElementById(a.getAttribute("href").slice(1)); if (t) io.observe(t); });
  }

  // submit form
  var sf = $("#submitForm");
  if (sf) {
    var m = /[?&]correction=([^&]+)/.exec(location.search); if (m) $("#correction").value = decodeURIComponent(m[1]);
    sf.addEventListener("submit", function (e) { e.preventDefault();
      var ok = $(".ok", sf), d = {};
      var show = function (m, bad) { ok.textContent = m; ok.hidden = false; ok.classList.toggle("err", !!bad); };
      if (sf.website && sf.website.value) { show("Thanks."); sf.reset(); return; }
      new FormData(sf).forEach(function (v, k) { if (k !== "website") d[k] = typeof v === "string" ? v.trim() : v; });
      var em = lc(d.email), payload = {}; Object.keys(d).forEach(function (k) { if (k !== "email" && k !== "name" && k !== "newsletter" && k !== "consent") payload[k] = d[k] || null; });
      payload.consent = d.consent === "on"; payload.newsletter = d.newsletter === "on";
      busy(sf, true);
      var jobs = [fvSend("submissions", { form: "event", email: em, name: d.name, topic: d.inquiry, payload: payload, page: location.pathname.slice(0, 300), utm: utm() })];
      if (payload.newsletter) jobs.push(fvSend("subscribers", { email: em, source: "event_submit", page: location.pathname.slice(0, 300), utm: utm() }));
      Promise.all(jobs).then(function (r) { busy(sf, false);
        if (r.indexOf("err") >= 0) { show(FAIL, true); return; }
        show(d.inquiry === "correction" ? "Thanks. We'll check the correction against the official source." : "Thanks. We'll review the event and check the official source before listing it. We usually reply within 5 working days.");
        remember(em); sf.reset();
      });
    });
  }

  // ---------------- hub: filters, next up, calendar
  var form = $("#filters"); if (!form) return;
  var rows = $$("#listview .erow"), groups = $$("#listview .mgroup");
  var dataEl = $("#evdata"), EV = dataEl ? JSON.parse(dataEl.textContent) : [];
  var state = { when: "upcoming", view: "list", month: null, limit: 10, sel: null };
  var YR = EV.length ? D(EV[0].s).getFullYear() : today.getFullYear();
  var urlOf = {}; EV.forEach(function (e) { urlOf[e.id] = e.u; });

  // live countdowns on featured cards (visitor's date)
  $$(".cd").forEach(function (c) { var n = Math.round((D(c.dataset.start) - today) / 864e5);
    if (D(c.dataset.end) < today) { var card = c.closest(".fmini"); if (card) card.hidden = true; c.textContent = "past"; return; }
    c.textContent = n <= 0 ? "happening now" : n === 1 ? "tomorrow" : "in " + n + " days"; });
  $$(".ecard").forEach(function (c) { if (D(c.dataset.end) < today) c.style.opacity = .55; });

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function match(r, ignoreWhen) {
    var f = form.elements, q = f.q.value.trim().toLowerCase();
    if (q && r.dataset.q.indexOf(q) < 0) return false;
    if (f.month.value && r.dataset.month !== f.month.value) return false;
    if (f.region.value && r.dataset.region !== f.region.value) return false;
    if (f.country.value && r.dataset.country !== f.country.value) return false;
    if (f.category.value && r.dataset.category !== f.category.value) return false;
    if (!ignoreWhen) {
      var past = D(r.dataset.end) < today;
      if (state.when === "upcoming" && past) return false;
      if (state.when === "past" && !past) return false;
    }
    return true;
  }
  function apply() {
    var n = 0;
    var more = 0;
    rows.forEach(function (r) { var ok = match(r); if (ok) n++; r.hidden = !ok || n > state.limit; if (ok && n > state.limit) more++; });
    var sm = $("#showmore"); if (sm) { sm.hidden = !more || state.view !== "list"; sm.textContent = "Show " + Math.min(10, more) + " more " + (more === 1 ? "event" : "events"); }
    groups.forEach(function (g) { g.hidden = !$$(".erow", g).some(function (r) { return !r.hidden; }); });
    $("#empty").hidden = n > 0 || state.view !== "list";
    $$("select.sel", form).forEach(function (s) { s.classList.toggle("set", !!s.value); });
    $$(".mcell").forEach(function (b) { b.classList.toggle("on", b.dataset.m === form.elements.month.value); });
    var active = $$("select.sel", form).some(function (s) { return s.value; }) || form.elements.q.value || state.when !== "upcoming";
    $("#resultbar").innerHTML = (state.view === "cal" ? "Calendar · all dates matching filters" : n + " " + (n === 1 ? "event" : "events") + (state.when === "upcoming" ? " upcoming" : state.when === "past" ? " past" : "")) +
      (active ? ' <button type="button" id="reset">Reset filters</button>' : "");
    var rs = $("#reset"); if (rs) rs.addEventListener("click", reset);
    if (state.view === "cal") renderCal();
  }
  function reset() { form.reset(); state.limit = 10; state.month = null; state.when = "upcoming"; $$("[data-when]", form).forEach(function (b) { b.classList.toggle("on", b.dataset.when === "upcoming"); }); apply(); }
  var smb = $("#showmore"); if (smb) smb.addEventListener("click", function () { state.limit += 10; apply(); });
  form.elements.month.addEventListener("change", function () {
    var f = form.elements.month; state.limit = 10; state.month = null;
    if (f.value && state.when === "upcoming" && !rows.some(function (r) { return r.dataset.month === f.value && D(r.dataset.end) >= today; })) { state.when = "all"; $$("[data-when]", form).forEach(function (x) { x.classList.toggle("on", x.dataset.when === "all"); }); }
  });
  $$(".mcell").forEach(function (b) { b.addEventListener("click", function () {
    var f = form.elements.month; f.value = f.value === b.dataset.m ? "" : b.dataset.m;
    if (f.value && state.when === "upcoming" && !rows.some(function (r) { return r.dataset.month === f.value && D(r.dataset.end) >= today; })) { state.when = "all"; $$("[data-when]", form).forEach(function (x) { x.classList.toggle("on", x.dataset.when === "all"); }); }
    apply(); var c = $("#calendar"); if (c) window.scrollTo({ top: c.getBoundingClientRect().top + scrollY - 70, behavior: "smooth" }); }); });
  form.addEventListener("input", function () { state.limit = 10; apply(); }); form.addEventListener("change", function () { state.limit = 10; apply(); });
  $$("[data-when]", form).forEach(function (b) { b.addEventListener("click", function () { state.when = b.dataset.when; $$("[data-when]", form).forEach(function (x) { x.classList.toggle("on", x === b); }); apply(); }); });
  $$("[data-view]", form).forEach(function (b) { b.addEventListener("click", function () {
    state.view = b.dataset.view; $$("[data-view]", form).forEach(function (x) { x.classList.toggle("on", x === b); });
    $("#listview").hidden = state.view !== "list"; $("#calview").hidden = state.view !== "cal"; apply();
  }); });

  var EVI = {}; EV.forEach(function (e) { EVI[e.id] = e; });
  var MS = MONTHS.map(function (m) { return m.slice(0, 3); });
  function iso(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function span(e) { var s = D(e.s), n = D(e.e);
    if (+s === +n) return s.getDate() + " " + MS[s.getMonth()];
    return s.getMonth() === n.getMonth() ? s.getDate() + "–" + n.getDate() + " " + MS[s.getMonth()] : s.getDate() + " " + MS[s.getMonth()] + " – " + n.getDate() + " " + MS[n.getMonth()]; }
  var COARSE = window.matchMedia && matchMedia("(hover: none)").matches;

  function renderCal(dir) {
    var vis = rows.filter(function (r) { return match(r, true); });
    var ids = vis.map(function (r) { return r.dataset.id; });
    if (!state.month) { var f = form.elements.month.value; var first = vis.filter(function (r) { return D(r.dataset.end) >= today; })[0] || vis[0];
      state.month = f ? new Date(YR, +f - 1, 1) : first ? new Date(D(first.dataset.start).getFullYear(), D(first.dataset.start).getMonth(), 1) : new Date(today.getFullYear(), today.getMonth(), 1); }
    if (form.elements.month.value) state.month = new Date(YR, +form.elements.month.value - 1, 1);
    var m = state.month, y = m.getFullYear(), mo = m.getMonth(), first1 = new Date(y, mo, 1), last1 = new Date(y, mo + 1, 0), off = (first1.getDay() + 6) % 7;
    var start = new Date(y, mo, 1 - off), weeks = "", DAY = 864e5;
    var onDay = {};
    vis.forEach(function (r) { for (var d = D(r.dataset.start); d <= D(r.dataset.end); d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) (onDay[iso(d)] = onDay[iso(d)] || []).push(r.dataset.id); });
    for (var w = 0; w < 6; w++) {
      var ws = new Date(start); ws.setDate(start.getDate() + w * 7);
      if (w > 3 && ws.getMonth() !== mo) break;
      var we = new Date(ws); we.setDate(ws.getDate() + 6);
      var evs = vis.filter(function (r) { return D(r.dataset.start) <= we && D(r.dataset.end) >= ws; })
        .sort(function (a, b) { return D(a.dataset.start) - D(b.dataset.start) || D(b.dataset.end) - D(a.dataset.end); });
      var lanes = [], bars = "";
      evs.forEach(function (r) {
        var e = EVI[r.dataset.id] || {}, s0 = Math.max(0, Math.round((D(r.dataset.start) - ws) / DAY)), e0 = Math.min(6, Math.round((D(r.dataset.end) - ws) / DAY));
        var L = 0; while (lanes[L] !== undefined && lanes[L] >= s0) L++; lanes[L] = e0;
        var cont = D(r.dataset.start) < ws, more = D(r.dataset.end) > we, past = D(r.dataset.end) < today;
        bars += '<a class="cal-bar t-' + (e.cs || "") + (cont ? " cont" : "") + (more ? " more" : "") + (past ? " past" : "") + '" data-id="' + r.dataset.id + '" style="grid-column:' + (s0 + 1) + ' / ' + (e0 + 2) + ';grid-row:' + (L + 2) + '" href="' + esc(e.u || "#") + '"><i></i>' + esc(e.n || "") + '</a>';
      });
      var days = "";
      for (var i = 0; i < 7; i++) { var d = new Date(ws); d.setDate(ws.getDate() + i); var k = iso(d);
        days += '<button type="button" class="cal-day' + (d.getMonth() !== mo ? " out" : "") + (i > 4 ? " wk" : "") + (+d === +today ? " today" : "") + (onDay[k] ? " has" : "") + (state.sel === k ? " sel" : "") + '" data-day="' + k + '" style="grid-column:' + (i + 1) + '" aria-label="' + d.getDate() + " " + MONTHS[d.getMonth()] + (onDay[k] ? ", " + onDay[k].length + " event" + (onDay[k].length > 1 ? "s" : "") : "") + '"><span class="d">' + d.getDate() + '</span></button>'; }
      weeks += '<div class="cal-week" style="grid-template-rows:34px repeat(' + lanes.length + ',26px) minmax(12px,1fr)">' + days + bars + '</div>';
    }
    // agenda: the selected day, or the whole month
    var selD = state.sel && D(state.sel);
    var agIds = ids.filter(function (id) { var e = EVI[id]; if (!e) return false; return selD ? D(e.s) <= selD && D(e.e) >= selD : D(e.s) <= last1 && D(e.e) >= first1; })
      .sort(function (a, b) { return D(EVI[a].s) - D(EVI[b].s); });
    var ag = agIds.map(function (id) { var e = EVI[id], s = D(e.s), past = D(e.e) < today, n = Math.round((s - today) / DAY);
      var when = past ? "Past" : n <= 0 ? "Happening now" : n === 1 ? "Tomorrow" : "In " + n + " days";
      return '<a class="ag t-' + e.cs + (past ? " past" : "") + '" data-id="' + id + '" href="' + esc(e.u) + '"><span class="ag-d"><small>' + MS[s.getMonth()] + '</small><b>' + s.getDate() + '</b></span><span class="ag-t"><b>' + esc(e.n) + '</b><span>' + esc(span(e)) + ' · ' + esc(e.w) + '</span><em>' + esc(e.c) + '</em></span><span class="ag-w">' + when + '</span></a>'; }).join("");
    if (!ag) { var nxt = ids.map(function (id) { return EVI[id]; }).filter(function (e) { return e && D(e.s) > last1; }).sort(function (a, b) { return D(a.s) - D(b.s); })[0];
      ag = '<div class="ag-empty"><p>' + (selD ? "Nothing on " + selD.getDate() + " " + MONTHS[selD.getMonth()] + "." : "No events in " + MONTHS[mo] + " match these filters.") + '</p>' + (nxt && !selD ? '<button type="button" class="btn btn-line btn-sm" data-jump="' + nxt.s + '">Next: ' + esc(nxt.n) + ' →</button>' : "") + '</div>'; }
    // year rail
    var cnt = {}; ids.forEach(function (id) { var e = EVI[id]; if (e && D(e.s).getFullYear() === y) cnt[D(e.s).getMonth()] = (cnt[D(e.s).getMonth()] || 0) + 1; });
    var mx = Math.max.apply(null, [1].concat(Object.keys(cnt).map(function (k) { return cnt[k]; })));
    var rail = MS.map(function (n, i) { var c = cnt[i] || 0; return '<button type="button" class="yr' + (i === mo ? " on" : "") + (c ? "" : " none") + (y === today.getFullYear() && i < today.getMonth() ? " gone" : "") + '" data-goto="' + i + '" aria-label="' + MONTHS[i] + ", " + c + ' events"><span>' + n + '</span><i style="--h:' + Math.round(c / mx * 100) + '%"></i><small>' + (c || "") + '</small></button>'; }).join("");
    var inMonth = ids.filter(function (id) { var e = EVI[id]; return e && D(e.s) <= last1 && D(e.e) >= first1; }).length;
    $("#calview").innerHTML = '<div class="cal2"><div class="yrail" role="group" aria-label="Months of ' + y + '">' + rail + '</div><div class="cal2-grid"><div class="cal"><div class="cal-head"><div><h2>' + MONTHS[mo] + ' <span>' + y + '</span></h2><span class="small muted">' + inMonth + ' event' + (inMonth === 1 ? "" : "s") + ' · use ← → to move between months</span></div><div class="nv"><button type="button" data-mo="-1" aria-label="Previous month">←</button><button type="button" data-today>Next up</button><button type="button" data-mo="1" aria-label="Next month">→</button></div></div><div class="cal-dows">' +
      ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(function (x) { return '<div class="cal-dow">' + x + '</div>'; }).join("") + '</div><div class="cal-weeks' + (dir ? " in-" + (dir > 0 ? "r" : "l") : "") + '">' + weeks + '</div></div>' +
      '<aside class="agenda" aria-live="polite"><div class="ag-h"><h3>' + (selD ? selD.getDate() + " " + MONTHS[selD.getMonth()] : "In " + MONTHS[mo]) + '</h3>' + (selD ? '<button type="button" class="ag-clear" data-clear>Whole month</button>' : '<span class="muted small">' + agIds.length + '</span>') + '</div><div class="ag-list">' + ag + '</div></aside></div><div class="calpop" id="calpop" hidden></div></div>';
    wireCal(y, mo);
  }
  function goMonth(d, dir) { state.month = new Date(d.getFullYear(), d.getMonth(), 1); state.sel = null;
    var ok = state.month.getFullYear() === YR && $('#f-month option[value="' + (state.month.getMonth() + 1) + '"]');
    form.elements.month.value = ok ? String(state.month.getMonth() + 1) : ""; $$(".mcell").forEach(function (b) { b.classList.toggle("on", b.dataset.m === form.elements.month.value); }); renderCal(dir); }
  function wireCal(y, mo) {
    var cv = $("#calview"), pop = $("#calpop"), hideT;
    $$("[data-mo]", cv).forEach(function (b) { b.addEventListener("click", function () { goMonth(new Date(y, mo + +b.dataset.mo, 1), +b.dataset.mo); }); });
    $$("[data-goto]", cv).forEach(function (b) { b.addEventListener("click", function () { var t = +b.dataset.goto; goMonth(new Date(y, t, 1), t - mo); }); });
    var tb = $("[data-today]", cv); if (tb) tb.addEventListener("click", function () { var up = EV.filter(function (e) { return D(e.e) >= today; }).sort(function (a, b) { return D(a.s) - D(b.s); })[0]; if (up) { var d = D(up.s); goMonth(d, d - new Date(y, mo, 1)); } });
    $$("[data-jump]", cv).forEach(function (b) { b.addEventListener("click", function () { var d = D(b.dataset.jump); goMonth(d, 1); }); });
    $$("[data-clear]", cv).forEach(function (b) { b.addEventListener("click", function () { state.sel = null; renderCal(); }); });
    $$(".cal-day", cv).forEach(function (b) { b.addEventListener("click", function () { var k = b.dataset.day, d = D(k);
      if (d.getMonth() !== mo) { goMonth(d, d < new Date(y, mo, 1) ? -1 : 1); state.sel = k; renderCal(); return; }
      state.sel = state.sel === k ? null : k; renderCal();
      if (COARSE) { var a = $(".agenda", cv); if (a) a.scrollIntoView({ behavior: "smooth", block: "nearest" }); } }); });
    function hl(id, on) { $$('[data-id="' + id + '"]', cv).forEach(function (x) { x.classList.toggle("hl", on); }); }
    function show(el) { var e = EVI[el.dataset.id]; if (!e) return; clearTimeout(hideT);
      pop.innerHTML = '<div class="cp t-' + e.cs + '"><span class="cp-cat">' + esc(e.c) + '</span><h4>' + esc(e.n) + '</h4><p>' + esc(e.d) + '<br>' + esc(e.w) + '</p><div class="cp-a"><a class="btn btn-dark btn-sm" href="' + esc(e.u) + '">View event</a><a class="btn btn-line btn-sm" href="' + esc(e.g) + '" target="_blank" rel="noopener nofollow">Add to calendar</a></div></div>';
      pop.hidden = false; var host = $(".cal2", cv).getBoundingClientRect(), r = el.getBoundingClientRect(), pw = Math.min(300, host.width - 16);
      pop.style.width = pw + "px"; pop.style.left = Math.max(8, Math.min(r.left - host.left, host.width - pw - 8)) + "px"; pop.style.top = (r.bottom - host.top + 8) + "px"; pop.dataset.for = el.dataset.id; }
    function hide() { hideT = setTimeout(function () { pop.hidden = true; pop.dataset.for = ""; }, 160); }
    $$(".cal-bar", cv).forEach(function (b) {
      b.addEventListener("mouseenter", function () { hl(b.dataset.id, true); if (!COARSE) show(b); });
      b.addEventListener("mouseleave", function () { hl(b.dataset.id, false); hide(); });
      b.addEventListener("focus", function () { show(b); }); b.addEventListener("blur", hide);
      b.addEventListener("click", function (ev) { if (COARSE && pop.dataset.for !== b.dataset.id) { ev.preventDefault(); show(b); } }); });
    $$(".ag", cv).forEach(function (a) { a.addEventListener("mouseenter", function () { hl(a.dataset.id, true); }); a.addEventListener("mouseleave", function () { hl(a.dataset.id, false); }); });
    pop.addEventListener("mouseenter", function () { clearTimeout(hideT); }); pop.addEventListener("mouseleave", hide);
  }
  document.addEventListener("keydown", function (ev) {
    var cv = $("#calview"); if (!cv || cv.hidden || /input|select|textarea/i.test((document.activeElement || {}).tagName || "")) return;
    if (ev.key === "Escape") { var p = $("#calpop"); if (p) p.hidden = true; }
    if (ev.key === "ArrowLeft" || ev.key === "ArrowRight") { var d = ev.key === "ArrowLeft" ? -1 : 1, m = state.month; if (m) { ev.preventDefault(); goMonth(new Date(m.getFullYear(), m.getMonth() + d, 1), d); } }
  });
  document.addEventListener("click", function (ev) { var p = $("#calpop"); if (p && !p.hidden && !ev.target.closest(".calpop,.cal-bar")) p.hidden = true; });
  (function swipe() { var cv = $("#calview"), x0 = null; if (!cv) return;
    cv.addEventListener("touchstart", function (e) { if (e.target.closest(".cal-weeks")) x0 = e.touches[0].clientX; }, { passive: true });
    cv.addEventListener("touchend", function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 60 && state.month) { var d = dx < 0 ? 1 : -1; goMonth(new Date(state.month.getFullYear(), state.month.getMonth() + d, 1), d); } }, { passive: true }); })();
  apply();
})();

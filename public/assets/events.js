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

  // newsletter forms (connect your email platform here)
  $$(".nlf").forEach(function (f) { f.addEventListener("submit", function (e) { e.preventDefault();
    var ok = f.parentNode.querySelector(".ok"); if (!f.checkValidity()) return; ok.textContent = "You're subscribed to Famevest Weekly. (Demo: connect your email platform.)"; ok.hidden = false; f.reset();
    try { (window.dataLayer = window.dataLayer || []).push({ event: "newsletter_signup", src: /^story/.test(f.dataset.src) ? f.dataset.src : "events_" + f.dataset.src, page: location.pathname }); } catch (x) {}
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
      var ok = $(".ok", sf), ep = sf.dataset.endpoint, body = new FormData(sf);
      var done = function (msg) { ok.textContent = msg; ok.hidden = false; };
      if (!ep) { done("Thanks. Your submission is queued for review. (Demo: set FORM_ENDPOINT in tools/build_events.py to receive submissions.)"); sf.reset(); return; }
      fetch(ep, { method: "POST", body: body, headers: { Accept: "application/json" } }).then(function (r) {
        done(r.ok ? "Thanks. We'll review the event and check the official source before listing it." : "Something went wrong. Please try again."); if (r.ok) sf.reset();
      }, function () { done("Something went wrong. Please try again."); });
    });
  }

  // ---------------- hub: filters, next up, calendar
  var form = $("#filters"); if (!form) return;
  var rows = $$("#listview .erow"), groups = $$("#listview .mgroup");
  var dataEl = $("#evdata"), EV = dataEl ? JSON.parse(dataEl.textContent) : [];
  var state = { when: "upcoming", view: "list", month: null, limit: 10 };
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

  function renderCal() {
    var vis = rows.filter(function (r) { return match(r, true); });
    if (!state.month) { var f = form.elements.month.value; var first = vis.filter(function (r) { return D(r.dataset.end) >= today; })[0] || vis[0];
      state.month = f ? new Date(2027, +f - 1, 1) : first ? new Date(D(first.dataset.start).getFullYear(), D(first.dataset.start).getMonth(), 1) : new Date(today.getFullYear(), today.getMonth(), 1); }
    if (form.elements.month.value) state.month = new Date(2027, +form.elements.month.value - 1, 1);
    var m = state.month, y = m.getFullYear(), mo = m.getMonth(), first1 = new Date(y, mo, 1), off = (first1.getDay() + 6) % 7;
    var start = new Date(y, mo, 1 - off), weeks = "", DAY = 864e5;
    for (var w = 0; w < 6; w++) {
      var ws = new Date(start); ws.setDate(start.getDate() + w * 7);
      if (w > 3 && ws.getMonth() !== mo) break;
      var we = new Date(ws); we.setDate(ws.getDate() + 6);
      // one bar per event per week, in lanes so multi-day events read as a single bar
      var evs = vis.filter(function (r) { return D(r.dataset.start) <= we && D(r.dataset.end) >= ws; })
        .sort(function (a, b) { return D(a.dataset.start) - D(b.dataset.start) || D(b.dataset.end) - D(a.dataset.end); });
      var lanes = [], bars = "";
      evs.forEach(function (r) {
        var s0 = Math.max(0, Math.round((D(r.dataset.start) - ws) / DAY)), e0 = Math.min(6, Math.round((D(r.dataset.end) - ws) / DAY));
        var L = 0; while (lanes[L] !== undefined && lanes[L] >= s0) L++; lanes[L] = e0;
        var a = $("h3 a", r), cont = D(r.dataset.start) < ws, more = D(r.dataset.end) > we;
        bars += '<a class="cal-bar ' + (r.className.match(/t-[a-z-]+/) || [""])[0] + (cont ? " cont" : "") + (more ? " more" : "") + '" style="grid-column:' + (s0 + 1) + ' / ' + (e0 + 2) + ';grid-row:' + (L + 2) + '" href="' + a.getAttribute("href") + '" title="' + esc(a.textContent) + '">' + esc(a.textContent) + '</a>';
      });
      var days = "";
      for (var i = 0; i < 7; i++) { var d = new Date(ws); d.setDate(ws.getDate() + i);
        days += '<div class="cal-day' + (d.getMonth() !== mo ? " out" : "") + (d.getTime() === today.getTime() ? " today" : "") + '" style="grid-column:' + (i + 1) + '"><span class="d">' + d.getDate() + '</span></div>'; }
      weeks += '<div class="cal-week" style="grid-template-rows:30px repeat(' + lanes.length + ',24px) minmax(10px,1fr)">' + days + bars + '</div>';
    }
    var inMonth = vis.filter(function (r) { return D(r.dataset.start) <= new Date(y, mo + 1, 0) && D(r.dataset.end) >= first1; }).length;
    $("#calview").innerHTML = '<div class="cal"><div class="cal-head"><div><h2>' + MONTHS[mo] + " " + y + '</h2><span class="small muted">' + inMonth + ' event' + (inMonth === 1 ? "" : "s") + '</span></div><div class="nv"><button type="button" data-mo="-1" aria-label="Previous month">←</button><button type="button" data-mo="1" aria-label="Next month">→</button></div></div><div class="cal-dows">' +
      ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(function (x) { return '<div class="cal-dow">' + x + '</div>'; }).join("") + '</div>' + weeks + '</div>';
    $$("[data-mo]", $("#calview")).forEach(function (b) { b.addEventListener("click", function () { state.month = new Date(y, mo + +b.dataset.mo, 1); var ok = state.month.getFullYear() === 2027 && $('#f-month option[value="' + (state.month.getMonth() + 1) + '"]'); form.elements.month.value = ok ? String(state.month.getMonth() + 1) : ""; if (!ok) renderCal(); else apply(); }); });
  }
  apply();
})();

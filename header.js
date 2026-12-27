/* Header button: "Dashboard" while this browser is signed in, "Sign in" otherwise. player.js keeps only the date the sign-in runs out.
   It is a label, not a permission: the server still checks every request. */
(function () {
  "use strict";
  // Visitor totals: tells our own server that a page was opened and which kind of place the visit came from. No cookie and no ID.
  // Links we post carry the place, as in playbunkered.com/?from=reddit. ?from=me, or opening the admin page as staff, stops this browser being counted ("bk_nocount").
  // COUNT turns true on the day the server has /web/seen and the privacy policy says so.
  var COUNT = true;
  var PLACES = ["discord", "reddit", "tiktok", "youtube", "twitch", "instagram", "facebook", "x", "steam", "gofundme", "email"], SITES = { discord: /(^|\.)discord(app)?\.com$/, search: /(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|yahoo\.com|ecosia\.org)$/, steam: /(^|\.)steam(powered|community)\.com$/,
    youtube: /(^|\.)(youtube\.com|youtu\.be)$/, twitch: /(^|\.)twitch\.tv$/, reddit: /(^|\.)(reddit\.com|redd\.it)$|^com\.reddit\./, tiktok: /(^|\.)tiktok\.com$/, instagram: /(^|\.)instagram\.com$/, facebook: /(^|\.)(facebook\.com|fb\.me)$/, x: /(^|\.)(t\.co|x\.com|twitter\.com)$/, social: /(^|\.)threads\.(net|com)$/, gofundme: /(^|\.)gofund(me\.com|\.me)$/ };
  (function () {
    var tag = "", mine = false;
    try {   // read the place, then take it out of the address so a copied link does not carry it on
      var here = new URL(location.href); tag = (here.searchParams.get("from") || "").toLowerCase();
      if (tag) { here.searchParams.delete("from"); history.replaceState(history.state, "", here.pathname + here.search + here.hash); }
      if (tag === "me") localStorage.setItem("bk_nocount", "1");
      mine = localStorage.getItem("bk_nocount") === "1";
    } catch (e) {}
    var page = location.pathname.replace(/^\/|(\.html)?$/g, "") || "home", host = "", from = "direct", nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
    if (!COUNT || mine || navigator.webdriver || location.hostname !== "playbunkered.com" || navigator.globalPrivacyControl || navigator.doNotTrack === "1" || !/^[a-z0-9-]{1,60}$/.test(page) || page === "admin") return;
    if (page === "index") page = "home"; if (/^Page not found/i.test(document.title)) page = "not-found";
    try { host = new URL(document.referrer).hostname.replace(/^www\./, ""); } catch (e) {}
    if (/(^|\.)playbunkered\.com$/.test(host) || /(^|\.)epicgames\.com$/.test(host) || (nav && nav.type !== "navigate")) from = "";   // moving around the site, signing in, or reloading is not a new visit
    else if (PLACES.indexOf(tag) >= 0) from = tag;
    else if (host) { from = "other"; for (var k in SITES) if (SITES[k].test(host)) from = k; }
    function tell(what) { try { fetch("https://api.playbunkered.com/web/" + what, { method: "POST", credentials: "omit", keepalive: true }).catch(function () {}); } catch (e) {} }
    tell("seen/" + page + "/" + from);
    // Clicks on Download, once per page opening, with the place the visit came from. That place is not stored: our own links pass it to the next page in the address, which takes it out again.
    var place = from || (PLACES.concat("search", "other", "social").indexOf(tag) >= 0 ? tag : "direct"), got = false;
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[href]"), u; if (!a) return; try { u = new URL(a.href); } catch (x) { return; }
      if (/\/Breakline-Client-Setup\.exe$/.test(u.pathname)) { if (!got) { got = true; tell("got/" + place); } }
      else if (place !== "direct" && u.origin === location.origin && u.pathname !== location.pathname && !a.hasAttribute("download") && !u.searchParams.has("from")) { u.searchParams.set("from", place); a.href = u.href; }
    }, true);
  })();
  // BKSay("Link copied"): read out by screen readers, not shown on the page.
  var live = document.createElement("div"); live.className = "sr"; live.setAttribute("role", "status"); (document.querySelector("header.site") || document.body).append(live);
  window.BKSay = function (t) { live.textContent = ""; setTimeout(function () { live.textContent = t; }, 80); };
  // What the owner set in the admin panel: a banner, switched-off features and the home page's words (/web/site). The last answer is kept for this visit, so
  // nothing jumps on the next page. Without an answer the pages stay as they were published. BKSite gives the fresh answer to news.js.
  function node(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  var PLACE = "https://api.playbunkered.com", AREAS = { signin: /^signin$/, ladder: /^ladder$/, find: /^find$/, friends: /^friends$/, matches: /^match(-.*)?$/ }, NAMES = { signin: "Signing in on the website", ladder: "The ladder", find: "Find a team", friends: "Friends and messages", matches: "Match details" };
  var spot = location.pathname.replace(/^\/|(\.html)?$/g, "") || "index", back = null;
  function keep(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }
  function site(s) {
    var bar = document.querySelector(".bk-ban"), b = s.banner, top = document.querySelector("header.site"); if (bar) bar.remove();
    if (b && keep("bk_ban_shut") !== String(b.set)) {
      bar = node("div", "bk-ban" + (b.kind === "warn" ? " warn" : "")); var t = node("p", "", b.text), x = node("button", "", "\u00d7"); bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Site notice");
      if (b.link) { var more = node("a", "", "Read more"); more.href = /^https:/.test(b.link) ? b.link : "/" + b.link; t.append(" ", more); } x.type = "button"; x.setAttribute("aria-label", "Close this notice"); x.onclick = function () { keep("bk_ban_shut", String(b.set)); bar.remove(); }; bar.append(t, x); if (top) top.before(bar);
    }
    var main = document.getElementById("main"), off = Object.keys(AREAS).filter(function (k) { return s.off.indexOf(k) >= 0 && AREAS[k].test(spot); })[0], gone = /^news-(.+)$/.exec(spot), hid = gone && gone[1] !== "post" && s.gone.indexOf(gone[1]) >= 0, note = document.getElementById("bk-off");
    if (note) { note.remove(); [].forEach.call(main.querySelectorAll(":scope > .bk-away"), function (x) { x.classList.remove("bk-away"); }); }
    if (main && (off || hid)) {
      [].forEach.call(main.children, function (x) { if (!x.classList.contains("subtabs")) x.classList.add("bk-away"); });
      note = node("section"); note.id = "bk-off"; var w = node("div", "wrap"), p = node("p", "lead", off ? NAMES[off] + (off === "friends" || off === "matches" ? " are" : " is") + " switched off for now. Please check back soon." : "This post was taken down."), go = node("a", "btn primary", off ? "Back to home" : "All news"); go.href = off ? "/index.html" : "/news.html"; p.style.margin = "14px 0 24px";
      w.append(node("h1", "", off ? "Back soon" : "Not here any more"), p, go); if (off === "signin") { var st = node("a", "tmute", "Staff sign-in"); st.href = PLACE + "/web/signin?staff=1"; st.style.marginLeft = "18px"; w.append(st); } note.append(w); main.append(note);
    }
    document.documentElement.classList.toggle("bk-nofriends", s.off.indexOf("friends") >= 0); document.documentElement.classList.toggle("bk-nodiscord", s.off.indexOf("discord") >= 0);
    // The words on the home page and the Discord invite. "" = as published.
    var d = s.details, set = function (e, k) { if (!e) return; if (e.bkWas == null) e.bkWas = e.data != null ? e.data : e.textContent; var v = d[k] || e.bkWas; if (e.data != null) e.data = v; else if (e.textContent !== v) e.textContent = v; };
    if (document.querySelector(".hero .roll")) { set(document.querySelector(".hero .tagline").firstChild, "tagline"); set(document.querySelector(".hero h1").firstChild, "headline"); set(document.querySelector(".hero .lead"), "lead"); set(document.querySelector(".hero .row .btn.primary"), "download"); }
    [].forEach.call(document.querySelectorAll('a[href^="https://discord.gg/"]'), function (a) { if (a.closest(".bk-ban, .np-body")) return; if (!a.bkWas) a.bkWas = a.href; a.href = d.discord || a.bkWas; });
  }
  document.head.append(node("style", "", ".bk-ban{position:relative;z-index:70;display:flex;align-items:center;gap:14px;background:#1b3a63;color:#fff;border-bottom:1px solid #4d86cf;padding:9px 16px}.bk-ban.warn{background:#5a3d05;border-color:#ffb02e}.bk-ban p{flex:1;margin:0;text-align:center;font-size:16px;overflow-wrap:anywhere}.bk-ban a{color:#fff;font-weight:700;margin-left:6px}.bk-ban button{flex:none;width:32px;height:32px;background:none;border:0;color:#fff;font-size:24px;line-height:1;cursor:pointer}.bk-ban button:focus-visible{outline:2px solid #fff}.bk-away,.bk-nofriends .hdr-cta a[href='/friends.html'],.bk-nodiscord #dc-go{display:none!important}"));
  try { back = JSON.parse(keep("bk_site")); if (back) site(back); } catch (e) {}
  window.BKSite = fetch(PLACE + "/web/site", { cache: "no-store", credentials: "omit" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (s) { if (!s || !Array.isArray(s.off) || !Array.isArray(s.posts) || !Array.isArray(s.gone) || !s.details) return null; keep("bk_site", JSON.stringify(s)); site(s); return s; }).catch(function () { return null; });

  var b = document.querySelector("header.site .btn.signin"), until = 0;
  try { until = Number(localStorage.getItem("bk_signed_in_until")) || 0; } catch (e) {}
  if (!b || (until * 1000 <= Date.now() && !/^\/dashboard(\.html)?$/.test(location.pathname))) return;   // signing in lands on the dashboard before the date is saved; the answers below sort out anyone who is not signed in
  b.textContent = "Dashboard"; b.href = "/dashboard.html";
  if (/^\/dashboard(\.html)?$/.test(location.pathname)) b.setAttribute("aria-current", "page");

  // Friends and the bell, for signed-in players. ICONS turns true on the day the server has /web/bell and friends.html is published.
  var ICONS = true, API = "https://api.playbunkered.com", box = document.querySelector("header.site .hdr-cta");
  if ((!ICONS && !window.BK_ICONS) || !box) return;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }   // text only: names come from players
  function icon(tag, path) {
    var i = el(tag, "hdr-icon"), svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS("http://www.w3.org/2000/svg", "path");
    svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("aria-hidden", "true"); p.setAttribute("d", path); svg.append(p); i.append(svg, el("span", "hdr-count")); i.lastChild.hidden = true; return i;
  }
  var friends = icon("a", "M9 11.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 2c-4 0-7.5 2-7.5 5V21h15v-2.5c0-3-3.5-5-7.5-5Zm7.5-2a3.5 3.5 0 1 0-1.7-6.56 6 6 0 0 1-.6 6.16c.7.26 1.5.4 2.3.4Zm.9 2.08c1.36 1.2 2.1 2.9 2.1 4.92V21h3v-2.5c0-2.5-2.2-4.5-5.1-4.92Z"),
    bell = icon("button", "M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Zm7-6.5V11c0-3.3-2-6-5.2-6.8V3.3a1.8 1.8 0 0 0-3.6 0v.9C7 5 5 7.7 5 11v4.5l-2 2v1h18v-1l-2-2Z"),
    panel = el("div", "hdr-panel"), notes = null, last = "";
  friends.href = "/friends.html"; bell.type = "button"; bell.setAttribute("aria-expanded", "false"); panel.hidden = true; panel.id = "hdr-notes"; bell.setAttribute("aria-controls", panel.id);
  if (/^\/friends(\.html)?$/.test(location.pathname)) friends.setAttribute("aria-current", "page");
  count(friends, 0, "Friends and messages"); count(bell, 0, "Notifications");
  // Keeps the signed-in buttons on one line at every width; .staff has the Admin link as well.
  document.head.append(el("style", "", ".hdr-admin{display:inline-flex;align-items:center;gap:7px;width:auto;padding:0 9px;text-decoration:none;font:700 14px var(--head);letter-spacing:.08em;text-transform:uppercase}.hdr-admin svg{width:21px;height:21px}" +
    "@media(max-width:1380px){.hdr-cta.staff .btn:not(.primary):not(.signin){display:none}}@media(max-width:1240px){.hdr-cta.icons .btn:not(.primary):not(.signin),.hdr-admin b{display:none}.hdr-admin{width:42px;padding:0;justify-content:center}}" +
    "@media(min-width:981px) and (max-width:1160px){.hdr-cta.icons{gap:4px}.hdr-cta.icons .hdr-icon{width:32px}.hdr-cta.icons .btn.small{padding-left:12px;padding-right:12px}}@media(max-width:600px){.hdr-cta.staff .btn.primary{display:none}}" +
    "@media(max-width:480px){.hdr-cta.staff .hdr-icon{width:36px}}@media(max-width:360px){.hdr-cta.icons{gap:2px}.hdr-cta.icons .hdr-icon{width:30px}header.site .brand img{height:28px}}" +
    ".hdr-who{position:relative;flex:none}.hdr-me{display:grid;place-items:center;width:42px;height:42px;padding:0;border-radius:50%;border:2px solid #fff;background:#1f2126;color:#fff;font:700 16px/1 var(--head);text-transform:uppercase;overflow:hidden;cursor:pointer}.hdr-me:hover,.hdr-me[aria-expanded=true]{border-color:var(--red)}.hdr-me svg{width:24px;height:24px;fill:currentColor}.hdr-me img{width:100%;height:100%;object-fit:cover}.hdr-me img.logo{width:74%;height:74%;object-fit:contain}" +
    ".hdr-menu{position:absolute;z-index:60;top:calc(100% + 10px);right:0;width:210px;background:#10131a;border:1px solid var(--line);box-shadow:0 18px 50px rgba(0,0,0,.6)}.hdr-menu[hidden]{display:none}.hdr-menu b{display:block;padding:13px 16px;border-bottom:1px solid var(--line);font:700 16px var(--head);overflow-wrap:anywhere}.hdr-menu a,.hdr-menu button{display:block;width:100%;box-sizing:border-box;padding:13px 16px;border:0;background:none;color:var(--ink);font:inherit;font-size:16px;text-align:left;text-decoration:none;cursor:pointer}.hdr-menu a:hover,.hdr-menu button:hover{background:#1a1f29}.hdr-menu p{margin:0;padding:0 16px 13px;font-size:14px;color:#ffb4ae}"));
  box.classList.add("icons"); box.prepend(friends, bell); document.querySelector("header.site").append(panel);

  // The player's icon in place of the Dashboard button, as in the launcher: a small menu with Profile and Log out.
  // PICTURES turns true on the day the server has /web/pictures and img/pfp is published. Until then it shows initials.
  var PICTURES = false, chip = el("button", "hdr-me"), menu = el("div", "hdr-menu"), wrap = el("div", "hdr-who"), who = el("b", "", "Your account"), oops = el("p", "", ""), prof = el("a", "", "Profile"), leave = el("button", "", "Log out");
  chip.type = leave.type = "button"; chip.title = "Your account"; chip.setAttribute("aria-label", "Your account"); chip.setAttribute("aria-expanded", "false"); menu.id = "hdr-menu"; chip.setAttribute("aria-controls", menu.id); menu.hidden = oops.hidden = true; oops.setAttribute("role", "status");
  prof.href = "/dashboard.html"; if (/^\/dashboard(\.html)?$/.test(location.pathname)) prof.setAttribute("aria-current", "page");
  chip.append(friends.querySelector("svg").cloneNode(true)); chip.querySelector("path").setAttribute("d", "M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm0 2c-4.7 0-8.5 2.4-8.5 5.5V21h17v-1.5c0-3.1-3.8-5.5-8.5-5.5Z");
  menu.append(who, prof, leave, oops); wrap.append(chip, menu); b.replaceWith(wrap);
  function shut() { menu.hidden = true; chip.setAttribute("aria-expanded", "false"); }
  chip.onclick = function () { var open = menu.hidden; menu.hidden = !open; chip.setAttribute("aria-expanded", String(open)); };
  document.addEventListener("click", function (e) { if (!wrap.contains(e.target)) shut(); });
  wrap.addEventListener("focusout", function (e) { if (e.relatedTarget && !wrap.contains(e.relatedTarget)) shut(); });
  wrap.addEventListener("keydown", function (e) { if (e.key === "Escape" && !menu.hidden) { shut(); chip.focus(); } });
  function forget() { try { localStorage.removeItem("bk_signed_in_until"); } catch (e) {} }
  leave.onclick = function () {
    leave.disabled = true; oops.hidden = true;
    fetch(API + "/web/logout", { method: "POST", credentials: "include" }).then(function (r) { if (!r.ok && r.status !== 401) throw 0; forget(); location.href = "/signin.html"; }).catch(function () { leave.disabled = false; oops.hidden = false; oops.textContent = "Could not log you out. Please try again."; });
  };
  function letters(name) { var w = String(name || "").trim().split(/[\s_.-]+/).filter(Boolean); return w.length ? Array.from(w[0])[0] + (w.length > 1 ? Array.from(w[w.length - 1])[0] : "") : ""; }
  fetch(API + "/web/me", { credentials: "include", cache: "no-store" }).then(function (r) {
    if (r.status === 401) { forget(); b.textContent = "Sign in"; b.href = "/signin.html"; b.removeAttribute("aria-current"); wrap.replaceWith(b); return null; }   // the sign-in ran out
    return r.ok ? r.json() : null;
  }).then(function (m) {
    if (m && m.profile_held) { var pub = document.getElementById("pl-public"); if (pub) pub.prepend(el("p", "", "Our staff have hidden your public profile. Contact support@breaklinegaming.com if you think this is a mistake.")); }
    if (!m || !m.name) return; who.textContent = m.name; chip.setAttribute("aria-label", "Your account, " + m.name); var l = letters(m.name); if (l) chip.textContent = l;
    if (!PICTURES) return;
    return fetch(API + "/web/pictures", { credentials: "include", cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      var id = j && j.picture || "", logo = m.team && m.team.logo || "", src = id === "team" && /^[0-9a-f]{16}$/.test(logo) ? API + "/v1/teams/logo/" + logo + ".png" : /^(mask|crbn_goggle|rank):[A-Za-z0-9]{1,8}$/.test(id) || id === "bunkered" || id === "breakline" ? "/img/pfp/" + id.replace(":", "-") + ".jpg" : "";
      if (!src) return; var i = el("img"); i.alt = ""; i.onload = function () { chip.textContent = ""; chip.append(i); }; if (id === "team") i.className = "logo"; i.src = src;
    });
  }).catch(function () {});

  // Staff only: a way into the admin panel from every page. The server says who is staff, and checks it again on the panel itself.
  fetch(API + "/web/staff", { credentials: "include", cache: "no-store" }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (s) {
    if (s.staff !== true) return;
    var a = icon("a", "M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5l-8-3Zm-1.2 14-3.6-3.6 1.5-1.5 2.1 2.1 4.7-4.7 1.5 1.5-6.2 6.2Z");
    a.classList.add("hdr-admin"); a.href = "/admin.html"; count(a, s.waiting || 0, "Admin panel"); a.insertBefore(el("b", "", "Admin"), a.lastChild);
    if (/^\/admin(\.html)?$/.test(location.pathname)) a.setAttribute("aria-current", "page");
    box.classList.add("staff"); box.prepend(a);
  }).catch(function () {});

  function count(i, n, name) { i.lastChild.hidden = !n; i.lastChild.textContent = n > 99 ? "99+" : n; i.title = name; i.setAttribute("aria-label", name + (n ? ", " + n + " new" : "")); }
  document.addEventListener("bk-reports", function (e) { var a = box.querySelector(".hdr-admin"); if (a) count(a, e.detail, "Admin panel"); });   // the admin panel: a report was dealt with
  function ago(t) { var m = Math.max(0, Math.round((Date.now() / 1000 - t) / 60)); return m < 1 ? "Just now" : m < 60 ? m + " min ago" : m < 1440 ? Math.floor(m / 60) + " h ago" : new Date(t * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric" }); }
  function words(r) { var d = new Date(r.when * 1000); return r.when ? r.text.replace("{day}", function () { return d.toLocaleDateString("en-US", { weekday: "long" }); }).replace("{time}", function () { return d.toLocaleString("en-US", { weekday: "short", hour: "numeric", minute: "2-digit" }); }) : r.text; }
  function show(v) {
    if ("friends" in v) { friends.hidden = v.friends === null; count(friends, v.friends || 0, "Friends and messages"); }
    notes = v.notes; bell.hidden = !notes; if (!notes) { close(); return; }
    count(bell, notes.unread, "Notifications"); var same = JSON.stringify(notes); if (same === last) return; last = same; var had = panel.contains(document.activeElement); panel.textContent = "";
    var top = el("div", "hdr-top"), all = el("button", "", "Mark all as read"); all.type = "button"; all.onclick = function () { read({ all: true }); bell.focus(); }; top.append(el("b", "", "Notifications")); if (notes.unread) top.append(all); panel.append(top);
    if (had) panel.focus({ preventScroll: true });
    if (!notes.items.length) panel.append(el("p", "hdr-none", "Nothing new. Team invites, match changes and results show up here."));
    notes.items.forEach(function (r) {
      var i = el(r.page ? "a" : r.read ? "div" : "button", "hdr-note" + (r.read ? "" : " new")); if (r.page) i.href = "/" + r.page + ".html"; else if (!r.read) i.type = "button";
      i.append(el("b", "", r.title), el("span", "", words(r)), el("small", "", ago(r.time))); if (!r.read) i.onclick = function () { read({ id: r.id }); }; panel.append(i);
    });
  }
  function read(data) {   // keepalive: a tap on a row leaves the page while this is still on its way
    fetch(API + "/web/bell/read", { method: "POST", credentials: "include", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }).then(function (r) { return r.ok ? r.json() : null; }).then(function (v) { if (v) show(v); }).catch(function () {});
  }
  function load() {
    return fetch(API + "/web/bell", { credentials: "include", cache: "no-store" }).then(function (r) { if (r.status === 401 || r.status === 404) { clearInterval(timer); show({ friends: null, notes: null }); return null; } return r.ok ? r.json() : null; }).then(function (v) { if (v) show(v); }).catch(function () {});
  }
  panel.tabIndex = -1; panel.setAttribute("role", "region"); panel.setAttribute("aria-label", "Notifications"); panel.style.outline = "none";
  panel.addEventListener("focusout", function (e) { if (e.relatedTarget && !panel.contains(e.relatedTarget) && !bell.contains(e.relatedTarget)) close(); });   // moving on with the Tab key closes it
  function close() { panel.hidden = true; bell.setAttribute("aria-expanded", "false"); }
  bell.onclick = function () { var open = panel.hidden; panel.hidden = !open; bell.setAttribute("aria-expanded", String(open)); if (open) { panel.focus({ preventScroll: true }); load(); } };
  document.addEventListener("click", function (e) { if (!panel.hidden && !panel.contains(e.target) && !bell.contains(e.target) && document.contains(e.target)) close(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) { close(); bell.focus(); } });
  document.addEventListener("bk-friends", function (e) { count(friends, e.detail, "Friends and messages"); });   // friends.js: read on this page
  var timer = setInterval(function () { if (!document.hidden) load(); }, 60000); load();
})();

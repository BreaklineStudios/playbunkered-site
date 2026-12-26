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
  var b = document.querySelector("header.site .btn.signin"), until = 0;
  try { until = Number(localStorage.getItem("bk_signed_in_until")) || 0; } catch (e) {}
  if (!b || until * 1000 <= Date.now()) return;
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
  box.classList.add("icons"); box.prepend(friends, bell); document.querySelector("header.site").append(panel);

  function count(i, n, name) { i.lastChild.hidden = !n; i.lastChild.textContent = n > 99 ? "99+" : n; i.title = name; i.setAttribute("aria-label", name + (n ? ", " + n + " new" : "")); }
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

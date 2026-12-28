/* Admin panel. The game server decides who may open this and whether an answer still fits what is waiting. Text from players is only ever inserted as text. */
(function () {
  "use strict";
  var API = "https://api.playbunkered.com", PIC = API + "/v1/teams/logo/", box = document.getElementById("ad-body"), msg = document.getElementById("ad-msg"), busy = false;
  if (!box) return;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function add(p) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) p.append(arguments[i]); return p; }
  function say(text, bad) { msg.textContent = text || ""; msg.className = "mtmsg" + (bad ? " bad" : ""); msg.hidden = !text; }
  function button(text, cls, fn) { var b = el("button", "btn small " + (cls || ""), text); b.type = "button"; b.onclick = fn; return b; }
  function pic(id, cls, alt) { var i = el("img", cls); i.alt = alt; i.src = PIC + id + ".png"; return i; }
  // Approving needs the picture on screen: the button wakes up only once every copy of it has loaded.
  function after(b, pics) {
    var left = pics.length; b.disabled = left > 0; pics.forEach(function (p) {
      p.addEventListener("load", function () { if (--left === 0) b.disabled = false; });
      p.addEventListener("error", function () { p.replaceWith(el("span", "mttag", "Picture could not be loaded")); });
    }); return b;
  }
  // Tabs. The address remembers the open one (admin.html#traffic). A tab only appears once the server has answered for it.
  var tabs = [].slice.call(document.querySelectorAll(".ap-tabs button")), bar = document.querySelector(".ap-tabs");
  function tab(name) { return document.getElementById("t-" + name); }
  function open(b, focus) { tabs.forEach(function (t) { var on = t === b; t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1; document.getElementById(t.getAttribute("aria-controls")).hidden = !on; }); if (focus) b.focus(); }
  function fromHash() { var b = tab(location.hash.slice(1)); if (b && !b.hidden) open(b); }
  tabs.forEach(function (b) {
    b.onclick = function () { open(b); say(""); history.replaceState(history.state, "", "#" + b.id.slice(2)); };
    b.onkeydown = function (e) { var go = tabs.filter(function (t) { return !t.hidden; }), i = go.indexOf(b), n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: go.length - 1 }[e.key]; if (n === undefined) return; e.preventDefault(); n = go[(n + go.length) % go.length]; n.click(); n.focus(); };
  });
  window.addEventListener("hashchange", fromHash);
  function badge(name, n) { var b = tab(name), i = b.querySelector("i"); if (i) i.remove(); if (n) b.append(el("i", "", String(n))); }
  function card(title, text) { var c = el("div", "ap-card"); return add(c, el("h2", "", title), text ? el("p", "", text) : null); }
  function line(title, small, cls) { return add(el("div", "ap-row"), add(el("div"), el("b", "", title), small ? el("small", cls || "", small) : null)); }
  function stat(n, text) { return add(el("div", "ap-card"), el("b", "", n), el("span", "", text)); }
  function num(n) { return Number(n || 0).toLocaleString("en-US"); }
  function get(path) { return fetch(API + path, { credentials: "include", cache: "no-store" }); }
  function read(r) { if (r.status === 401) { location.href = "signin.html"; throw 0; } return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }); }
  function load(note) {
    return fetch(API + "/web/admin", { credentials: "include", cache: "no-store" }).then(read).then(function (x) {
      if (!x.ok) { box.hidden = true; bar.hidden = true; [].forEach.call(document.querySelectorAll("[role=tabpanel]"), function (p) { p.hidden = true; }); say(x.j.error || "This page could not be loaded.", true); return; } bar.hidden = false; draw(x.j.approvals); if (first) { first = false; if (x.j.owner) staff(); traffic(30); fromHash(); window.BKAdmin.ready = true; if (window.BKAdmin.start) window.BKAdmin.start(); } if (note) say(note, true); else say(""); });
  }
  function answer(a, choice, done) {
    if (busy) return; busy = true; say("Saving.");
    var send = { team: a.team, kind: a.kind, seen: a.seen }; Object.keys(choice).forEach(function (k) { send[k] = choice[k]; });
    fetch(API + "/web/admin/decide", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(send) }).then(read).then(function (x) {
      busy = false; if (x.ok) { draw(x.j.approvals); say(done); return; }
      if (x.status === 409) return load(x.j.error); say(x.j.error || "That did not work. Please try again.", true);
    }).catch(function (e) { busy = false; if (e !== 0) say("We could not confirm that. Reload the page to check before trying again.", true); });
  }
  function sure(title, text, yes, fn, fields) {   // fields: boxes to fill in first; fn then answers with what is missing, and the window stays open
    var why = el("p", "tmsg"); why.setAttribute("role", "alert");
    var d = el("dialog", "mtdialog"); add(d, el("h3", "", title), el("p", "", text)); (fields || []).forEach(function (f) { add(d, f); }); add(d, why, add(el("div", "mtrow"), button(yes, "danger", function () { if (fields) { var miss = fn(); if (miss) { why.textContent = miss; return; } d.close(); } else { d.close(); fn(); } }), button("Cancel", "", function () { d.close(); })));
    d.onclose = function () { d.remove(); }; document.body.append(d); d.showModal();
  }
  function swatch(hex) { var s = el("div", "tcol"), i = el("i"); if (/^[0-9A-Fa-f]{6}$/.test(hex)) i.style.background = "#" + hex; return add(s, i, el("span", "", "#" + hex)); }
  function section(title, rows, empty, one) { var s = el("div", "card tbox"); add(s, el("div", "eyebrow", title + (rows.length ? " (" + rows.length + ")" : ""))); if (!rows.length) add(s, el("p", "tmute", empty)); rows.forEach(function (a) { add(s, one(a)); }); add(box, s); }
  function draw(all) {
    box.textContent = ""; box.hidden = false; waiting = all.filter(function (a) { return a.kind !== "jersey" || a.state === "applied"; }); badge("approvals", waiting.length); overview();
    var of = function (k) { return all.filter(function (a) { return a.kind === k; }); }, open = of("jersey").filter(function (a) { return a.state !== "building"; }), building = of("jersey").filter(function (a) { return a.state === "building"; });
    section("Team logos", of("logo"), "No logos are waiting.", function (a) {
      var two = [pic(a.logo, "adlogo dark", a.name + " logo on dark"), pic(a.logo, "adlogo light", a.name + " logo on light")];
      return add(el("div", "mtline"), add(el("div", "adpics"), two[0], two[1]), el("b", "grow", a.name),
        after(button("Approve", "primary", function () { answer(a, { on: true }, a.name + "'s logo is approved."); }), two),
        button("Decline", "danger", function () { sure("Decline this logo?", a.name + " keeps its current logo and can upload another. The declined file is deleted.", "Decline logo", function () { answer(a, { on: false }, a.name + "'s logo was declined."); }); }));
    });
    section("Team colours", of("colours"), "No colours are waiting.", function (a) {
      return add(el("div", "mtline"), add(el("div", "tcols"), swatch(a.primary), swatch(a.secondary)), el("b", "grow", a.name),
        button("Approve", "primary", function () { answer(a, { on: true }, a.name + "'s colours are approved."); }), button("Decline", "danger", function () { answer(a, { on: false }, a.name + "'s colours were declined."); }));
    });
    function jersey(a) {
      var shot = a.image ? pic(a.image, "admock", a.name + " jersey mock-up") : null, w = el("div", "adjersey"), info = el("div", "grow"), acts = el("div", "mtrow"), waits = a.state === "needs_mockup";
      add(info, add(el("h3", "", a.name), waits ? el("span", "mttag", "Waiting for a new mock-up") : null), a.time ? el("p", "tmute", "Sent " + new Date(a.time * 1000).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })) : null, el("p", "", "Colours: " + (a.colours || "not given")), a.notes ? el("p", "adnotes", a.notes) : null);
      if (a.link) { var l = el("a", "", a.link); l.href = a.link; l.target = "_blank"; l.rel = "noopener noreferrer nofollow"; var host = ""; try { host = new URL(a.link).hostname; } catch (e) {} add(info, add(el("p", "adlink", "Player's link, goes to "), el("b", "", host || "an unknown site"), document.createTextNode(": "), l)); }
      if (a.state !== "building") add(acts, after(button(waits ? "Accept anyway" : "Accept", "primary", function () { answer(a, { on: true }, a.name + "'s jersey is accepted. It now shows as being built."); }), shot ? [shot] : []));
      if (!waits) add(acts, button("Ask for a new mock-up", "", function () { answer(a, { ask: "mockup" }, a.name + " was asked for a new mock-up."); }));
      if (a.state !== "building") add(acts, button("Decline", "danger", function () { sure("Decline this jersey request?", a.name + " can apply again. The mock-up is deleted.", "Decline request", function () { answer(a, { on: false }, a.name + "'s jersey request was declined."); }); }));
      if (a.image) { var big = el("a"); big.href = PIC + a.image + ".png"; big.target = "_blank"; big.rel = "noopener"; add(w, add(big, shot)); }
      return add(w, add(info, acts));
    }
    section("Jersey requests", open, "No jersey requests are waiting.", jersey);
    if (building.length) section("Jerseys being built", building, "", jersey);
  }
  // Overview: what is waiting, the servers, and today's numbers. Everything here is read from answers the other tabs use.
  var waiting = [], first = true, day = null, servers = null, over = document.getElementById("ad-over");
  function overview() {
    var had = document.activeElement && over.contains(document.activeElement); if (had) return; over.textContent = "";
    var players = servers && servers.reduce(function (n, s) { return n + (Number(s.players) || 0); }, 0);
    add(over, add(el("div", "ap-stats"), stat(day ? num(day.visits) : "-", "visits today"), stat(day ? num(day.got) : "-", "download clicks today"), stat(servers ? num(players) : "-", "players online now"), stat(num(waiting.length), waiting.length === 1 ? "thing waiting for you" : "things waiting for you")));
    var need = card("Needs you", waiting.length ? "" : "Nothing is waiting."), what = { logo: "Team logo", colours: "Team colours", jersey: "Jersey request" };
    waiting.forEach(function (a) { add(need, add(line(what[a.kind], a.name), button("Open", "", function () { tab("approvals").click(); tab("approvals").focus(); }))); });
    var list = card("Servers", servers === false ? "The game server did not answer. Try again in a minute." : servers ? "Updated every minute." : "Loading.");
    (servers || []).forEach(function (s) { var n = Number(s.players) || 0; add(list, line(String(s.name), s.ready ? "Online, " + (n ? n + (n === 1 ? " player" : " players") : "empty") + (s.locked ? ", locked" : "") + ". " + (s.build || "") : "Starting or not answering", s.ready ? "ap-ok" : "ap-warn")); });
    if (servers && !servers.length) add(list, el("p", "ap-warn", "No servers are listed."));
    add(over, add(el("div", "ap-two"), need, list));
  }
  function game() { return fetch(API + "/v1/servers", { cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { servers = j.servers || []; }).catch(function () { servers = false; }).then(overview); }
  // Match chats: only opened when there is a problem, and every opening is written to the league log.
  var chats = document.getElementById("ad-chats");
  function when(t) { return new Date(t * 1000).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }); }
  function told(m) { var t = when(m.when); return { asked: m.team + " asked to move to " + t, agreed: m.team + " accepted " + t, declined: m.team + " declined " + t, moved: "Staff moved the match to " + t, refused: "Staff turned down " + t }[m.event] || ""; }
  if (chats) fetch(API + "/web/admin/chats", { credentials: "include", cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    if (!j) { add(chats, card("Match chats", "The match chats could not be loaded. Please try again in a moment.")); return; } var s = el("div", "card tbox"); add(s, el("div", "eyebrow", "Match chats"), el("p", "tmute", j.chats.length ? "Open one only if there's a problem. Each time you open a chat, it's written to the league log." : "No match chats yet."));
    j.chats.forEach(function (c) {
      var line = el("div", "mtline"), b = button("Read chat", "", function () {
        b.disabled = true; fetch(API + "/web/admin/chat", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ match: c.match }) }).then(read).then(function (x) {
          b.disabled = false; if (!x.ok) { say(x.j.error, true); return; }
          var d = el("dialog", "mtdialog adchat"), list = el("div", "mmlist"); x.j.messages.forEach(function (m) {
            add(list, m.event ? el("div", "mmevent", told(m)) : add(el("div", "mmsay"), add(el("div", "mmwho"), el("b", "", m.name), el("span", "tmute", m.team + ", " + when(m.time))), el("p", "", m.text))); });
          add(d, el("h3", "", x.j.home + " vs " + x.j.away), list, add(el("div", "mtrow"), button("Close", "", function () { d.close(); }))); d.onclose = function () { d.remove(); }; document.body.append(d); d.showModal();
        }).catch(function (e) { b.disabled = false; if (e !== 0) say("That chat could not be loaded. Please try again.", true); });
      });
      add(s, add(line, add(el("div", "grow"), el("b", "", c.home + " vs " + c.away), el("div", "tmute", c.messages + (c.messages === 1 ? " message" : " messages") + ", last " + when(c.last))), b));
    }); add(chats, s);
  }).catch(function () {});
  // Traffic: daily totals only. The server keeps nothing about who visited.
  var visits = document.getElementById("ad-visits"), wanted = 0, FROM = { direct: "Typed in or unknown", discord: "Discord", search: "Search engines", steam: "Steam", video: "YouTube and Twitch, mixed", social: "Social media, mixed", reddit: "Reddit", tiktok: "TikTok", youtube: "YouTube", twitch: "Twitch", instagram: "Instagram", facebook: "Facebook", x: "X", email: "Email", gofundme: "GoFundMe", other: "Other websites" };
  function date(d) { return new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }); }
  function table(heads, rows) {
    var t = el("table", "ap-t"), h = el("tr"), b = el("tbody"); heads.forEach(function (x) { var c = el("th", "", x); c.scope = "col"; add(h, c); });
    rows.forEach(function (r) { var tr = el("tr"); r.forEach(function (x) { add(tr, el("td", "", x)); }); add(b, tr); }); return add(t, add(el("thead"), h), b);
  }
  function plot(title, days, key, word) {
    var c = card(title), p = el("div", "ap-plot"), most = Math.max.apply(null, days.map(function (d) { return d[key]; }).concat(1)), under = el("div", "ap-read"), a = el("span", "", date(days[0].day)), mid = el("span"), z = el("span", "", days.length > 1 ? date(days[days.length - 1].day) : "");
    p.setAttribute("aria-hidden", "true"); days.forEach(function (d) {   // the table under Traffic says the same for screen readers
      var bar = el("div"), u = el("u"), t = date(d.day) + ": " + num(d[key]) + " " + word; u.style.height = d[key] ? Math.max(2, Math.round(140 * d[key] / most)) + "px" : "0"; if (days.length <= 7) add(bar, el("span", "", num(d[key]))); add(bar, u); bar.title = t;
      bar.onmouseenter = function () { mid.textContent = t; }; bar.onmouseleave = function () { mid.textContent = ""; }; add(p, bar);
    }); return add(c, p, add(under, a, mid, z));
  }
  function traffic(range) {
    var ask = ++wanted; return get("/web/admin/visits?days=" + range).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
      if (ask !== wanted) return; day = j.days[j.days.length - 1] || null; overview(); visits.textContent = "";
      var days = j.days.filter(function (d) { return j.since && d.day >= j.since; }), sum = function (k) { return days.reduce(function (n, d) { return n + d[k]; }, 0); }, v = sum("visits"), got = sum("got");
      if (j.range) { var pick = el("div", "ap-range"); pick.setAttribute("role", "group"); pick.setAttribute("aria-label", "Dates"); [[1, "Today"], [7, "Last 7 days"], [30, "Last 30 days"], [90, "Last 90 days"]].forEach(function (x) { var b = button(x[1], "", function () { traffic(x[0]).then(function () { var n = visits.querySelector("[aria-pressed=true]"); if (n) n.focus(); }); }); b.setAttribute("aria-pressed", String(x[0] === j.range)); add(pick, b); }); add(visits, pick); }
      add(visits, add(el("div", "ap-stats"), stat(num(v), "visits"), stat(num(sum("views")), "pages opened"), stat(num(got), "download clicks"), stat(v ? (100 * got / v).toFixed(got && 100 * got / v < 10 ? 1 : 0) + "%" : "-", "download clicks per visit")));
      if (days.length > 1) add(visits, add(el("div", "ap-two"), plot("Visits per day", days, "visits", "visits"), plot("Download clicks per day", days, "got", "download clicks")));
      var clicks = {}; j.got.forEach(function (p) { clicks[p.name] = p.n; });   // a place can have download clicks without a visit in the same days
      var places = j.from.map(function (p) { var n = clicks[p.name] || 0; delete clicks[p.name]; return { name: p.name, n: p.n, got: n }; }).concat(Object.keys(clicks).map(function (k) { return { name: k, n: 0, got: clicks[k] }; }));
      var from = card("Where visits came from", places.length ? "" : "No visits yet."), pages = card("Most opened pages", j.pages.length ? "" : "No pages opened yet."); if (places.length) add(from, table(["From", "Visits", "Downloads"], places.map(function (p) { return [FROM[p.name] || p.name, num(p.n), num(p.got)]; })));
      if (j.pages.length) { var b = el("div", "ap-bars"); j.pages.slice(0, 10).forEach(function (p) { var u = el("u"); u.style.width = 100 * p.n / j.pages[0].n + "%"; add(b, el("span", "", p.name), u, el("b", "", num(p.n))); }); add(pages, b); }
      add(visits, add(el("div", "ap-two"), from, pages));
      var each = card("Day by day", "A visit is someone arriving from outside the site, so one person can count more than once. Browsers that ask not to be tracked aren't counted. Counting began December 25, 2026, and that day was mostly our own tests."), d = el("details"); add(d, el("summary", "", "Show the numbers"), table(["Day", "Visits", "Pages opened", "Download clicks"], days.slice().reverse().map(function (x) { return [date(x.day), num(x.visits), num(x.views), num(x.got)]; }))); if (days.length) add(each, d); add(visits, each, tools());
    }).catch(function () { if (ask === wanted) { visits.textContent = ""; add(visits, card("Traffic", "The visitor numbers could not be loaded. Please try again in a moment.")); } });
  }
  function tools() {
    var c = card("Make a tracked link", "Pick where you're posting, then copy the link. Visits from it show up under that name."), row = el("div", "ap-in"), pick = el("select"), url = el("input"), copy = button("Copy", "primary", function () {
      navigator.clipboard.writeText("https://" + url.value).then(function () { copy.textContent = "Copied"; if (window.BKSay) BKSay("Link copied"); setTimeout(function () { copy.textContent = "Copy"; }, 1800); }).catch(function () { url.focus(); url.select(); }); });
    ["reddit", "facebook", "discord", "tiktok", "youtube", "twitch", "instagram", "x", "steam", "gofundme", "email"].forEach(function (k) { var o = el("option", "", FROM[k]); o.value = k; add(pick, o); });
    pick.setAttribute("aria-label", "Where you're posting"); url.setAttribute("aria-label", "Tracked link"); url.readOnly = true; pick.onchange = function () { url.value = "playbunkered.com/?from=" + pick.value; }; pick.onchange(); add(c, add(row, pick, url, copy));
    // Our own visits stay out: opening this page as staff stops counting this browser, until someone turns it back on here.
    var l = line("Your own visits", " "), note = l.querySelector("small"), flip = button("", "", function () { try { localStorage.setItem("bk_nocount", localStorage.getItem("bk_nocount") === "1" ? "0" : "1"); } catch (e) {} own(); });
    function own() { var off = false; try { if (localStorage.getItem("bk_nocount") === null) localStorage.setItem("bk_nocount", "1"); off = localStorage.getItem("bk_nocount") === "1"; } catch (e) {}
      note.textContent = off ? "Your visits in this browser are not counted. For another browser or phone, open playbunkered.com/?from=me on it once." : "Your visits in this browser are counted."; flip.textContent = off ? "Count this browser" : "Don't count this browser"; }
    own(); return add(c, add(l, flip));
  }
  // Staff: the owner only. The game server checks that again on every request.
  var ROLE = { admin: "Admin", ref: "Referee", caster: "Caster" }, team = document.getElementById("ad-staff");
  var CAN = { admin: "can open this panel, approve logos, colours and jerseys, and run league matches", ref: "can run league matches", caster: "can watch and cast league matches" };
  function roles(label, now) { var p = el("select"); p.setAttribute("aria-label", label); Object.keys(ROLE).forEach(function (k) { var o = el("option", "", ROLE[k]); o.value = k; add(p, o); }); p.value = now; return p; }
  function put(data, done) {
    if (busy) return; busy = true; say("Saving.");
    fetch(API + "/web/admin/staff", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }).then(read).then(function (x) {
      busy = false; if (x.ok) { people(x.j); say(done); return; } if (x.status === 409) return staff().then(function () { say(x.j.error, true); }); say(x.j.error || "That did not work. Please try again.", true);
    }).catch(function (e) { busy = false; if (e !== 0) say("We could not confirm that. Reload the page to check before trying again.", true); });
  }
  function people(j) {
    team.textContent = ""; tab("staff").hidden = false;
    if (j.can_change) {
      var c = card("Add staff", "Type the name they use in the game and pick a role. They get it right away."), f = el("form", "ap-in"), name = el("input"), role = roles("Role", "ref"), go = el("button", "btn small primary", "Add"); name.placeholder = "Player name"; name.maxLength = 64; name.required = true; name.autocomplete = "off"; name.setAttribute("aria-label", "Player name");
      f.onsubmit = function (e) { e.preventDefault(); var n = name.value.trim(), k = role.value; if (!n) return; sure("Make " + n + " " + (k === "admin" ? "an admin" : "a " + ROLE[k].toLowerCase()) + "?", "They " + CAN[k] + ".", "Add " + ROLE[k].toLowerCase(), function () { put({ player: n, role: k }, n + " is now " + (k === "admin" ? "an admin." : "a " + ROLE[k].toLowerCase() + ".")); }); };
      add(team, add(c, add(f, name, role, go)));
    }
    add(team, (function () { var c = card("What each role can do"), y = function (x) { return x ? "Yes" : "No"; }; return add(c, table(["Can do", "Admin", "Referee", "Caster"], [["Open this admin panel", 1, 0, 0], ["Approve logos, colours and jerseys", 1, 0, 0], ["Run league matches", 1, 1, 0], ["Watch and cast league matches", 1, 1, 1], ["Suspend players or change staff", 0, 0, 0]].map(function (r) { return [r[0], y(r[1]), y(r[2]), y(r[3])]; }))); })());
    var list = card("League staff", j.staff.length ? j.can_change ? "Change someone's role or remove them. Every change goes in the log." : "Staff can be changed in the game's control room for now." : "Nobody has a staff role yet."), log = card("Activity log", j.log.length ? "The latest staff actions, newest first." : "Nothing in the log yet.");
    j.staff.forEach(function (p) {
      var l = line(p.name, ROLE[p.role]); if (j.can_change) {
        var pick = roles("Role for " + p.name, p.role); pick.onchange = function () { var to = pick.value; pick.value = p.role; sure("Change " + p.name + " to " + ROLE[to].toLowerCase() + "?", "They " + CAN[to] + ".", "Change role", function () { put({ who: p.who, now: p.role, role: to }, p.name + " is now " + (to === "admin" ? "an admin." : "a " + ROLE[to].toLowerCase() + ".")); }); };
        add(l, pick, button("Remove", "danger", function () { sure("Remove " + p.name + " from staff?", "They lose the " + ROLE[p.role].toLowerCase() + " role right away. You can add them again later.", "Remove", function () { put({ who: p.who, now: p.role, role: null }, p.name + " is no longer staff."); }); }));
      } add(list, l);
    });
    j.log.forEach(function (e) { var m = e.action === "staff" && /^kind (admins|refs|casters), player (.*), on (True|False)$/.exec(e.detail), yes = / ?,? ?on True$/.test(e.detail), no = / ?,? ?on False$/.test(e.detail), k = m && { admins: "an admin", refs: "a referee", casters: "a caster" }[m[1]];
      var q = /^player ([^,]*)/.exec(e.detail), days = Number((/days (\d+)/.exec(e.detail) || [])[1] || 0), on = /on True/.test(e.detail), len = days === 1 ? "1 day" : days + " days", to = / to ([^,]*)/.exec(e.detail);
      if (q && e.action === "suspend") add(log, line(e.by + (on ? " suspended " + q[1] + (days ? " for " + len : " until lifted") : " lifted the suspension of " + q[1]), when(e.time)));
      else if (q && e.action === "mute") add(log, line(e.by + (on ? " paused the messages of " + q[1] + " for " + len : " let " + q[1] + " send messages again"), when(e.time)));
      else if (q && to && e.action === "rename") add(log, line(e.by + (to[1] === "has to pick a new name" ? " took the name off " + q[1] : " renamed " + q[1] + " to " + to[1]), when(e.time)));
      else if (m) add(log, line(e.by + (m[3] === "True" ? " made " + m[2] + " " + k : " removed " + m[2] + " as " + k), when(e.time)));
      else add(log, line(e.by + ": " + e.action.replace(/_/g, " ") + (yes ? ", yes" : no ? ", no" : ""), (e.detail.replace(/ ?,? ?on (True|False)$/, "") ? e.detail.replace(/ ?,? ?on (True|False)$/, "").replace(/\b\d{10}\b/g, function (x) { return when(+x); }) + ". " : "") + when(e.time))); });
    add(team, add(el("div", "ap-two"), list, log)); fromHash();
  }
  function staff() { return get("/web/admin/staff").then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j) people(j); }).catch(function () {}); }
  // Season sign-ups, from the same public answer as the League page.
  fetch(API + "/web/schedule", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    if (!j || !j.signups || !j.signups.teams) return; var n = j.signups.teams.length, c = card("Season sign-ups", (j.season_name ? j.season_name + ": " : "") + n + (n === 1 ? " team" : " teams") + (j.signups.closed ? " signed up. Sign-ups are closed." : j.signups.needed ? " signed up, " + j.signups.needed + " more needed." : " signed up."));
    j.signups.teams.forEach(function (t) { add(c, line(t.name, "Signed up", "ap-ok")); }); document.getElementById("ad-season").append(c);
  }).catch(function () {});
  window.BKAdmin = { el: el, add: add, card: card, line: line, button: button, sure: sure, say: say, when: when, read: read, tab: tab, badge: badge, again: fromHash };   // for admin_tools.js
  game(); setInterval(function () { if (!document.hidden) game(); }, 60000);
  load().catch(function (e) { if (e !== 0) say("This page could not be loaded. Please try again in a moment.", true); });
})();

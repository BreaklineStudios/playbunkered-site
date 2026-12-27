/* One league match. Everything shown comes from the public schedule; times are in the visitor's own time zone. Names are text only: they come from players. */
(function () {
  "use strict";
  var API = "https://api.playbunkered.com", LOGO = "https://servers.breaklinegaming.com/v1/teams/logo/", SITE = "https://playbunkered.com/", FIELDS = window.BKFields || {}, skew = 0, shown = "", current = null;
  var STAGE = { semi1: "Semi-final 1", semi2: "Semi-final 2", final: "The final", tiebreak: "Tiebreak" };
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function at(t, o) { return new Date(t * 1000).toLocaleString("en-US", o); }
  function slug(n) { return String(n || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); }
  function hex(v) { return /^[0-9a-fA-F]{6}$/.test(v || "") ? "#" + v : ""; }
  var key = window.BKMatchKey, known = (document.querySelector('meta[name="match-pages"]') || {}).content || "";
  // Each match can have its own page, match-<key>.html, so its link shows its own picture. The general address moves over to it.
  var own = /\/match-([a-z0-9-]+?)(\.html)?$/.exec(location.pathname), want = own ? own[1] : slug(new URLSearchParams(location.search).get("m")), has = known.split(" ").indexOf(want) >= 0;
  if (!own && want && has) try { history.replaceState(null, "", "match-" + want + ".html"); } catch (e) {}
  var link = SITE + (own || has ? "match-" + want + ".html" : "match.html?m=" + want);
  function fail(title, text) { $("mt-title").textContent = title; $("mt-sub").textContent = text; $("mt-body").hidden = true; $("mt-miss").hidden = false; }
  // The hourly job keeps a small copy of each team logo here; until it has one, the full logo comes from the game server.
  function logoTo(i, id) { var to = /^[0-9a-f]{16}$/.test(id || "") ? ["img/teams/" + id + ".webp", LOGO + id + ".png", "img/icon_small.png"] : ["img/icon_small.png"]; i.onerror = function () { if (to.length) i.src = to.shift(); }; i.src = to.shift(); }
  function side(t, lost) {
    var a = el("a", "mt-t" + (lost ? " lost" : "")), i = el("img"); a.href = "team.html?t=" + encodeURIComponent(slug(t.name)); i.alt = ""; i.width = i.height = 170;
    logoTo(i, t.logo); a.append(i, el("b", "", t.name)); return a;
  }
  function stage(m) { return m.stage === "regular" ? "Week " + (m.week + 1) : (STAGE[m.stage] || "Playoffs") + (m.stage === "tiebreak" ? "" : ", game " + m.game); }
  function wait(s) {
    if (s <= 0) return "Playing now, or the result is not in yet"; var d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60, n = function (x, w) { return x + " " + w + (x === 1 ? "" : "s"); };
    return "Starts in " + (d ? n(d, "day") + (h ? ", " + n(h, "hour") : "") : h ? n(h, "hour") + (m ? ", " + n(m, "minute") : "") : n(Math.max(1, m), "minute"));
  }
  function score(r) { return !r.winner ? "Forfeit" : r.score[0] + " - " + r.score[1]; }
  // ---- calendar: a small file made here in the browser, one hour long
  function stamp(t) { return new Date(t * 1000).toISOString().replace(/[-:]|\.\d+/g, ""); }
  function clean(s) { return String(s).replace(/[\r\n]+/g, " ").replace(/([\\;,])/g, "\\$1"); }
  function fold(l) { var out = "", n = 0; Array.from(l).forEach(function (c) { var b = new TextEncoder().encode(c).length; if (n + b > 73) { out += "\r\n "; n = 1; } out += c; n += b; }); return out; }
  function words(m, d) { return { title: "BUNKERED: " + m.home.name + " vs " + m.away.name, text: stage(m) + ", " + d.season_name + ". Be in the game early for check-in. " + link }; }
  /* An hour, or less when the games of a series follow each other faster (the final: 20 minutes). */
  function lasts(m, d) { return d.matches.reduce(function (n, x) { return m.game && x !== m && x.stage === m.stage && x.game && x.time !== m.time ? Math.min(n, Math.abs(x.time - m.time) / Math.abs(x.game - m.game)) : n; }, 3600); }
  function file(m, d) {
    var w = words(m, d); return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Breakline Studios//BUNKERED//EN", "BEGIN:VEVENT", "UID:" + want + "@playbunkered.com", "DTSTAMP:" + stamp(Date.now() / 1000), "SEQUENCE:" + Math.floor(m.time / 60 - 28000000), "DTSTART:" + stamp(m.time), "DTEND:" + stamp(m.time + lasts(m, d)),
      "SUMMARY:" + clean(w.title), "DESCRIPTION:" + clean(w.text), "URL:" + link, "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + clean(w.title), "TRIGGER:-PT30M", "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].map(fold).join("\r\n");
  }
  function save(m, d) { var u = URL.createObjectURL(new Blob([file(m, d)], { type: "text/calendar;charset=utf-8" })), a = el("a"); a.href = u; a.download = "bunkered-" + want + ".ics"; document.body.append(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 10000); }
  function google(m, d) { var w = words(m, d); return "https://calendar.google.com/calendar/render?" + new URLSearchParams({ action: "TEMPLATE", text: w.title, dates: stamp(m.time) + "/" + stamp(m.time + 3600), details: w.text }); }
  function copy(b) { function say(t) { b.textContent = t; if (window.BKSay) BKSay(t); setTimeout(function () { b.textContent = "Copy match link"; }, 1800); } if (!navigator.clipboard) { say("Copy it from the address bar"); return; } navigator.clipboard.writeText(link).then(function () { say("Link copied"); }, function () { say("Copy it from the address bar"); }); }
  function button(text, cls, act) { var b = el("button", "btn" + cls, text); b.type = "button"; b.onclick = function () { act(b); }; return b; }
  function go(text, href) { var a = el("a", "btn", text); a.href = href; return a; }
  function row(a, name, b) { var r = el("div", "mt-row"); r.append(el("b", "", a), el("span", "", name), el("b", "", b)); return r; }
  function line(name, value, href) { var r = el(href ? "a" : "div", "mt-o"); if (href) r.href = href; r.append(el("b", "", name), el("span", "", value)); return r; }
  function card(title, rows) { var d = el("div"), c = el("div", "card tbox"); rows.forEach(function (r) { c.append(r); }); d.append(el("h2", "", title), c); return d; }
  function tick() { var s = $("mt-wait"); if (s && current && !current.result) s.textContent = wait(current.time - Date.now() / 1000 - skew); }
  function draw(d) {
    skew = d.now - Date.now() / 1000; var all = d.matches.filter(function (m) { return key(m); }), m = all.filter(function (x) { return key(x) === want; })[0];
    if (!m) { current = null; shown = ""; fail("Match not found", "It may have been changed, or it belongs to a season that is over."); return; }
    current = m; var now = JSON.stringify([m, d.table, d.weeks, all.map(function (x) { return [x.time, x.result]; })]); if (now === shown) { tick(); return; } shown = now;   // redraw only when something changed, so a reader is not interrupted
    var r = m.result, h = m.home, a = m.away, pl = (d.playoffs || {}).series || [], ser = pl.filter(function (s) { return s.id === m.stage; })[0]; var over = !r && ser && ser.winner, sr = window.BKSeries ? BKSeries(d, m) : null; document.title = h.name + " vs " + a.name + " - BUNKERED"; $("mt-miss").hidden = true; $("mt-body").hidden = false;
    $("mt-hero").style.setProperty("--a", hex((h.colours || {}).primary) || "#e3161b"); $("mt-hero").style.setProperty("--b", hex((a.colours || {}).primary) || "#235f8a");
    $("mt-stage").textContent = stage(m) + ", " + d.season_name; $("mt-title").textContent = h.name + " vs " + a.name; $("mt-title").className = "mt-sr"; $("mt-sub").textContent = "";
    var vs = $("mt-vs"), mid = el("div", "mt-mid"); vs.textContent = "";
    if (r) mid.append(el("b", r.winner ? "" : "word", score(r)), el("span", "", !r.winner ? "Both teams" : r.forfeit ? "Forfeit" : "Final")); else if (over) mid.append(el("b", "word", "Not needed"), el("span", "", "The series was already won")); else { var w = el("span", "", wait(m.time - d.now)); w.id = "mt-wait"; mid.append(el("b", "", at(m.time, { hour: "numeric", minute: "2-digit" })), el("span", "", at(m.time, { weekday: "long", month: "long", day: "numeric" })), w); }
    vs.append(side(h, r && r.winner !== "home"), mid, side(a, r && r.winner !== "away")); $("mt-win").textContent = r && r.winner ? "Winner: " + m[r.winner].name : "";
    var acts = $("mt-acts"), ahead = !r && !over && m.time > d.now; acts.textContent = "";
    if (ahead) acts.append(button("Add to calendar", " primary", function () { save(m, d); }), go("Google Calendar", google(m, d))); acts.append(button("Copy match link", ahead ? "" : " primary", copy), go("Full schedule", "schedule.html"));
    $("mt-note").textContent = ahead ? (sr && sr.maybe ? "This game is only played if the series gets that far. " : "") + "Times are in your own time zone. If the match is moved, add it to your calendar again." : "";
    var spot = function (t) { var i = d.table.map(function (x) { return x.name; }).indexOf(t.name), x = d.table[i]; return x ? { rec: x.wins + " - " + x.losses, diff: (x.diff > 0 ? "+" : "") + x.diff, place: x.out ? "Out" : x.wins + x.losses ? "#" + (i + 1) : "-" } : { rec: "-", diff: "-", place: "-" }; }, A = spot(h), B = spot(a);
    var cmp = [row(A.rec, "Season record", B.rec), row(A.diff, "Points +/-", B.diff), row(A.place, "Place in the standings", B.place)]; if (ser) cmp.unshift(row(String(ser.wins_home), "Wins in this series", String(ser.wins_away)));
    var info = [line("Field", m.map ? FIELDS[m.map] || m.map : r || over ? "-" : "Announced " + at(m.announce_at, { weekday: "short", month: "short", day: "numeric" }))]; if (r) info.push(line("Played", at(m.time, { weekday: "short", month: "short", day: "numeric" })));
    info.push(line("Stage", m.stage === "regular" ? "Week " + (m.week + 1) + " of " + d.weeks : stage(m)), line("Format", d.size + "v" + d.size + (sr ? sr.to === 1 ? ", one game" : ", first to " + sr.to : "")), line("Season", d.season_name));
    var also = all.filter(function (x) { var s = window.BKSeries && BKSeries(d, x); return x !== m && x.week === m.week && !(s && s.over); }).sort(function (x, y) { return x.time - y.time; }).map(function (x) { return line(x.home.name + " vs " + x.away.name + (x.stage === "regular" ? "" : ", " + stage(x).toLowerCase()), x.result ? score(x.result) : at(x.time, { weekday: "short", hour: "numeric", minute: "2-digit" }), "match.html?m=" + key(x)); });
    var g = $("mt-cards"); g.textContent = ""; g.append(card("How they compare", cmp), card("Match details", info)); if (also.length) g.append(card("Also this week", also));
  }
  function load() { fetch(API + "/web/schedule", { cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).catch(function () { if (!current) { shown = ""; fail("Match could not be loaded", "Please try again in a moment."); } }).then(function (d) { if (d) draw(d); }); }
  if (!want) { fail("League matches", "Pick a match from the schedule."); return; }
  load(); setInterval(tick, 15000); setInterval(function () { if (!document.hidden) load(); }, 60000);
})();

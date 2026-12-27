/* Public league schedule. Everything shown comes from the league server; times are in the visitor's own time zone. */
(function () {
  "use strict";
  var API = "https://api.playbunkered.com", LOGO = "https://servers.breaklinegaming.com/v1/teams/logo/";
  var FIELDS = window.BKFields || {};
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }   // text only: names come from players
  function at(t, o) { return new Date(t * 1000).toLocaleString("en-US", o); }
  function day(t) { return at(t, { weekday: "long", month: "long", day: "numeric" }); }
  function short(t) { return at(t, { month: "short", day: "numeric" }); }
  function clock(t) { return at(t, { hour: "numeric", minute: "2-digit" }); }
  function zone() { var p = new Intl.DateTimeFormat("en-US", { timeZoneName: "long" }).formatToParts(new Date()).filter(function (x) { return x.type === "timeZoneName"; })[0]; return p ? p.value : "your local time"; }
  function slug(n) { return n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); }
  // The hourly job keeps a small copy of each team logo here; until it has one, the full logo comes from the game server.
  function logoTo(i, id) { var to = /^[0-9a-f]{16}$/.test(id || "") ? ["img/teams/" + id + ".webp", LOGO + id + ".png", "img/icon_small.png"] : ["img/icon_small.png"]; i.onerror = function () { if (to.length) i.src = to.shift(); }; i.src = to.shift(); }
  function badge(t) { var i = el("img", "tlogo"); i.alt = ""; i.width = i.height = 30; logoTo(i, t.logo); return i; }
  function team(t, cls) {
    if (t.name === "TBD") return el("span", "scteam tbd " + (cls || ""), "To be decided");
    var a = el("a", "scteam " + (cls || "")); a.href = "team.html?t=" + encodeURIComponent(slug(t.name)); a.append(badge(t), el("span", "", t.name)); return a;
  }
  function stats(list) { list.forEach(function (x) { var d = el("div"); d.append(el("span", "", x[0]), el("b", "sm", x[1])); $("sc-stats").append(d); }); }
  function title(small, big) { var d = el("div", "sctitle"); d.append(el("div", "eyebrow", small), el("h2", "", big)); return d; }

  function match(m, sr) {
    var c = el("div", "scmatch"), r = m.result, mid = el("div", "scmid"), foot = el("div", "scfoot"), won = r ? r.winner : "";
    if (r && !won) mid.append(el("b", "", "Forfeit"), el("small", "", "Both teams")); else if (r) mid.append(el("b", "", r.score[0] + " - " + r.score[1]), el("small", "", r.forfeit ? "Forfeit" : "Final")); else mid.append(el("b", "", clock(m.time)), el("small", "", short(m.time)));
    if (sr && sr.maybe) mid.append(el("small", "", "If needed")); foot.textContent = m.map ? (FIELDS[m.map] || m.map) : r ? "" : "Field announced " + short(m.announce_at);
    var k = window.BKMatchKey ? window.BKMatchKey(m) : ""; if (k) { var a = el("a", "", "Match page"); a.href = "match.html?m=" + k; if (foot.textContent) foot.append(" \u00b7 "); foot.append(a); }
    c.append(team(m.home, r && won !== "home" ? "lost" : ""), mid, team(m.away, "right" + (r && won !== "away" ? " lost" : "")), foot); return c;
  }
  function days(box, list, d) {
    var last = "";
    list.forEach(function (m) { var n = day(m.time); if (n !== last) { box.append(el("h3", "scday", n)); last = n; } box.append(match(m, d && window.BKSeries ? BKSeries(d, m) : null)); });
  }
  // ---- the live countdown: to the first thing still ahead, by the league server's clock, so a wrong PC clock does not matter
  var ticker = 0, again = 0, shown = -1;
  function left(s) { var p = function (n) { return (n < 10 ? "0" : "") + n; }, dd = Math.floor(s / 86400), hh = Math.floor(s / 3600) % 24, mm = Math.floor(s / 60) % 60; return (dd ? dd + "d " : "") + (dd || hh ? (dd ? p(hh) : hh) + "h " : "") + p(mm) + "m " + p(s % 60) + "s"; }
  function countdown(d, state) {
    var skew = d.now - Date.now() / 1000, items = d.countdown || [], b = el("div", "sccount"), head = el("span"), num = el("b", "sm"), small = el("small"), last = null;
    num.setAttribute("role", "timer"); b.append(head, num, small);
    function tick() {
      var now = Date.now() / 1000 + skew, it = items.filter(function (x) { return x.at > now; })[0];
      if (it !== last) {
        if (last && last.what === "signups_close") state = "Sign-ups closed";   // at once, not only after the reload
        if (last) { clearTimeout(again); again = setTimeout(load, 16000 + Math.random() * 9000); }   // something was just released; spread out, and past the server's 15-second memory
        last = it; var name = it ? it.label : "";
        head.textContent = !it ? "Status" : it.what === "signups_close" ? "Sign-ups close in" : it.what === "schedule" ? name + " schedule out in" : it.what === "maps" ? name + " map out in" : name + (name === "Semi-finals" ? " start in" : " starts in");
        small.textContent = !it ? "" : (state ? state + ". " : "") + at(it.at, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) + (it.what === "maps" ? ". Reschedules close at the same time." : "");
        if (!it) { num.textContent = state || "Season under way"; clearInterval(ticker); return; }
      }
      num.textContent = left(Math.max(0, Math.ceil(it.at - now)));
    }
    clearInterval(ticker); ticker = setInterval(tick, 1000); tick(); return b;
  }
  function weeks(d) {
    var reg = d.matches.filter(function (m) { return m.stage === "regular"; }), tabs = el("div", "sctabs"), box = el("div"), n, wrap = el("div"), open = 0;
    for (n = 0; n < d.weeks; n++) { open = n; if (reg.some(function (m) { return m.week === n && !m.result; }) || !reg.some(function (m) { return m.week === n; })) break; }   // the first week with a match still to play, or not out yet
    function show(w) {
      shown = w;
      Array.prototype.forEach.call(tabs.children, function (b, i) { b.setAttribute("aria-pressed", String(i === w)); }); box.textContent = "";
      days(box, reg.filter(function (m) { return m.week === w; }));
      var none = !reg.some(function (m) { return m.week === w; }), off = d.byes.filter(function (b) { return b.week === w; }).map(function (b) { return b.team; }); if (none) box.append(el("p", "tmute", d.next_release ? "Week " + (w + 1) + " isn't out yet. Each week comes out Monday at 9 AM Eastern. The next one is " + day(d.next_release) + " at " + clock(d.next_release) + " your time." : "No matches this week.")); if (off.length) box.append(el("p", "tmute", "Week off: " + off.join(", ")));
    }
    for (n = 0; n < d.weeks; n++) (function (w) { var b = el("button", "", "Week " + (w + 1)); b.type = "button"; b.onclick = function () { show(w); }; tabs.append(b); })(n);
    wrap.append(title("Regular season", "Matches"), tabs, box); show(shown >= 0 && shown < d.weeks ? shown : open); return wrap;
  }
  function table(d) {
    var wrap = el("div"), card = el("div", "card tablewrap"), t = el("table", "teams"), h = el("tr"), body = el("tbody"), head = el("thead");
    [["#", 1], ["Team", 0], ["Won", 1], ["Lost", 1], ["Points +/-", 1]].forEach(function (x) { h.append(el("th", x[1] ? "num" : "", x[0])); }); head.append(h);
    d.table.forEach(function (r, i) {
      var tr = el("tr", i < 4 && !r.out ? "scin" : ""), name = el("td"); name.append(team(r)); if (r.out) name.append(el("small", "dim", " Out of the season"));
      tr.append(el("td", "num", i + 1), name, el("td", "num", r.wins), el("td", "num", r.losses), el("td", "num", (r.diff > 0 ? "+" : "") + r.diff)); body.append(tr);
    });
    t.append(head, body); card.append(t); wrap.append(title("Standings", "The race for the top four"), card, el("p", "tiny", "The top four teams go to the playoffs.")); return wrap;
  }
  function wins(n) { return n === 1 ? "one game" : "first to " + n; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function needed(d) { return d.matches.filter(function (m) { var s = window.BKSeries && BKSeries(d, m); return !(s && s.over); }); }   // a game after the series was won is never played
  function playoffs(d) {
    var wrap = el("div"), grid = el("div", "scbracket"), games = needed(d).filter(function (m) { return m.stage !== "regular"; });
    var to = d.playoffs.series.map(function (s) { return (window.BKSeries && BKSeries(d, { stage: s.id, game: 1 }) || { to: 2 }).to; }), same = to.every(function (n) { return n === to[0]; });
    d.playoffs.series.forEach(function (s, i) {
      var c = el("div", "card tbox scseries" + (s.id === "final" ? " final" : "")); c.append(el("div", "eyebrow", s.label + (same ? "" : ", " + wins(to[i]))));
      ["home", "away"].forEach(function (k) { var r = el("div", "scside"); r.append(el("small", "", s["seed_" + k] || ""), team(s[k], s.winner && s.winner !== k ? "lost" : ""), el("b", "", s["wins_" + k])); c.append(r); });
      grid.append(c);
    });
    wrap.append(title("Playoffs", d.playoffs.champion ? d.playoffs.champion + " are the champions" : same ? (to[0] === 2 ? "Best of three" : cap(wins(to[0]))) : "The road to the title"), grid);
    if (games.length) { var list = el("div"); days(list, games, d); wrap.append(list); } return wrap;
  }
  function signups(d) {
    var su = d.signups, have = su.teams.length, wrap = el("div"), bar = el("div", "plbar"), fill = el("i"), grid = el("div", "scteams"), i;
    fill.style.width = Math.min(100, Math.round(100 * have / d.min_teams)) + "%"; bar.append(fill);
    wrap.append(title("Season sign-ups", su.needed ? su.needed + (su.needed === 1 ? " more team needed" : " more teams needed") : "Enough teams to start"), bar);
    su.teams.forEach(function (t) { var c = el("div", "card"); c.append(team(t)); grid.append(c); });
    for (i = 0; i < su.needed; i++) grid.append(el("div", "card scopen", "Open spot"));
    wrap.append(grid, el("p", "tmute", "A season needs at least " + d.min_teams + " teams. " + (su.closed ? "Sign-ups are closed. The match schedule shows up here when week 1 comes out." : "Team owners sign up on My matches or on the League page in the game. The match schedule shows up here once sign-ups close."))); return wrap;
  }
  function draw(d) {
    var main = $("sc-main"); main.textContent = ""; $("sc-stats").textContent = ""; var size = d.size + "v" + d.size;
    if (d.signups) { stats([["Season", d.season_name], ["Format", size], ["Teams signed up", d.signups.teams.length + " of " + d.min_teams + " needed"]]); $("sc-stats").append(countdown(d, d.signups.closed ? "Sign-ups closed" : "Sign-ups open")); main.append(signups(d)); }
    else if (d.matches.length || d.total) {
      var real = needed(d).filter(function (m) { var s = window.BKSeries && BKSeries(d, m); return !(s && s.maybe); }), next = real.filter(function (m) { return !m.result && m.time > d.now; })[0], done = real.filter(function (m) { return m.result; }).length, all = Math.max(real.length, (d.total || 0) + real.filter(function (m) { return m.stage !== "regular"; }).length);
      stats([["Season", d.season_name], ["Format", size], ["Matches played", done + " of " + all]]);
      if ((d.countdown || []).length) $("sc-stats").append(countdown(d, "")); else stats([["Next match", next ? short(next.time) + ", " + clock(next.time) : d.playoffs && d.playoffs.champion ? "Season finished" : "None left"]]);
      main.append(el("p", "tmute", "Times are shown in " + zone() + "."));
      if (d.playoffs) main.append(playoffs(d)); main.append(weeks(d)); if (d.table.length) main.append(table(d));
    } else { $("sc-msg").textContent = "No season is scheduled right now. Check back soon, or follow the news on Discord."; return; }
    $("sc-msg").hidden = true; $("sc-body").hidden = false;
  }
  function load() { fetch(API + "/web/schedule", { cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(draw)
    .catch(function () { if (!$("sc-body").hidden) return; $("sc-msg").textContent = "The schedule could not be loaded. Please try again in a moment."; }); }
  load();
})();

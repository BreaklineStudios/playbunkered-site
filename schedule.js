/* Public league schedule. Everything shown comes from the league server; times are in the visitor's own time zone. */
(function () {
  "use strict";
  var API = "https://api.playbunkered.com", LOGO = "https://servers.breaklinegaming.com/v1/teams/logo/";
  var FIELDS = { FloridaFields: "Florida Fields", LonghornOpen: "Longhorn Open", OhioSpeedBall: "Ohio Speed Ball", EastCoastPaintball: "East Coast Paintball", WaxahachiePaintball: "Waxahachie Paintball",
    SanAntonioFields: "San Antonio Fields", FloridaChamps: "Florida Champs", DitchDayPaintball: "Ditch Day Paintball", RockHillStadium: "Rock Hill Stadium", TaylorsvillePaintball: "Taylorsville Paintball",
    SixMilePark: "Six Mile Park", RockHill2: "Rock Hill #2" };
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }   // text only: names come from players
  function at(t, o) { return new Date(t * 1000).toLocaleString("en-US", o); }
  function day(t) { return at(t, { weekday: "long", month: "long", day: "numeric" }); }
  function short(t) { return at(t, { month: "short", day: "numeric" }); }
  function clock(t) { return at(t, { hour: "numeric", minute: "2-digit" }); }
  function zone() { var p = new Intl.DateTimeFormat("en-US", { timeZoneName: "long" }).formatToParts(new Date()).filter(function (x) { return x.type === "timeZoneName"; })[0]; return p ? p.value : "your local time"; }
  function slug(n) { return n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); }
  function badge(t) { var i = el("img", "tlogo"); i.alt = ""; i.width = i.height = 30; i.src = /^[0-9a-f]{16}$/.test(t.logo || "") ? LOGO + t.logo + ".png" : "img/icon_small.png"; i.onerror = function () { i.onerror = null; i.src = "img/icon_small.png"; }; return i; }
  function team(t, cls) {
    if (t.name === "TBD") return el("span", "scteam tbd " + (cls || ""), "To be decided");
    var a = el("a", "scteam " + (cls || "")); a.href = "team.html?t=" + encodeURIComponent(slug(t.name)); a.append(badge(t), el("span", "", t.name)); return a;
  }
  function stats(list) { list.forEach(function (x) { var d = el("div"); d.append(el("span", "", x[0]), el("b", "sm", x[1])); $("sc-stats").append(d); }); }
  function title(small, big) { var d = el("div", "sctitle"); d.append(el("div", "eyebrow", small), el("h2", "", big)); return d; }

  function match(m) {
    var c = el("div", "scmatch"), r = m.result, mid = el("div", "scmid"), foot = el("div", "scfoot"), won = r ? r.winner : "";
    if (r && !won) mid.append(el("b", "", "Forfeit"), el("small", "", "Both teams")); else if (r) mid.append(el("b", "", r.score[0] + " - " + r.score[1]), el("small", "", r.forfeit ? "Forfeit" : "Final")); else mid.append(el("b", "", clock(m.time)), el("small", "", short(m.time)));
    foot.textContent = m.map ? (FIELDS[m.map] || m.map) : r ? "" : "Field announced " + short(m.announce_at);
    c.append(team(m.home, r && won !== "home" ? "lost" : ""), mid, team(m.away, "right" + (r && won !== "away" ? " lost" : "")), foot); return c;
  }
  function days(box, list) {
    var last = "";
    list.forEach(function (m) { var d = day(m.time); if (d !== last) { box.append(el("h3", "scday", d)); last = d; } box.append(match(m)); });
  }
  function weeks(d) {
    var reg = d.matches.filter(function (m) { return m.stage === "regular"; }), tabs = el("div", "sctabs"), box = el("div"), n, wrap = el("div"), open = 0;
    for (n = 0; n < d.weeks; n++) { if (reg.some(function (m) { return m.week === n && !m.result; })) { open = n; break; } open = n; }   // the first week with a match still to play
    function show(w) {
      Array.prototype.forEach.call(tabs.children, function (b, i) { b.setAttribute("aria-pressed", String(i === w)); }); box.textContent = "";
      days(box, reg.filter(function (m) { return m.week === w; }));
      var off = d.byes.filter(function (b) { return b.week === w; }).map(function (b) { return b.team; }); if (off.length) box.append(el("p", "tmute", "Week off: " + off.join(", ")));
    }
    for (n = 0; n < d.weeks; n++) (function (w) { var b = el("button", "", "Week " + (w + 1)); b.type = "button"; b.onclick = function () { show(w); }; tabs.append(b); })(n);
    wrap.append(title("Regular season", "Matches"), tabs, box); show(open); return wrap;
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
  function playoffs(d) {
    var wrap = el("div"), grid = el("div", "scbracket"), games = d.matches.filter(function (m) { return m.stage !== "regular"; });
    d.playoffs.series.forEach(function (s) {
      var c = el("div", "card tbox scseries" + (s.id === "final" ? " final" : "")); c.append(el("div", "eyebrow", s.label));
      ["home", "away"].forEach(function (k) { var r = el("div", "scside"); r.append(el("small", "", s["seed_" + k] || ""), team(s[k], s.winner && s.winner !== k ? "lost" : ""), el("b", "", s["wins_" + k])); c.append(r); });
      grid.append(c);
    });
    wrap.append(title("Playoffs", d.playoffs.champion ? d.playoffs.champion + " are the champions" : "Best of three"), grid);
    if (games.length) { var list = el("div"); days(list, games); wrap.append(list); } return wrap;
  }
  function signups(d) {
    var su = d.signups, have = su.teams.length, wrap = el("div"), bar = el("div", "plbar"), fill = el("i"), grid = el("div", "scteams"), i;
    fill.style.width = Math.min(100, Math.round(100 * have / d.min_teams)) + "%"; bar.append(fill);
    wrap.append(title("Season sign-ups", su.needed ? su.needed + (su.needed === 1 ? " more team needed" : " more teams needed") : "Enough teams to start"), bar);
    su.teams.forEach(function (t) { var c = el("div", "card"); c.append(team(t)); grid.append(c); });
    for (i = 0; i < su.needed; i++) grid.append(el("div", "card scopen", "Open spot"));
    wrap.append(grid, el("p", "tmute", "A season needs at least " + d.min_teams + " teams. Team owners sign up on the League page in the game. The match schedule shows up here once sign-ups close.")); return wrap;
  }
  function draw(d) {
    var main = $("sc-main"), size = d.size + "v" + d.size;
    if (d.signups) { stats([["Season", d.season_name], ["Format", size], ["Teams signed up", d.signups.teams.length + " of " + d.min_teams + " needed"], ["Status", "Sign-ups open"]]); main.append(signups(d)); }
    else if (d.matches.length) {
      var next = d.matches.filter(function (m) { return !m.result && m.time > d.now; })[0], done = d.matches.filter(function (m) { return m.result; }).length;
      stats([["Season", d.season_name], ["Format", size], ["Matches played", done + " of " + d.matches.length], ["Next match", next ? short(next.time) + ", " + clock(next.time) : "None left"]]);
      main.append(el("p", "tmute", "Times are shown in " + zone() + "."));
      if (d.playoffs) main.append(playoffs(d)); main.append(weeks(d)); if (d.table.length) main.append(table(d));
    } else { $("sc-msg").textContent = "No season is scheduled right now. Check back soon, or follow the news on Discord."; return; }
    $("sc-msg").hidden = true; $("sc-body").hidden = false;
  }
  fetch(API + "/web/schedule", { cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(draw)
    .catch(function () { $("sc-msg").textContent = "The schedule could not be loaded. Please try again in a moment."; });
})();

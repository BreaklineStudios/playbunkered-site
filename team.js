/* Team page */
(function () {
  var API = "https://servers.breaklinegaming.com", MAX = 10, ICON = "img/icon_small.png";
  function slug(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); }
  function $(id) { return document.getElementById(id); }
  function set(id, v) { var e = $(id); if (e) e.textContent = v; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function hex(v) { return /^[0-9a-fA-F]{6}$/.test(v || "") ? "#" + v : ""; }
  // Each known team has its own page, team-<name>.html, so its link shows its own picture. The old address moves over to it.
  var own = /\/team-([a-z0-9-]+?)(\.html)?$/.exec(location.pathname), want = own ? own[1] : slug(new URLSearchParams(location.search).get("t")), list = document.querySelector('meta[name="team-pages"]');
  if (!own && want && list && list.content.split(" ").indexOf(want) >= 0) try { history.replaceState(null, "", "team-" + want + ".html"); } catch (e) {}
  // The hourly job keeps a small copy of each team logo here; until it has one, the full logo comes from the game server.
  function logoTo(i, id) { var to = /^[0-9a-f]{16}$/.test(id || "") ? ["img/teams/" + id + ".webp", API + "/v1/teams/logo/" + id + ".png", "img/icon_small.png"] : ["img/icon_small.png"]; i.onerror = function () { if (to.length) i.src = to.shift(); }; i.src = to.shift(); }
  function fail(title, text) { set("tm-name", title); set("tm-sub", text); $("tm-body").hidden = true; $("tm-miss").hidden = false; }
  if (!want) { fail("Teams", "Pick a team from the league table."); return; }
  Promise.all([
    fetch(API + "/v1/league/standings", { cache: "no-store" }).then(function (r) { return r.json(); }),
    fetch(API + "/v1/league/ranks", { cache: "no-store" }).then(function (r) { return r.json(); }).catch(function () { return {}; })
  ]).then(function (res) {
    var d = res[0], rk = res[1] || {}, teams = (d.all_teams || []).filter(function (t) { return t && t.name; });
    var t = teams.filter(function (x) { return slug(x.name) === want; })[0];
    if (!t) { fail("Team not found", "That team may have been renamed or disbanded."); return; }
    var roster = t.roster || [], n = roster.length, c = t.colours || {}, p = hex(c.primary), s2 = hex(c.secondary);
    // tag and division ranks come from the ranks feed, matched by team name; the tag falls back to the first three letters
    var tag = "", counts = { D1: 0, D2: 0, D3: 0, D4: 0, D5: 0 }, ranked = 0, names = rk.names || {}, k;
    for (k in names) if (names[k] === t.name) {
      if (!tag && rk.tags && rk.tags[k]) tag = rk.tags[k];
      var r = rk.d && rk.d[k] && rk.d[k].rank; if (counts.hasOwnProperty(r)) { counts[r]++; ranked++; }
    }
    if (t.divisions) { tag = t.tag || tag; ranked = 0; for (k in counts) { counts[k] = Number(t.divisions[k]) || 0; ranked += counts[k]; } }   // the server counts them itself since 12/24
    if (!tag) tag = t.name.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3);
    document.title = t.name + " - BUNKERED";
    set("tm-name", t.name); set("tm-tag", "[" + tag + "]");
    set("tm-sub", (t.rank ? t.rank + " team" : "League team") + " \u00b7 " + (d.season_name || "BUNKERED league"));
    var logo = $("tm-logo"); logoTo(logo, t.logo);
    if (p) { $("tm-hero").style.setProperty("--tp", p); } if (s2) { $("tm-hero").style.setProperty("--ts", s2); }
    set("tm-players", n + " / " + MAX);
    set("tm-status", n >= MAX ? "Full roster" : "Recruiting"); $("tm-status").className = n >= MAX ? "ok" : "";
    set("tm-open", Math.max(0, MAX - n));
    // league record, once the season has results
    var row = (d.teams || []).filter(function (x) { return x && (x.name === t.name || x.id === t.id); })[0], rec = row && row.record;
    set("tm-record", rec ? (rec.wins || 0) + " - " + (rec.losses || 0) : "0 - 0");
    set("tm-recnote", rec ? "Wins and losses this season" : "No league matches played yet");
    var pos = teams.slice().sort(function (a, b) { return (b.roster || []).length - (a.roster || []).length || a.name.toLowerCase().localeCompare(b.name.toLowerCase()); }).indexOf(t) + 1;
    set("tm-pos", "#" + pos); set("tm-of", "of " + teams.length + " teams by roster size");
    // roster slots
    var slots = $("tm-slots"); slots.textContent = "";
    for (var i = 0; i < MAX; i++) slots.appendChild(el("i", i < n ? "f" : ""));
    var owner = roster.filter(function (m) { return m.role === "owner"; }).length, caps = roster.filter(function (m) { return m.role === "captain"; }).length;
    set("tm-roles", owner + " owner \u00b7 " + caps + (caps === 1 ? " captain" : " captains") + " \u00b7 " + Math.max(0, n - owner - caps) + (n - owner - caps === 1 ? " player" : " players"));
    // division ranks on the roster
    var list = $("tm-ranks"); list.textContent = "";
    ["D1", "D2", "D3", "D4", "D5"].forEach(function (name) {
      var li = el("li"); li.appendChild(el("b", "", name));
      var bar = el("div", "bar"), fill = el("i"); fill.style.width = (n ? Math.round(100 * counts[name] / n) : 0) + "%"; bar.appendChild(fill); li.appendChild(bar);
      li.appendChild(el("span", "", String(counts[name]))); list.appendChild(li);
    });
    set("tm-unranked", n - ranked > 0 ? (n - ranked) + (n - ranked === 1 ? " player has" : " players have") + " not played a ranked match yet." : "Every player on the roster is ranked.");
    // colours
    var cw = $("tm-colours"); cw.textContent = "";
    [["Primary", p, c.primary], ["Secondary", s2, c.secondary]].forEach(function (x) {
      if (!x[1]) return; var b = el("div", "tcol"), sw = el("i"); sw.style.background = x[1]; b.appendChild(sw);
      var tx = el("div"); tx.appendChild(el("b", "", x[0])); tx.appendChild(el("span", "", "#" + String(x[2]).toUpperCase())); b.appendChild(tx); cw.appendChild(b);
    });
    if (!cw.firstChild) cw.appendChild(el("p", "tiny", "This team has not picked its colours yet."));
    // recent league results that involve this team
    var rs = (d.recent || []).filter(function (m) { return m && !m.voided && (m.winner === t.name || m.loser === t.name); }), rb = $("tm-recent"); rb.textContent = "";
    rs.slice(0, 5).forEach(function (m) {
      var won = m.winner === t.name, li = el("li"); li.appendChild(el("b", won ? "w" : "l", won ? "WIN" : "LOSS"));
      li.appendChild(el("span", "", "vs " + (won ? m.loser : m.winner) + (m.forfeit ? " (forfeit)" : "")));
      li.appendChild(el("em", "", Array.isArray(m.score) ? m.score.join(" - ") : "")); rb.appendChild(li);
    });
    if (!rs.length) rb.appendChild(el("li", "none", "No league results yet."));
    $("tm-body").hidden = false; $("tm-miss").hidden = true;
  }).catch(function () { fail("Team", "The league server could not be reached. Please try again in a moment."); });
  var share = $("tm-share");
  if (share) share.addEventListener("click", function () {
    var done = function () { share.textContent = "Link copied"; if (window.BKSay) BKSay("Link copied"); setTimeout(function () { share.textContent = "Copy team link"; }, 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(done, function () {}); 
  });
})();

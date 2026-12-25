/* Division ladder and public player profiles. Only players who chose to be seen are ever sent by the server. */
(function () {
  "use strict";
  var API = "https://api.playbunkered.com", LOGO = API + "/v1/teams/logo/";
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function n(v) { return Number(v || 0).toLocaleString("en-US"); }
  function get(path) { return fetch(API + path, { cache: "no-store" }).then(function (r) { return r.json().then(function (j) { return { status: r.status, j: j }; }); }); }
  function logo(img, id) { img.onerror = function () { img.onerror = null; img.src = "img/icon_small.png"; }; img.src = /^[0-9a-f]{16}$/.test(id || "") ? LOGO + id + ".png" : "img/icon_small.png"; }
  function teamLink(t) { var a = el("a", "", t.name + " [" + t.tag + "]"); a.href = "team.html?t=" + t.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); return a; }

  if ($("ld-rows")) get("/web/ladder").then(function (x) {
    if (x.status !== 200) { $("ld-msg").textContent = x.j.error || "The ladder could not be loaded."; return; }
    if (!x.j.players.length) { $("ld-msg").textContent = "No one is on the ladder yet. Sign in and turn on your public profile on your dashboard to be the first."; return; }
    var rows = $("ld-rows");
    x.j.players.forEach(function (p) {
      var tr = el("tr"), who = el("td"), team = el("td", "ldteam");
      var a = el("a", "ldname", p.name); a.href = "player.html?n=" + encodeURIComponent(p.name); who.append(a);
      if (p.team) team.append(teamLink(p.team));
      tr.append(el("td", "ldplace", "#" + p.place), el("td", "ldrank", p.rank), who, team, el("td", "ldpoints", n(p.points))); rows.append(tr);
    });
    $("ld-count").textContent = x.j.players.length + (x.j.players.length === 1 ? " player" : " players") + " on the ladder"; $("ld-msg").hidden = true; $("ld-body").hidden = false;
  }).catch(function () { $("ld-msg").textContent = "The ladder could not be loaded. Please try again in a moment."; });

  if ($("pp-body")) {
    var name = new URLSearchParams(location.search).get("n") || "";
    get("/web/player?n=" + encodeURIComponent(name)).then(function (x) {
      if (x.status !== 200) { $("pp-msg").textContent = x.status === 404 ? "There is no public profile with that name. Players choose whether to show theirs." : x.j.error || "This profile could not be loaded."; return; }
      var p = x.j, r = p.rank, stats = $("pp-stats"); document.title = p.name + " - BUNKERED"; $("pp-name").textContent = p.name; $("pp-tag").textContent = p.team ? "[" + p.team.tag + "]" : ""; logo($("pp-logo"), p.team && p.team.logo);
      if (window.BKCards && $("pp-art")) BKCards.banner($("pp-art"), p.card, p.look);
      if (p.team) $("pp-sub").append(teamLink(p.team), document.createTextNode(" \u00b7 " + p.team.role));
      $("pp-rank").textContent = r.ranked ? r.rank : "-"; $("pp-points").textContent = r.ranked ? n(r.points) + " points" : "Not ranked yet"; $("pp-best").textContent = r.ranked ? "Best rank: " + r.best : ""; $("pp-place").textContent = r.place ? "#" + r.place : "-"; $("pp-of").textContent = r.place ? "on the public ladder" : "";
      function tile(k, v) { var d = el("div"); d.append(el("span", "", k), el("b", "", v)); stats.append(d); }
      if (p.career) { tile("Wins - losses", p.career.wins + " - " + p.career.losses); tile("Matches", n(p.career.matches)); tile("Eliminations", n(p.career.eliminations)); }
      if (p.hours != null) tile("Time played", n(p.hours) + " h");
      stats.hidden = !stats.firstChild; $("pp-msg").hidden = true; $("pp-body").hidden = false;
    }).catch(function () { $("pp-msg").textContent = "This profile could not be loaded. Please try again in a moment."; });
  }
})();

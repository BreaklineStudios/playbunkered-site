/* Match history on the dashboard: the signed-in player's own matches. Names of fields here, everything else from the server. */
window.BKMatches = (function () {
  "use strict";
  var FIELDS = { FloridaFields: "Florida Fields", LonghornOpen: "Longhorn Open", OhioSpeedBall: "Ohio Speed Ball", EastCoastPaintball: "East Coast Paintball", WaxahachiePaintball: "Waxahachie Paintball",
    SanAntonioFields: "San Antonio Fields", FloridaChamps: "Florida Champs", DitchDayPaintball: "Ditch Day Paintball", RockHillStadium: "Rock Hill Stadium", TaylorsvillePaintball: "Taylorsville Paintball",
    SixMilePark: "Six Mile Park", RockHill2: "Rock Hill #2" };   // Source/BreaklineUE5/BunkeredMaps.h
  var KIND = { ranked: "Ranked", open: "Open play", league: "League" }, RESULT = { win: "Win", loss: "Loss", left: "Left early" }, FIRST = 8;
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }   // text only
  function field(id) { return FIELDS[id] || (id ? id.replace(/([a-z])([A-Z0-9])/g, "$1 $2") : "Unknown field"); }
  function count(n, one, many) { return n + " " + (n === 1 ? one : many); }
  function when(t) { return new Date(t * 1000).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }); }
  function match(m) {
    var li = el("li", "mh " + m.result), mid = el("div", "mhmid"), score = el("div", "mhscore", m.us + " - " + m.them), nums = el("div", "mhnums"), about = KIND[m.kind] || "";
    if (m.against) about += " vs " + m.against;
    mid.append(el("b", "", field(m.map)), el("small", "", about + " \u00b7 " + when(m.time)));
    [[m.kills, "elims"], [m.outs, "outs"], [m.buzzers, "buzzers"]].forEach(function (x) { var d = el("div"); d.append(el("b", "", x[0]), el("small", "", x[1])); nums.append(d); });
    li.append(el("span", "mhres", RESULT[m.result]), mid, score, nums); return li;
  }
  function row(f) {
    var d = el("div", "mhfield"), top = el("div"), bar = el("div", "plbar"), fill = el("i"), pct = f.matches ? Math.round(100 * f.wins / f.matches) : 0;
    top.append(el("b", "", field(f.map)), el("span", "", f.wins + " - " + f.losses)); fill.style.width = pct + "%"; bar.append(fill);
    d.append(top, bar, el("small", "", pct + "% won \u00b7 " + (f.kills / Math.max(1, f.matches)).toFixed(1) + " elims a match")); return d;
  }
  function draw(d) {
    if (!d.matches.length) { $("mh-msg").textContent = "No matches yet. Play 5v5 or 3v3 on an official BUNKERED server and your matches show up here."; return; }
    var list = $("mh-list"), more = $("mh-more"), rows = d.matches.map(match);
    rows.forEach(function (r, i) { r.hidden = i >= FIRST; list.append(r); });
    more.hidden = rows.length <= FIRST; more.onclick = function () { rows.forEach(function (r) { r.hidden = false; }); more.hidden = true; };
    if (d.fields.length) d.fields.forEach(function (f) { $("mh-fields").append(row(f)); }); else $("mh-fields").append(el("p", "tmute", "Nothing here yet."));
    var all = d.fields.reduce(function (n, f) { return n + f.matches; }, 0);
    $("mh-sub").textContent = "Official servers only. Only you can see this."; $("mh-msg").textContent = all > rows.length ? "Your last " + rows.length + " of " + count(all, "match", "matches") + "." : count(rows.length, "match", "matches") + " so far.";
    $("mh-body").hidden = false;
  }
  function load(api) {
    if (!$("pl-matches")) return; $("pl-matches").hidden = false; $("mh-msg").textContent = "Loading your matches.";
    fetch(api + "/web/matches", { credentials: "include", cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(draw)
      .catch(function () { $("mh-msg").textContent = "Your matches could not be loaded. Please try again in a moment."; });
  }
  return { load: load, draw: draw };
})();

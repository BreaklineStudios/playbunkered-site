/* Achievements: a team's badges on its page, and the signed-in player's own list on the dashboard. The game server decides what is earned.
   Until that server has them, both parts stay hidden. */
(function () {
  "use strict";
  var FIRST = 8, NS = "http://www.w3.org/2000/svg", team = document.getElementById("tm-badges"), mine = document.getElementById("pl-badges");
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function s(tag, a) { var e = document.createElementNS(NS, tag), k; for (k in a) e.setAttribute(k, a[k]); return e; }
  function n(v) { return Number(v || 0).toLocaleString("en-US"); }
  function day(t) { return new Date(t * 1000).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }); }
  function known(x) { return x && /^ACH_[A-Z0-9_]{1,40}$/.test(x.id); }
  function badge(x, on, note, steps) {
    var li = el("li", (on ? "on" : "") + (x.gold ? " gold" : "")), pic = s("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" }), t = el("div");
    pic.append(s("path", { "class": "hex", d: "M12 .9l9.6 5.55v11.1L12 23.1l-9.6-5.55V6.45z" }), s("use", { href: "/img/badges.svg#" + x.id })); t.append(el("b", "", x.name), el("span", "", x.how));
    if (note) t.append(el("em", "", note));
    if (steps) { var bar = el("span", "plbar"), fill = el("i"); fill.style.width = Math.min(100, 100 * steps[0] / steps[1]) + "%"; bar.append(fill); t.append(bar); }
    li.append(pic, t); if (!on) li.append(el("span", "sr", "Not earned yet")); return li;
  }
  function get(url, mode) { return fetch(url, { credentials: mode, cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }

  // ---- team page
  function seasons(got) { var names = got.map(function (g) { return g.season_name || "Season " + g.season; }).filter(function (v, i, a) { return a.indexOf(v) === i; }); return names.length > 2 ? names.length + " seasons, last in " + names[names.length - 1] : names.join(" and "); }
  function line(id, got) {
    var g = got[0];
    if (id === "ACH_TEAM_WIN") return day(g.time) + ", beat " + g.beat;
    if (id === "ACH_TEAM_GIANT" && got.length === 1) return seasons(got) + ", beat " + g.beat + (Array.isArray(g.score) ? " " + g.score.join("-") : "");
    return seasons(got);
  }
  function show(d) {
    var name = document.getElementById("tm-name").textContent, t = (d.teams || []).filter(function (x) { return x.name === name; })[0], list = (d.list || []).filter(known); if (!t || !list.length) return;
    var has = function (x) { return (t.badges[x.id] || []).length > 0; }, got = list.filter(has).length, later = (d.teams || []).some(function (x) { return (x.badges.ACH_TEAM_PLAYOFFS || []).some(function (g) { return g.season > 1; }); }), ul = el("ul", "bg-list"), top = el("div", "bg-top");
    list.forEach(function (x) { ul.append(badge(x, has(x), has(x) ? line(x.id, t.badges[x.id]) : x.id === "ACH_TEAM_RISE" && !later ? "Can be earned from Season 2" : "")); });
    top.append(el("h2", "eyebrow", "Achievements"), el("span", "tmute", got + " of " + list.length)); var card = el("div", "card tbox"); card.append(top);
    if (!got) card.append(el("p", "", "None yet. Teams earn these in league matches."));
    card.append(ul); team.firstElementChild.replaceChildren(card); team.hidden = false;
  }
  if (team) {
    var body = document.getElementById("tm-body"), asked = false, look = function () { if (asked || body.hidden) return; asked = true; get("https://servers.breaklinegaming.com/v1/league/achievements", "omit").then(show).catch(function () {}); };
    new MutationObserver(look).observe(body, { attributes: true, attributeFilter: ["hidden"] }); look();   // team.js shows the page once it knows the team
  }

  // ---- the player's own list
  function own(d) {
    var list = (d.list || []).filter(known), have = list.filter(function (x) { return x.time; }).sort(function (a, b) { return b.time - a.time; }), rest = list.filter(function (x) { return !x.time; }), all = false; if (!list.length) return;
    var near = function (x) { return x.progress ? x.progress[0] / x.progress[1] : 0; }, next = rest.slice().sort(function (a, b) { return near(b) - near(a); }), grid = document.getElementById("bg-grid"), more = document.getElementById("bg-more");
    function one(x) { var p = !x.time && x.progress; return badge(x, !!x.time, x.time ? "Earned " + day(x.time) : p ? n(p[0]) + " / " + n(p[1]) : "", p); }
    function draw() {
      var recent = have.slice(0, Math.max(FIRST / 2, FIRST - next.length)), rows = all ? null : recent.concat(next.slice(0, FIRST - recent.length)); grid.textContent = "";
      if (rows) { var ul = el("ul", "bg-list"); rows.forEach(function (x) { ul.append(one(x)); }); grid.append(ul); }
      else list.map(function (x) { return x.group; }).filter(function (g, i, a) { return a.indexOf(g) === i; }).forEach(function (g) {
        var ul = el("ul", "bg-list"), inside = list.filter(function (x) { return x.group === g; }); inside.forEach(function (x) { ul.append(one(x)); }); grid.append(el("h3", "bg-group", g + " (" + inside.filter(function (x) { return x.time; }).length + " of " + inside.length + ")"), ul);
      });
      more.textContent = all ? "Show fewer" : "Show all " + list.length; more.setAttribute("aria-expanded", all ? "true" : "false"); more.hidden = list.length <= FIRST;
    }
    more.onclick = function () { all = !all; draw(); }; document.getElementById("bg-count").textContent = have.length + " of " + list.length + " earned"; draw(); mine.hidden = false;
    var a = el("a", "btn small", "Achievements"), cards = document.querySelector('.cctop a[href="#pl-cards"]'); a.href = "#pl-badges"; if (cards) cards.before(a);
  }
  if (mine) {
    var page = document.getElementById("pl-body"), did = false, start = function () { if (did || page.hidden) return; did = true; get("https://api.playbunkered.com/web/achievements", "include").then(own).catch(function () {}); };
    new MutationObserver(start).observe(page, { attributes: true, attributeFilter: ["hidden"] }); start();   // player.js shows the page once the player is signed in
  }
})();

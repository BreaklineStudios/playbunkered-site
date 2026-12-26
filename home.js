/* Home page: rolling headline word and live server numbers */
// Headline word: the next one rolls up into place. Screen readers and reduced-motion users get "lane".
(function () {
  var box = document.getElementById("roll"), list = box && box.firstChild, i = 0, words = ["point", "bunker", "buzzer", "lane"];
  if (!box || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  words.forEach(function (w) { var s = document.createElement("span"); s.textContent = w; s.setAttribute("aria-hidden", "true"); list.appendChild(s); });
  // A small button beside "Open alpha on PC" stops and starts the word.
  var still = false, stop = document.createElement("button"), eye = box.closest(".hero").querySelector(".tagline");
  function face() { stop.setAttribute("aria-label", still ? "Start the moving headline" : "Stop the moving headline"); stop.title = still ? "Start" : "Stop"; stop.innerHTML = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="' + (still ? "M2 1l9 5-9 5z" : "M2 1h3v10H2zM7 1h3v10H7z") + '"/></svg>'; }
  stop.type = "button"; stop.className = "rollstop"; stop.onclick = function () { still = !still; face(); }; face(); if (eye) eye.append(stop);
  setInterval(function () {
    if (document.hidden || still) return;
    if (i === words.length) { list.style.transition = "none"; list.style.transform = "none"; list.offsetHeight; list.style.transition = ""; i = 0; }   // the last word is the first one again
    i++; list.style.transform = "translateY(" + (-100 * i / (words.length + 1)) + "%)";
  }, 2400);
})();

// Live numbers from the game server. The page already holds a snapshot, so it still
// reads correctly if the server cannot be reached (as in this local preview).
(function () {
  var API = "https://servers.breaklinegaming.com";
  function pretty(s) { return String(s || "").replace(/([a-z])([A-Z0-9])/g, "$1 $2"); }
  function setAll(sel, v) { document.querySelectorAll(sel).forEach(function (n) { n.textContent = v; }); }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  fetch(API + "/v1/servers").then(function (r) { return r.json(); }).then(function (d) {
    var ul = document.getElementById("servers"); if (!d.servers || !d.servers.length) return;
    ul.textContent = "";
    d.servers.forEach(function (s) {
      var li = el("li"); li.appendChild(el("b", "", s.name));
      li.appendChild(el("small", "", pretty(s.map) + " · " + (s.env || "")));
      var n = el("span", "n", String(s.players)); n.appendChild(el("small", "", "PLAYING")); li.appendChild(n); ul.appendChild(li);
    });
    if (d.servers[0].build) setAll("[data-build]", d.servers[0].build);
    document.getElementById("livenote").textContent = "Live from the game server";
  }).catch(function () {});
  fetch(API + "/v1/league/ranks").then(function (r) { return r.json(); }).then(function (d) {
    var n = 0, k; for (k in (d.d || {})) if (/^D[1-5]$/.test(d.d[k] && d.d[k].rank)) n++;
    if (typeof d.ranked === "number") n = d.ranked;
    if (n) setAll("[data-ranked]", n);
  }).catch(function () {});
  fetch(API + "/v1/league/standings").then(function (r) { return r.json(); }).then(function (d) {
    var teams = (d.all_teams || []).slice().sort(function (a, b) { return b.roster.length - a.roster.length; });
    if (!teams.length) return;
    setAll("[data-teams]", teams.length);
    if (d.season_name) document.getElementById("season").textContent = d.season_name;
    var ol = document.getElementById("teams"), max = teams[0].roster.length; ol.textContent = "";
    teams.slice(0, 5).forEach(function (t, i) {
      var li = el("li"); li.appendChild(el("span", "pos", String(i + 1)));
      var mid = el("div"); mid.appendChild(el("div", "name", t.name));
      var bar = el("div", "bar"), fill = el("i"); fill.style.width = Math.round(100 * t.roster.length / max) + "%"; bar.appendChild(fill); mid.appendChild(bar); li.appendChild(mid);
      var v = el("div", "val", String(t.roster.length)); v.appendChild(el("small", "", "PLAYERS")); li.appendChild(v); ol.appendChild(li);
    });
  }).catch(function () {});
})();

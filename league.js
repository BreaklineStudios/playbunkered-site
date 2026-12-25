/* League page: live teams and division ranks */
(function () {
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function set(id, v) { var e = document.getElementById(id); if (e) e.textContent = v; }
  function load() {
    fetch("https://servers.breaklinegaming.com/v1/league/standings", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (d) {
      var size = 10;
      var teams = (d.all_teams || []).filter(function (t) { return t && t.name; }).sort(function (a, b) {
        var n = (b.roster || []).length - (a.roster || []).length;
        return n || a.name.toLowerCase().localeCompare(b.name.toLowerCase());
      });
      if (!teams.length) return;
      var body = document.getElementById("lg-rows"), frag = document.createDocumentFragment(), players = 0, full = 0;
      teams.forEach(function (t, i) {
        var n = (t.roster || []).length, tr = el("tr"), td = el("td");
        players += n; if (n >= size) full++;
        // the team's own logo, or the BUNKERED mark when it has none (user 12/24)
        var im = el("img", "tlogo"), fallback = "img/icon_small.png"; im.alt = ""; im.width = 30; im.height = 30; im.loading = "lazy";
        im.onerror = function () { if (this.getAttribute("src") !== fallback) this.src = fallback; };
        im.src = /^[0-9a-f]{16}$/.test(t.logo || "") ? "https://servers.breaklinegaming.com/v1/teams/logo/" + t.logo + ".png" : fallback;
        var a = el("a", "tlink"); a.href = "team.html?t=" + t.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
        a.appendChild(im); a.appendChild(document.createTextNode(t.name)); td.appendChild(a);
        var st = el("td"); st.appendChild(n >= size ? el("span", "ok", "Full roster") : el("span", "dim", "Recruiting"));
        tr.appendChild(el("td", "num", String(i + 1))); tr.appendChild(td); tr.appendChild(el("td", "num", String(n))); tr.appendChild(st);
        frag.appendChild(tr);
      });
      body.textContent = ""; body.appendChild(frag);
      set("lg-teams", teams.length); set("lg-count", teams.length); set("lg-players", players); set("lg-full", full);
      if (d.season_name) set("lg-season", d.season_name);
      set("lg-note", "Live from the game server.");
    }).catch(function () {});
  }
  function ranks() {
    fetch("https://servers.breaklinegaming.com/v1/league/ranks", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (d) {
      var c = { D1: 0, D2: 0, D3: 0, D4: 0, D5: 0 }, total = 0, k;
      if (d.d_counts) for (k in c) { c[k] = Number(d.d_counts[k]) || 0; total += c[k]; }
      else for (k in (d.d || {})) { var r = d.d[k] && d.d[k].rank; if (c.hasOwnProperty(r)) { c[r]++; total++; } }
      if (!total) return;
      var items = document.querySelectorAll("#rk-list li"), top = "";
      ["D1", "D2", "D3", "D4", "D5"].forEach(function (name, i) {
        var li = items[i]; if (!li) return;
        li.querySelector(".bar i").style.width = Math.round(100 * c[name] / total) + "%";
        li.querySelector("span").textContent = c[name];
        if (!top && c[name]) top = name;
      });
      set("rk-total", total);
      set("rk-note", top === "D1" ? "D1 has been reached. Can you hold it?" : "Nobody has reached D" + (Number(top.charAt(1)) - 1) + " yet. The top of the ladder is open.");
    }).catch(function () {});
  }
  load(); ranks(); setInterval(function () { if (!document.hidden) { load(); ranks(); } }, 60000);
})();

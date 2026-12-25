/* Calling cards: the banner on the dashboard and public profiles, and the collection. The server decides what is unlocked. */
(function () {
  "use strict";
  var API = "https://api.playbunkered.com", PIC = "img/cards/", all = {};
  [["default", "Bunkered", "Everyone has this one"], ["rank_d5", "Division 5", "Reach D5"], ["rank_d4", "Division 4", "Reach D4"], ["rank_d3", "Division 3", "Reach D3"], ["rank_d2", "Division 2", "Reach D2"], ["rank_d1", "Division 1", "Reach D1"],
   ["team", "Team card", "Join a team"], ["founder", "Founder", "GoFundMe founders"], ["rookie", "Rookie", "Reach level 10"], ["veteran", "Veteran", "Reach level 25"], ["lifer", "Lifer", "Reach level 50"], ["centurion", "Centurion", "Reach level 100"],
   ["first_blood", "First Blood", "Win a match"], ["closer", "Closer", "Win 25 matches"], ["sharpshooter", "Sharpshooter", "Get 250 eliminations"], ["marksman", "Marksman", "Get 1,000 eliminations"], ["ironman", "Ironman", "Play 100 matches"], ["champion", "Champion", "Win a league title"]]
    .forEach(function (c) { all[c[0]] = { name: c[1], how: c[2] }; });
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function n(v) { return Number(v || 0).toLocaleString("en-US"); }
  var made = 0;
  // The team card, with the same shapes the game draws. Every value is checked here, so nothing a player typed can become markup.
  function team(look) {
    var hex = function (v) { return /^[0-9A-Fa-f]{6}$/.test(v || "") ? "#" + v : ""; }, l = look || {}, p = hex(l.p), s = hex(l.s), id = "cct" + (++made), box = el("span", "ccteam");
    if (!p) { p = "#e0291f"; s = "#23262c"; } s = s || "#23262c";
    var tag = /^[A-Z0-9]{1,3}$/.test(l.tag || "") ? l.tag : "", logo = /^[0-9a-f]{16}$/.test(l.logo || "") ? API + "/v1/teams/logo/" + l.logo + ".png" : "img/icon_small.png";
    box.innerHTML = '<svg viewBox="0 0 1024 256" aria-hidden="true"><defs><linearGradient id="' + id + '"><stop offset="0" stop-color="' + p + '" stop-opacity=".27"/><stop offset="1" stop-color="' + p + '" stop-opacity=".92"/></linearGradient></defs><rect width="1024" height="256" fill="#0e0f12"/><path d="M760 0H1020L950 256H690Z" fill="url(#' + id + ')"/><path d="M1020 0H1024V256H950Z" fill="' + p + '" fill-opacity=".92"/><path d="M746 0H760L690 256H676Z" fill="' + s + '"/><path d="M730 0H735L665 256H660Z" fill="' + s + '" fill-opacity=".6"/><text x="1030" y="170" text-anchor="end" font-weight="800" font-style="italic" font-size="118" fill-opacity=".22">' + tag + '</text><image href="' + logo + '" x="788" y="30" width="196" height="196"/></svg>';
    return box;
  }
  function banner(art, card, look) {
    art.textContent = ""; if (!all[card]) card = "default";
    if (card === "team") { art.append(team(look)); return; }
    ["fill", "pic"].forEach(function (c) { var i = el("i", c); i.style.backgroundImage = "url(" + PIC + card + ".webp)"; art.append(i); });
  }

  // The player's own collection, on the dashboard. first = the card from the last copy, shown if this cannot be loaded.
  function collection(first, firstLook) {
    var art = document.getElementById("pl-art"), grid = document.getElementById("pl-cardgrid"), msg = document.getElementById("pl-cardmsg"), wait = false, now = null;
    function load() { return fetch(API + "/web/cards", { credentials: "include", cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
    function draw(j, keep) {
      var ids = Object.keys(all).filter(function (c) { return j.all.indexOf(c) >= 0; }), have = function (c) { return j.owned.indexOf(c) >= 0; };
      now = j; banner(art, j.card, j.look); document.getElementById("pl-cardcount").textContent = ids.filter(have).length + " of " + ids.length + " unlocked"; grid.textContent = "";
      ids.filter(have).concat(ids.filter(function (c) { return !have(c); })).forEach(function (c) {
        var got = have(c), on = got && c === j.card, p = j.progress[c], b = el(got ? "button" : "div", "cc" + (on ? " on" : "") + (got ? "" : " lock")), pic = el("span", "pic"), t = el("span", "t"), img;
        if (c === "team") pic.append(team(j.look)); else { img = el("img"); img.alt = ""; img.loading = "lazy"; img.src = PIC + c + "_s.webp"; pic.append(img); }
        if (!got) { img = el("img", "bad"); img.alt = ""; img.src = PIC + "lock.png"; pic.append(img); }
        var steps = !got && p && p[1] > 1;
        t.append(el("b", "", all[c].name), el("span", "", on ? "Equipped" : got ? "Equip" : steps ? n(p[0]) + " / " + n(p[1]) : "Locked")); b.append(pic, t, el("span", "how", all[c].how));
        if (steps) { var bar = el("span", "plbar"), fill = el("i"); fill.style.width = Math.min(100, 100 * p[0] / p[1]) + "%"; bar.append(fill); b.append(bar); }
        if (got) { b.type = "button"; b.dataset.card = c; b.setAttribute("aria-pressed", on ? "true" : "false"); b.onclick = function () { pick(c); }; }
        grid.append(b);
        if (keep === c) b.focus({ preventScroll: true });
      });
    }
    function pick(card) {
      if (wait || card === now.card) return; wait = true; msg.textContent = "Saving.";
      fetch(API + "/web/cards/pick", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ card: card }) })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw j.error || ""; draw(j, card); msg.textContent = all[card].name + " equipped. It shows in the game within about a minute."; }); })
        .catch(function (why) {                                            // no clear answer: ask the server which card is really saved
          return load().then(function (j) { draw(j, card); msg.textContent = j.card === card ? all[card].name + " equipped. It shows in the game within about a minute." : typeof why === "string" && why ? why : "That was not saved. Please try again."; })
            .catch(function () { msg.textContent = "We could not confirm that. Reload the page to see which card is equipped."; });
        }).then(function () { wait = false; });
    }
    document.getElementById("pl-cards").hidden = false;
    load().then(function (j) { draw(j); }).catch(function () { banner(art, first, firstLook); msg.textContent = "Your calling cards could not be loaded. Please try again in a moment."; });
  }
  window.BKCards = { banner: banner, collection: collection };
})();

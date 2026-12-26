/* Find a team (a League tab). The game server keeps the free agent list and every rule; this page asks and shows. Names and notes are only ever inserted as text. */
(function () {
  "use strict";
  var API = "https://api.playbunkered.com", box = document.getElementById("ft-body"), msg = document.getElementById("ft-msg"), busy = false, POS = [["forward", "Forward"], ["back", "Back"], ["flex", "Flex"]];
  if (!box) return;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function add(p) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) p.append(arguments[i]); return p; }
  function say(text, bad) { msg.textContent = text || ""; msg.className = "mtmsg" + (bad ? " bad" : ""); msg.hidden = !text; }
  function button(text, cls, fn) { var b = el("button", "btn small" + (cls ? " " + cls : ""), text); b.type = "button"; b.onclick = fn; return b; }
  function slug(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); }
  function ago(t) { var d = Math.floor((Date.now() / 1000 - t) / 86400); return d < 1 ? "Today" : d === 1 ? "Yesterday" : d + " days ago"; }
  // The hourly job keeps a small copy of each team logo here; until it has one, the full logo comes from the game server.
  function logoTo(i, id) { var to = /^[0-9a-f]{16}$/.test(id || "") ? ["img/teams/" + id + ".webp", API + "/v1/teams/logo/" + id + ".png", "img/icon_small.png"] : ["img/icon_small.png"]; i.onerror = function () { if (to.length) i.src = to.shift(); }; i.src = to.shift(); }
  function logo(id) { var i = el("img", "mtlogo"); i.alt = ""; logoTo(i, id); return i; }
  function tags(list) { var w = el("div", "fttags"); POS.forEach(function (p) { if (list.indexOf(p[0]) >= 0) add(w, el("span", "", p[1])); }); return w; }

  function post(path, data, done) {
    if (busy) return; busy = true; say("Saving.");
    fetch(API + path, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }).then(function (r) {
      if (r.status === 401) { location.href = "signin.html"; throw 0; } return r.json().then(function (j) { return { ok: r.ok, j: j }; });
    }).then(function (x) { busy = false; if (!x.ok) { say(x.j.error || "That did not work. Please try again.", true); return; } if (x.j.players) draw(x.j); say(done); msg.scrollIntoView({ block: "nearest" }); })
      .catch(function (e) { busy = false; if (e !== 0) say("We could not confirm that. Reload the page to check before trying again.", true); });
  }
  function change(action, data, done) { post("/web/find/" + action, data, done); }

  // The form players and teams share: positions and a short note.
  function form(title, ask, picked, note, hint) {
    var c = el("div", "card tbox"), set = el("fieldset", "ftpos"), boxes = [], l = el("label", "mtfield"), n = el("input");
    add(set, el("legend", "", ask)); POS.forEach(function (p) { var w = el("label"), i = el("input"); i.type = "checkbox"; i.value = p[0]; i.checked = picked.indexOf(p[0]) >= 0; boxes.push(i); add(set, add(w, i, el("span", "", p[1]))); });
    n.type = "text"; n.maxLength = 120; n.value = note; n.placeholder = hint; add(l, el("span", "", "Short note (optional). Only signed-in players see it."), n);
    add(c, el("div", "eyebrow", title), set, l); c.read = function () { return { positions: boxes.filter(function (i) { return i.checked; }).map(function (i) { return i.value; }), note: n.value }; }; return c;
  }
  function mine(d) {
    if (!d.signed_in) return add(el("div", "card tbox ftsign"), add(el("div", "grow"), el("h2", "fth", "Looking for a team, or for players?"), el("p", "tmute", "Sign in with the Epic Games account you play with to add yourself, post for your team, or answer a team.")), (function () { var a = el("a", "btn primary", "Sign in"); a.href = "signin.html"; return a; })());
    var y = d.you, t = y.team, c, row = el("div", "mtrow");
    if (!t) {
      c = form("Your listing", "What do you play?", y.positions, y.note, "For example: weeknights after 8 PM Eastern");
      var w = el("label", "ftweb"), i = el("input"); i.type = "checkbox"; i.checked = y.web; add(c, add(w, i, el("span", "", "Show me on this website too. Anyone can then see my BUNKERED name, positions and division.")));
      add(row, button(y.listed ? "Save changes" : "Add me to the list", "primary", function () { var v = c.read(); if (!v.positions.length) { say("Pick at least one position.", true); return; } change("player", { on: true, web: i.checked, positions: v.positions, note: v.note }, i.checked ? "You're on the list, here and in the game." : "You're on the list in the game. Tick the box to show on this website too."); }));
      if (y.listed) add(row, button("Take me off", "", function () { var v = c.read(); change("player", { on: false, positions: v.positions, note: y.note }, "You're off the list, here and in the game."); }));
      return add(c, row, el("p", "tiny", y.listed ? "Teams can see you now. You come off the list by yourself when you join a team." : "This is the same free agent list as the League page in the game."));
    }
    if (!t.lead) return add(el("div", "card tbox"), el("div", "eyebrow", "Your team"), el("p", "", "You're on " + t.name + ", so you can't list yourself as looking for a team. Your team's owner or captain can post here to find more players."));
    if (t.full) return add(el("div", "card tbox"), el("div", "eyebrow", t.name), el("p", "", "Your roster is full, so your team isn't listed."));
    c = form(t.name + (t.looking ? " is looking for players" : ""), "Who do you need?", t.positions, t.note, "For example: we practice Tuesdays and Thursdays");
    add(row, button(t.looking ? "Save changes" : "Post for my team", "primary", function () { var v = c.read(); if (!v.positions.length) { say("Pick at least one position.", true); return; } change("team", { on: true, positions: v.positions, note: v.note }, "Your team is on the list for 30 days."); }));
    if (t.looking) add(row, button("Take it down", "", function () { change("team", { on: false }, "Your team is off the list."); }));
    add(c, row, el("p", "tiny", "You see this form because you run " + t.name + ". Players without a team see a form to list themselves instead.")); if (!t.looking) return c;
    add(c, el("div", "eyebrow ftasks", "Players interested in your team")); if (!t.asks.length) add(c, el("p", "tmute", "Nobody yet. Players show up here when they press \"I'm interested\"."));
    t.asks.forEach(function (a) { add(c, add(el("div", "mtline"), add(el("div", "grow"), el("b", "", a.name), el("div", "tmute", ago(a.time))), invite(a.name), button("Dismiss", "", function () { change("dismiss", { player: a.id }, a.name + " was removed from your list."); }))); });
    return c;
  }
  function invite(name) { var b = button("Invite", "primary", function () { post("/web/team/invite", { player: name }, name + " was invited. They can accept in the game or on My team."); }); return b; }
  function column(title, rows, empty) { var c = el("div"); add(c, el("h2", "fth", title + (rows.length ? " (" + rows.length + ")" : ""))); if (!rows.length) add(c, el("div", "card tbox tmute", empty)); rows.forEach(function (r) { add(c, r); }); return c; }
  function draw(d) {
    var y = d.you, lead = y && y.team && y.team.lead && !y.team.full, free = y && !y.team; box.textContent = "";
    var players = d.players.map(function (p) {
      var c = el("div", "card ftrow"), top = el("div", "fttop"), n = add(el("div", "grow"), el("b", "ftname", p.name), el("span", "tmute", ago(p.time)));
      add(top, el("span", "ftrank", p.rank), n, p.you ? el("span", "mttag", "You") : lead ? invite(p.name) : null); return add(c, top, tags(p.positions), p.note ? el("p", "ftnote", p.note) : null);
    });
    var teams = d.teams.map(function (t) {
      var c = el("div", "card ftrow"), a = el("a", "ftname", t.name); a.href = "team.html?t=" + slug(t.name);
      add(c, add(el("div", "fttop"), logo(t.logo), add(el("div", "grow"), a, el("span", "tmute", t.open + (t.open === 1 ? " open spot" : " open spots") + ", posted " + ago(t.time).toLowerCase())),
        free ? button(t.asked ? "Cancel interest" : "I'm interested", t.asked ? "" : "primary", function () { change("ask", { team: t.id, on: !t.asked }, t.asked ? t.name + " no longer sees you as interested." : t.name + " can now see your name and invite you."); }) : null), tags(t.positions), t.note ? el("p", "ftnote", t.note) : null); return c;
    });
    var left = column("Players looking", players, "No players are listed here yet. Players without a team can sign in and add themselves."); if (d.more) add(left, el("p", "tiny", d.more + (d.more === 1 ? " more player is" : " more players are") + " listed on the League page in the game."));
    add(box, mine(d), add(el("div", "ftcols"), column("Teams looking", teams, "No teams are listed yet. Is yours short a player? Post it here."), left)); box.hidden = false;
  }
  fetch(API + "/web/find", { credentials: "include", cache: "no-store" }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw j; return j; }); }).then(function (j) { draw(j); say(""); })
    .catch(function (e) { say(e && e.error || "The list could not be loaded. Please try again in a moment.", true); });
})();

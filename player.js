/* Player area: sign-in and dashboard. The page only shows what the server sends; every check is made on the server. */
(function () {
  "use strict";
  var API = "https://api.playbunkered.com";
  function $(id) { return document.getElementById(id); }
  function set(id, v) { $(id).textContent = v; }                      // text only: names come from players
  function n(v) { return Number(v || 0).toLocaleString("en-US"); }
  // Total points: every rank already climbed plus the points inside this one. The same steps as League.D_COST in directory.py (and BunkeredRanks.h).
  function total(r) { return { D5: 0, D4: 425, D3: 1060, D2: 1910, D1: 3400 }[r.rank] + Number(r.points || 0); }
  function day(s) { return new Date(s * 1000).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }); }
  function me() { return fetch(API + "/web/me", { credentials: "include", cache: "no-store" }); }

  function remember(until) {                                           // for the header button on every page (header.js)
    try { if (until) localStorage.setItem("bk_signed_in_until", String(until)); else localStorage.removeItem("bk_signed_in_until"); } catch (e) {}
  }

  if ($("pl-signin")) {
    me().then(function (r) { if (r.ok) location.replace("dashboard.html"); else if (r.status === 401) remember(0); }).catch(function () {});
    return;
  }
  if (!$("pl-body")) return;

  function note(text) { set("pl-msg", text); $("pl-wait").hidden = false; }
  function row(box, k, v) {
    var d = document.createElement("div"), a = document.createElement("span"), b = document.createElement("b");
    d.className = "plrow"; a.textContent = k; b.textContent = v; d.append(a, b); $(box).append(d);
  }
  function out(everywhere) {
    fetch(API + (everywhere ? "/web/logout-everywhere" : "/web/logout"), { method: "POST", credentials: "include" })
      .then(function (r) { if (!r.ok) throw 0; remember(0); location.replace("signin.html"); }).catch(function () { note("Could not log you out. Please try again."); });
  }
  $("pl-out").onclick = function () { out(false); };
  $("pl-all").onclick = function () { out(true); };

  // The place is the one on the public ladder, so a private profile has none.
  function standing(r, profile) {
    set("pl-place", r.place ? "#" + r.place : "-");
    set("pl-of", r.place ? "on the public ladder" : r.of ? "of " + r.of + " ranked players" : profile && profile.public ? "Play a ranked match to join the ladder" : "Not on the ladder: your profile is private");
  }
  // Offered once per sign-in to players who are private, until they go public or tick "Do not show this again".
  function offer(m, save) {
    var key = "bk_ladder_asked", mark = String(m.signed_in_until), seen = "";
    try { seen = localStorage.getItem(key); } catch (e) {}
    if (!m.profile.ask || m.profile.public || !m.public_name || seen === mark || !window.HTMLDialogElement) return;
    try { localStorage.setItem(key, mark); } catch (e) {}
    var d = document.createElement("dialog"), h = document.createElement("h3"), p = document.createElement("p"), l = document.createElement("label"), c = document.createElement("input"), r = document.createElement("div"), yes = document.createElement("button"), no = document.createElement("button"), on = false;
    d.className = "mtdialog"; r.className = "mtrow"; l.className = "ploffer"; yes.className = "btn small primary"; no.className = "btn small"; yes.type = no.type = "button"; c.type = "checkbox";
    h.textContent = "Want to be on the ladder?"; p.textContent = "Turn on your public profile and people will see you as " + m.public_name + ", with your division rank, points, record" + (window.BKCards ? ", team and calling card" : " and team") + ". You can change what shows, or turn it off, at any time.";
    yes.textContent = "Turn on public profile"; no.textContent = "Not now"; l.append(c, document.createTextNode("Do not show this again")); r.append(yes, no); d.append(h, p, l, r);
    h.id = "pl-offer"; d.setAttribute("aria-labelledby", "pl-offer");
    yes.onclick = function () { on = true; d.close(); }; no.onclick = function () { d.close(); };
    d.onclose = function () { d.remove(); if (on) { $("pl-public").scrollIntoView({ block: "center" }); save("public", true); } else if (c.checked) save("ask", false, true); };
    document.body.append(d); d.showModal();
  }

  // Public profile: off until the player turns it on. The switches always show what the server has saved.
  function switches(m) {
    var p = m.profile, wait = false, box = $("pl-switches"), list = [["public", "Public profile", "Anyone can see your name, " + (window.BKCards ? "calling card, " : "") + "division rank, points and best rank, on your profile and on the ladder."],
      ["stats", "Show my record", "Wins, losses, matches and eliminations."], ["team", "Show my team", "Your team and your role on it."], ["time", "Show my time played", "Total hours."]];
    function draw() {
      box.textContent = "";
      $("pl-pubsub").textContent = !m.public_name ? "Your profile is not visible. Open BUNKERED and pick or confirm your player name first." : p.public ? "Your profile is public. People see you as " + m.public_name + ". If you change your name in the game, the new one shows here." : "Your profile is private: this website does not show your name. If you turn it on, people will see you as " + m.public_name + ".";
      list.forEach(function (x, i) {
        var l = document.createElement("label"), t = document.createElement("span"), b = document.createElement("b"), s = document.createElement("small"), c = document.createElement("input");
        l.className = "plswitch"; b.textContent = x[1]; s.textContent = x[2]; c.type = "checkbox"; c.setAttribute("role", "switch"); c.checked = p[x[0]]; c.disabled = i > 0 && !p.public; c.onchange = function () { save(x[0], c.checked); }; t.append(b, s); l.append(t, c); box.append(l);
      });
      $("pl-publink").hidden = !p.public || !m.public_name; $("pl-publink").firstChild.href = "player.html?n=" + encodeURIComponent(m.public_name || "");
    }
    function save(key, on, quiet) {
      if (wait) { draw(); return; } wait = true; var send = {}; send[key] = on; if (!quiet) set("pl-pubmsg", "Saving.");
      fetch(API + "/web/profile", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(send) })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw j.error || "That was not saved. Please try again."; p = j.profile; if (!quiet) set("pl-pubmsg", "Saved."); if (key === "public") place(); }); })
        .catch(function (why) {                                            // no clear answer: ask the server what is really saved, and never guess
          return me().then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (now) { p = now.profile; m.public_name = now.public_name; standing(now.rank, p); set("pl-pubmsg", typeof why === "string" ? why : "Please check: this is what is saved now."); })
            .catch(function () { p = null; box.textContent = ""; $("pl-publink").hidden = true; set("pl-pubsub", ""); set("pl-pubmsg", "We could not confirm that. Reload the page to see what is saved."); });
        }).then(function () { wait = false; if (p) draw(); });
    }
    // The new place comes from the server; if that fails the page shows it after the next reload.
    function place() { me().then(function (r) { return r.ok ? r.json() : null; }).then(function (now) { if (now) standing(now.rank, now.profile); }).catch(function () {}); }
    draw(); $("pl-public").hidden = false; offer(m, save);
  }

  me().then(function (r) {
    if (r.status === 401) { remember(0); location.replace("signin.html"); return null; }
    if (r.ok) return r.json();
    return r.json().then(function (e) { note(e.error || "Your dashboard could not be loaded."); return null; });
  }).then(function (m) {
    if (!m) return;
    remember(m.signed_in_until);
    var top = document.querySelector("header.site .btn.signin"); if (top) { top.textContent = "Dashboard"; top.href = "/dashboard.html"; }
    var r = m.rank, c = m.career, t = m.team, hours = m.play ? m.play.seconds / 3600 : 0;
    set("pl-name", m.name); set("pl-tag", t ? "[" + t.tag + "]" : ""); set("pl-sub", t ? t.name + " \u00b7 " + t.role : "Not on a team");
    if (t && /^[0-9a-f]{16}$/.test(t.logo)) $("pl-logo").src = API + "/v1/teams/logo/" + t.logo + ".png";
    set("pl-rank", r.ranked ? r.rank : "-"); set("pl-points", r.ranked ? n(total(r)) + " total points" : "Not ranked yet");
    set("pl-best", r.ranked ? "Best rank: " + r.best : "Play a ranked match to get on the ladder.");
    standing(r, m.profile);
    if (r.ranked && r.next && r.need) {
      set("pl-next", "Road to " + r.next); set("pl-need", n(r.points) + " / " + n(r.need) + " points");
      $("pl-fill").style.width = Math.max(0, Math.min(100, 100 * r.points / r.need)) + "%";
    } else $("pl-road").hidden = true;
    set("pl-wl", c.wins + " - " + c.losses); set("pl-elims", n(c.eliminations)); set("pl-money", "$" + n(Math.floor(m.dollars_cents / 100)));
    set("pl-time", hours >= 10 ? Math.round(hours) + " h" : hours.toFixed(1) + " h");
    if (t) { row("pl-team", "Team", t.name); row("pl-team", "Your role", t.role); row("pl-team", "Players", t.players + " / " + t.max); }
    else row("pl-team", "Team", "None yet. Join one in the game.");
    row("pl-acct", "In-game name", m.game_name || "Not set yet"); row("pl-acct", "Epic Games name", m.epic_name); row("pl-acct", "Items owned", n(m.items_owned));
    if (m.play) row("pl-acct", "Play time counted since", day(m.play.since));
    row("pl-acct", "Signed in until", day(m.signed_in_until));
    if ($("pl-public") && m.profile) switches(m);
    if (window.BKMatches) BKMatches.load(API);
    if (window.BKCards && $("pl-cards")) BKCards.collection(m.card, m.look);
    $("pl-wait").hidden = true; $("pl-body").hidden = false;
    // League staff get a link to the approvals page. Only a shortcut: the page itself is checked on the server.
    if ($("pl-staff")) fetch(API + "/web/staff", { credentials: "include", cache: "no-store" }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (s) { $("pl-staff").hidden = !s.staff; }).catch(function () {});
  }).catch(function () { note("Your dashboard could not be loaded. Please try again in a moment."); });
})();

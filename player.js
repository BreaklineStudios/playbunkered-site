/* Player area: sign-in and dashboard. The page only shows what the server sends; every check is made on the server. */
(function () {
  "use strict";
  var API = "https://api.playbunkered.com";
  function $(id) { return document.getElementById(id); }
  function set(id, v) { $(id).textContent = v; }                      // text only: names come from players
  function n(v) { return Number(v || 0).toLocaleString("en-US"); }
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
    set("pl-rank", r.ranked ? r.rank : "-"); set("pl-points", r.ranked ? n(r.points) + " points" : "Not ranked yet");
    set("pl-best", r.ranked ? "Best rank: " + r.best : "Play a ranked match to get on the ladder.");
    set("pl-place", r.place ? "#" + r.place : "-"); set("pl-of", "of " + r.of + " ranked players");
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
    $("pl-wait").hidden = true; $("pl-body").hidden = false;
    // League staff get a link to the approvals page. Only a shortcut: the page itself is checked on the server.
    if ($("pl-staff")) fetch(API + "/web/staff", { credentials: "include", cache: "no-store" }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (s) { $("pl-staff").hidden = !s.staff; }).catch(function () {});
  }).catch(function () { note("Your dashboard could not be loaded. Please try again in a moment."); });
})();

/* Join page: the teams that are in, the open spots and the countdown, all from the league server. Names are always inserted as text. */
(function () {
  "use strict";
  var API = "https://api.playbunkered.com", CLOSE = 1800237600, data = null, skew = 0;   // CLOSE: Season 1 sign-ups, used only when the server cannot be reached
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function et(t, o) { o.timeZone = "America/New_York"; return new Date(t * 1000).toLocaleString("en-US", o); }
  function word(n) { return ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"][n] || String(n); }
  function clock(t) { return et(t, { hour: "numeric", minute: "2-digit" }).replace(":00", "") + " Eastern"; }
  function dates(list) {
    var ul = $("jn-dates"); ul.textContent = ""; $("jn-when").hidden = false;
    list.forEach(function (x) { var li = el("li"); li.append(el("b", "", et(x[0], { weekday: "short", month: "long", day: "numeric" })), el("span", "", x[1])); ul.append(li); });
  }
  // Sign-ups are over: nothing on the page may ask for a sign-up or show an old date.
  function shut() {
    $("jn-eye").textContent = "The BUNKERED league"; $("jn-when").hidden = true; $("jn-clock").hidden = true; $("jn-go").textContent = "See the schedule"; $("jn-go").href = "schedule.html";
    $("jn-step").textContent = "When sign-ups open again, the team owner opens My matches and presses \"Sign up team\". You need five players on the roster."; $("jn-endh").textContent = "Get ready for the next one"; $("jn-endp").textContent = "Start your team and fill your roster now.";
    $("jn-end").textContent = "Start a team"; $("jn-end").href = "myteam.html";
  }
  // The hourly job keeps a small copy of each team logo here; until it has one, the full logo comes from the game server.
  function logoTo(i, id) { var to = /^[0-9a-f]{16}$/.test(id || "") ? ["img/teams/" + id + ".webp", API + "/v1/teams/logo/" + id + ".png", "img/icon_small.png"] : ["img/icon_small.png"]; i.onerror = function () { if (to.length) i.src = to.shift(); }; i.src = to.shift(); }
  function draw() {
    var d = data, now = Date.now() / 1000 + skew, su = d.signups, next = (d.countdown || []).filter(function (c) { return c.what === "signups_close"; })[0], open = su && !su.closed && next && next.at > now;
    var teams = su ? su.teams : (d.table || []).map(function (r) { return r.team || r; }).filter(function (t) { return t && t.name; }), n = teams.length, box = $("jn-teams"), first = next ? next.at + 119 * 3600 : 0, maps = ((d.countdown || []).filter(function (c) { return c.what === "maps"; })[0] || { at: next ? next.at + 72 * 3600 : 0 }).at, name = /inaugural/i.test(d.season_name) ? "The first BUNKERED season" : d.season_name || "The next season";
    if (!open) {
      $("jn-lead").textContent = d.state === "none" || d.state === "done" ? "No season is open right now. Start your team now so you're ready for the next one." : "Sign-ups are closed for this season. Start your team now so you're ready for the next one.";
      shut(); $("jn-count").textContent = n ? word(n) + (su ? " teams signed up" : " teams this season") : "This season"; $("jn-need").textContent = d.state === "none" ? "" : "Sign-ups closed"; $("jn-note").textContent = "Follow the matches and results on the Schedule page.";
    } else {
      $("jn-lead").textContent = name + " starts " + et(first, { weekday: "long", month: "long", day: "numeric" }) + ". It's 5v5, it's free to enter, and " + (su.needed ? "we need " + word(su.needed).toLowerCase() + (su.needed === 1 ? " more team." : " more teams.") : "there's still room for your team.");
      $("jn-count").textContent = word(n) + (n === 1 ? " team is in" : " teams are in"); $("jn-need").textContent = su.needed ? word(su.needed) + " more to start" : "Enough to start";
      $("jn-note").textContent = "Sign-ups close " + et(next.at, { weekday: "long", month: "long", day: "numeric" }) + ", at " + et(next.at, { hour: "numeric", minute: "2-digit" }).replace(":00", "") + " Eastern.";
      dates([[next.at, "Sign-ups close at " + clock(next.at)], [next.at + 43200, "Week 1 matches come out at " + clock(next.at + 43200) + ", then new ones every Monday"], [maps, "Week 1 fields are announced at " + clock(maps)], [first, "First match night"]]);
      var m = Math.floor((next.at - now) / 60); $("jn-d").textContent = Math.floor(m / 1440); $("jn-h").textContent = Math.floor(m / 60) % 24; $("jn-m").textContent = m % 60; $("jn-clock").hidden = false;
    }
    box.textContent = "";
    teams.forEach(function (t) {
      var c = el("a"), i = el("img"); c.href = "team.html?t=" + t.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); i.alt = "";
      logoTo(i, t.logo); c.append(i, el("span", "", t.name)); box.append(c);
    });
    if (open) for (var k = 0; k < Math.max(1, su.needed); k++) { var o = el("a", "open"); o.href = "mymatches.html"; o.append(el("i", "", "+"), el("span", "", "Your team")); box.append(o); }
  }
  var told = false; function tell() { if (told) return; told = true; if (window.BKSay) BKSay($("jn-count").textContent + ($("jn-need").textContent ? ". " + $("jn-need").textContent : "") + ". " + $("jn-note").textContent); }
  function load() { return fetch(API + "/web/schedule", { cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { skew = d.now - Date.now() / 1000; data = d; draw(); tell(); }).catch(function () { if (!data && Date.now() / 1000 > CLOSE) { shut(); $("jn-lead").textContent = "Start your team now so you're ready to play."; $("jn-count").textContent = "The league"; $("jn-note").textContent = "Follow the matches and results on the Schedule page."; } }).then(function () { document.querySelector(".jncard").classList.remove("wait"); }); }
  load(); setInterval(function () { if (data) draw(); }, 30000); setInterval(function () { if (!document.hidden) load(); }, 600000);
})();

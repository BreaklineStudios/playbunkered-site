/* Season wording that keeps itself right: the bar and news card on the home page, the season post on News, and the season step on League.
   Everything follows the league server's schedule, so moving a date in the game moves it here too. If the server can't be reached it goes
   by the date below and only says what is certain. Dates are shown in Eastern time. Elements to fill carry data-season="..." */
(function () {
  "use strict";
  var bar = document.querySelector("a.season"), spots = document.querySelectorAll("[data-season]"); if (!bar && !spots.length) return;
  var API = "https://api.playbunkered.com", CLOSE = 1800237600;   // Season 1: sign-ups close Sunday, January 17, 2027, 9 PM Eastern
  var HOUR = 3600, OPENING = 119 * HOUR, data = null, skew = 0, failed = false;   // sign-ups close Sunday 9 PM; the first match night is that Friday, 8 PM
  function et(t, o) { o.timeZone = "America/New_York"; return new Date(t * 1000).toLocaleString("en-US", o); }
  function day(t) { return et(t, { weekday: "long", month: "long", day: "numeric" }); }
  function date(t) { return et(t, { month: "long", day: "numeric" }); }
  function weekday(t) { return et(t, { weekday: "long" }); }
  function clock(t) { return et(t, { hour: "numeric", minute: "2-digit" }).replace(":00", "") + " Eastern"; }
  function same(a, b) { return et(a, { dateStyle: "short" }) === et(b, { dateStyle: "short" }); }
  function count(n) { return ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"][n] || String(n); }
  function teams(n) { return count(n) + (n === 1 ? " team" : " teams"); }

  // Where the season stands: open, short (closed without enough teams), wait (schedule still to come), out (week 1 is out), on, playoffs, done, none, or unknown (no server, sign-ups over).
  function stand(d, now) {
    var s = { close: CLOSE, name: "Season 1", inaugural: true, first: 0, next: null, now: now }, su = d && d.signups;
    if (d) {
      if (d.state === "none") { s.at = "none"; return s; }
      if (!/inaugural/i.test(d.season_name)) { s.name = d.season_name || "The season"; s.inaugural = false; }
      s.champion = (d.playoffs && d.playoffs.champion) || "";
      if (d.state === "done") { s.at = "done"; return s; }
      (d.countdown || []).forEach(function (c) {   // the server's own dates, from whichever is still ahead
        if (su && c.what === "signups_close") s.close = c.at; else if (su && c.what === "schedule" && c.at - 12 * HOUR < now) s.close = c.at - 12 * HOUR;
      });
      d.matches.forEach(function (m) { if (!s.first || m.time < s.first) s.first = m.time; if (!m.result && m.time > now && (!s.next || m.time < s.next.time)) s.next = m; });
      if (su) { s.have = su.teams.length; s.needed = su.needed; s.min = d.min_teams; }
    }
    s.opening = s.first || s.close + OPENING;
    s.release = su ? s.close + 12 * HOUR : d ? d.next_release : 0;
    s.at = now < s.close && (!d || su) ? "open" : !d ? "unknown" : su ? (su.needed ? "short" : "wait") : !s.first ? "wait" : now < s.first ? "out" : d.state === "playoffs" ? "playoffs" : "on";
    s.starts = s.at === "wait" && (!su || now >= s.opening) ? "is coming" : same(s.opening, now) ? "starts tonight" : "starts ";   // "starts " wants a date after it
    return s;
  }
  function starts(s, name, how) { return name + " " + s.starts + (s.starts === "starts " ? how(s.opening) : ""); }
  function release(s) { return s.release > s.now ? "Week 1 schedule comes out " + weekday(s.release) + " at " + clock(s.release) : "The Week 1 schedule is on its way"; }
  function closing(s) { return same(s.close, s.now) ? "tonight at " + clock(s.close) : day(s.close); }
  function nextMatch(s) { return s.next ? "Next match " + (same(s.next.time, s.now) ? "tonight" : day(s.next.time)) + " at " + clock(s.next.time) : ""; }

  function barWords(s) {   // [big line, small line, link], or null for no bar
    switch (s.at) {
      case "none": return null;
      case "done": return [s.champion ? s.champion + " are the champions" : s.name + " is finished", "Thanks to every team that played", "See the results"];
      case "open": return [starts(s, s.name, day), "Team sign-ups close " + closing(s), "Join the season"];
      case "unknown": return [s.name + " of the BUNKERED league", "Matches, results and standings", "See the schedule"];
      case "short": return [s.name + " sign-ups are closed", "News on the start date is coming", "See the teams"];
      case "wait": return [starts(s, s.name, day), release(s), s.have ? "See the teams" : "See the schedule"];
      case "out": return [starts(s, s.name, day), same(s.first, s.now) ? "First match at " + clock(s.first) : "The Week 1 schedule is out", "See the matches"];
      default: return [s.at === "playoffs" ? s.name + " playoffs" : s.name + " is under way", nextMatch(s) || "Results and standings", "See the schedule"];
    }
  }
  // The news card and the news post are about the first season only. Once another season is on, that one is history.
  function firstSeason(s) { return s.inaugural && s.at !== "none" ? s : { at: "past" }; }
  function cardTitle(s) {
    s = firstSeason(s); var name = "The first season";
    return s.at === "past" ? name + " is finished" : s.at === "done" ? (s.champion ? s.champion + " win the first season" : name + " is finished") : s.at === "on" ? name + " is under way" : s.at === "playoffs" ? name + " reaches the playoffs"
      : s.at === "short" ? "First season sign-ups are closed" : s.at === "unknown" ? "The first BUNKERED season" : starts(s, name, date);
  }
  function cardText(s) {
    s = firstSeason(s);
    switch (s.at) {
      case "open": return (s.have == null ? "" : s.needed ? teams(s.have) + (s.have === 1 ? " is" : " are") + " in and we need " + count(s.needed).toLowerCase() + " more. " : teams(s.have) + " are in and there's room for more. ") + (s.have == null ? "Team sign-ups" : "Sign-ups") + " close " + closing(s) + ".";
      case "short": return teams(s.have) + " signed up. News on the start date is coming.";
      case "wait": return (s.have ? teams(s.have) + " are in. " : "") + release(s) + ".";
      case "out": return same(s.first, s.now) ? "First match at " + clock(s.first) + "." : "The Week 1 schedule is out.";
      case "on": case "playoffs": return (nextMatch(s) || "Results and standings are on the Schedule page") + ".";
      default: return "Matches, results and standings are on the Schedule page.";
    }
  }
  var REF = " Matches are played on the league server with a referee.";
  var fill = {
    "card-title": cardTitle, "card-text": cardText,
    "feature": function (s) { return s.at === "none" ? "Then take on the league." : s.at === "done" ? s.name + " is finished." : s.at === "short" || s.at === "unknown" ? "Then take on the league." : s.at === "playoffs" ? s.name + " is in the playoffs." : s.at === "on" ? s.name + " is under way." : starts(s, s.name, date) + "."; },
    "step-title": function (s) { return s.at === "open" ? "Sign up for the season" : s.at === "short" || s.at === "wait" || s.at === "out" ? "Get ready for the season" : s.at === "none" || s.at === "done" ? "Watch for the next season" : "Follow the season"; },
    "step-text": function (s) {
      switch (s.at) {
        case "open": return starts(s, s.name, day) + ". Team owners sign up on My matches, and sign-ups close " + closing(s) + ". You need at least five players." + REF;
        case "short": return "Sign-ups for " + s.name + " are closed, and news on the start date is coming." + REF;
        case "wait": return starts(s, s.name, day) + ". " + release(s) + "." + REF;
        case "out": return starts(s, s.name, day) + ". The Week 1 matches are on the Schedule page." + REF;
        case "on": case "playoffs": return (s.at === "on" ? s.name + " is under way." : s.name + " is in the playoffs.") + " Matches, results and standings are on the Schedule page." + REF;
        case "done": return (s.champion ? s.champion + " won " + s.name + "." : s.name + " is finished.") + " When the next season opens, team owners sign up on My matches.";
        case "none": return "No season is open right now. When one opens, team owners sign up on My matches." + REF;
        default: return "Matches, results and standings are on the Schedule page." + REF;
      }
    },
    "post-title": function (s) { return cardTitle(s) + (s.inaugural && s.at === "open" && s.needed ? ", and we need " + count(s.needed).toLowerCase() + (s.needed === 1 ? " more team" : " more teams") : ""); },
    "post-when": function (s) {   // null = leave the post as it was written, which is right for as long as the first night is January 22
      var ahead = s.inaugural && (s.at === "open" || s.at === "wait" || s.at === "out");
      if (!ahead) return "The BPBL Inaugural Season is the first season of the BUNKERED league.";
      return s.starts === "is coming" ? "The BPBL Inaugural Season is coming." : date(s.opening) === "January 22" ? null : "The BPBL Inaugural Season opens on " + day(s.opening) + ", at " + clock(s.opening) + ".";
    },
    "post-teams": function (s) { return s.at !== "open" || !s.inaugural ? "Sign-ups are now closed." : s.have == null ? "We need at least six teams to start. More than six is welcome." : s.needed ? teams(s.have) + (s.have === 1 ? " is" : " are") + " signed up, and we need at least " + count(s.min).toLowerCase() + " to start. More than " + count(s.min).toLowerCase() + " is welcome." : teams(s.have) + " are signed up, enough to start. More are welcome until sign-ups close."; }
  };
  function draw() {
    var s = stand(data, Date.now() / 1000 + skew), w;
    if (bar) { w = barWords(s); bar.hidden = !w; bar.setAttribute("href", s.at === "open" ? "join.html" : "schedule.html"); if (w) { var link = bar.querySelector("i"); bar.querySelector("b").textContent = w[0]; link.textContent = w[2]; link.parentNode.firstChild.nodeValue = w[1]; } }
    if (!data && !failed && s.at === "open") return;   // the page's own text is right until the server answers, so nothing flickers
    Array.prototype.forEach.call(spots, function (e) {
      var k = e.getAttribute("data-season"); if (k === "post-join") { e.hidden = s.at !== "open" || !s.inaugural; return; }
      var t = fill[k] && fill[k](s); if (e.was == null) e.was = e.textContent; t = t == null ? e.was : t; if (e.textContent !== t) e.textContent = t;
    });
  }
  function load() {
    fetch(API + "/web/schedule", { cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) { skew = d.now - Date.now() / 1000; data = d; draw(); }).catch(function () { failed = true; draw(); });
  }
  draw(); load(); setInterval(draw, 30000); setInterval(function () { if (!document.hidden) load(); }, 600000);
})();

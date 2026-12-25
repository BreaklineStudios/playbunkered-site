/* Season bar on the home page. The wording follows the league server's schedule, so moving a date in the game moves it here too.
   If the server can't be reached it goes by the dates below and only says what is certain. All dates are shown in Eastern time. */
(function () {
  "use strict";
  var bar = document.querySelector("a.season"); if (!bar) return;
  var API = "https://api.playbunkered.com", CLOSE = 1800237600;   // Season 1: sign-ups close Sunday, January 17, 2027, 9 PM Eastern
  var HOUR = 3600, OPENING = 119 * HOUR, data = null, skew = 0;   // sign-ups close Sunday 9 PM; the first match night is that Friday, 8 PM
  function et(t, o) { o.timeZone = "America/New_York"; return new Date(t * 1000).toLocaleString("en-US", o); }
  function day(t) { return et(t, { weekday: "long", month: "long", day: "numeric" }); }
  function weekday(t) { return et(t, { weekday: "long" }); }
  function clock(t) { return et(t, { hour: "numeric", minute: "2-digit" }).replace(":00", "") + " Eastern"; }
  function same(a, b) { return et(a, { dateStyle: "short" }) === et(b, { dateStyle: "short" }); }

  function words(d, now) {   // [big line, small line, link], or null when there is no season
    var close = CLOSE, name = "Season 1", first = 0, next = null, su = d && d.signups;
    if (d) {
      if (d.state === "none") return null;
      if (!/inaugural/i.test(d.season_name)) name = d.season_name || "The season";
      if (d.state === "done") return [d.playoffs && d.playoffs.champion ? d.playoffs.champion + " are the champions" : name + " is finished", "Thanks to every team that played", "See the results"];
      (d.countdown || []).forEach(function (c) {   // the server's own dates, from whichever is still ahead
        if (su && c.what === "signups_close") close = c.at; else if (su && c.what === "schedule" && c.at - 12 * HOUR < now) close = c.at - 12 * HOUR;
      });
      d.matches.forEach(function (m) { if (!first || m.time < first) first = m.time; if (!m.result && m.time > now && (!next || m.time < next.time)) next = m; });
    }
    var opening = first || close + OPENING, starts = name + (same(opening, now) ? " starts tonight" : " starts " + day(opening));
    if (now < close && (!d || su)) return [starts, "Team sign-ups close " + (same(close, now) ? "tonight at " + clock(close) : day(close)), "See the schedule"];
    if (!d) return [name + " of the BUNKERED league", "Matches, results and standings", "See the schedule"];
    if (su) {
      if (su.needed) return [name + " sign-ups are closed", "News on the start date is coming", "See the teams"];
      return [now < opening ? starts : name + " is coming", now < close + 12 * HOUR ? "Week 1 schedule comes out " + weekday(close + 12 * HOUR) + " at " + clock(close + 12 * HOUR) : "The Week 1 schedule is on its way", "See the teams"];
    }
    if (!first) return [name + " is coming", d.next_release > now ? "Week 1 schedule comes out " + weekday(d.next_release) + " at " + clock(d.next_release) : "The Week 1 schedule is on its way", "See the schedule"];
    if (now < first) return [starts, same(first, now) ? "First match at " + clock(first) : "The Week 1 schedule is out", "See the matches"];
    return [d.state === "playoffs" ? name + " playoffs" : name + " is under way", next ? "Next match " + (same(next.time, now) ? "tonight" : day(next.time)) + " at " + clock(next.time) : "Results and standings", "See the schedule"];
  }
  function draw() {
    var w = words(data, Date.now() / 1000 + skew); bar.hidden = !w; if (!w) return;
    var link = bar.querySelector("i"); bar.querySelector("b").textContent = w[0]; link.textContent = w[2]; link.parentNode.firstChild.nodeValue = w[1];
  }
  function load() {
    fetch(API + "/web/schedule", { cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) { skew = d.now - Date.now() / 1000; data = d; draw(); }).catch(function () {});
  }
  draw(); load(); setInterval(draw, 30000); setInterval(function () { if (!document.hidden) load(); }, 600000);
})();

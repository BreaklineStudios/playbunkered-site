/* My matches: season sign-up and moving a match. Every rule lives on the league server; this page only asks and shows the answer. Names are always inserted as text. */
(function () {
  "use strict";
  var API = "https://api.playbunkered.com", LOGO = "https://servers.breaklinegaming.com/v1/teams/logo/", FIELDS = window.BKFields || {}, box = document.getElementById("mm-body"), msg = document.getElementById("mm-msg"), busy = false;
  if (!box) return;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function add(p) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) p.append(arguments[i]); return p; }
  function say(text, bad) { msg.textContent = text || ""; msg.className = "mtmsg" + (bad ? " bad" : ""); msg.hidden = !text; if (text) msg.scrollIntoView({ block: "nearest" }); }
  function button(text, cls, fn) { var b = el("button", "btn small" + (cls ? " " + cls : ""), text); b.type = "button"; b.onclick = fn; return b; }
  function link(text, href, cls) { var a = el("a", "btn small" + (cls ? " " + cls : ""), text); a.href = href; return a; }
  function card(title, note) { return add(el("div", "card tbox"), el("div", "eyebrow", title), note ? el("p", "tmute", note) : null); }
  function badge(t, size) { var i = el("img", size ? "mtlogo" : "tlogo"); i.alt = ""; if (!size) i.width = i.height = 30; i.src = /^[0-9a-f]{16}$/.test(t.logo || "") ? LOGO + t.logo + ".png" : "img/icon_small.png"; i.onerror = function () { i.onerror = null; i.src = "img/icon_small.png"; }; return i; }
  function when(t) { return new Date(t * 1000).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }); }
  function day(t) { return new Date(t * 1000).toLocaleString("en-US", { month: "short", day: "numeric" }); }
  function zone() { var p = new Intl.DateTimeFormat("en-US", { timeZoneName: "long" }).formatToParts(new Date()).filter(function (x) { return x.type === "timeZoneName"; })[0]; return p ? p.value : "your local time"; }
  function field(m) { return m.map ? (FIELDS[m.map] || m.map) : "Field announced " + day(m.announce_at); }

  function call(action, data, done) {
    if (busy) return; busy = true; say("Saving.");
    fetch(API + "/web/season/" + action, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
      .then(function (r) { if (r.status === 401) { location.href = "signin.html"; throw 0; } return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }); })
      .then(function (x) {
        busy = false; if (x.ok) { draw(x.j); say(done); return; }
        say(x.j.error || "That did not work. Please try again.", true);
        if (x.status === 409) load(true);   // the page was out of date: show how things stand now, and keep the message
      }).catch(function (e) { busy = false; if (e !== 0) say("We could not confirm that. Reload the page to check before trying again.", true); });
  }
  function dialog(title, parts, yes, fn, danger) {
    var d = el("dialog", "mtdialog"); add(d, el("h3", "", title)); parts.forEach(function (p) { add(d, p); });
    add(d, add(el("div", "mtrow"), button(yes, danger ? "danger" : "primary", function () { d.close(); fn(); }), button("Cancel", "", function () { d.close(); })));
    d.onclose = function () { d.remove(); }; document.body.append(d); d.showModal();
  }

  function signup(v) {
    var su = v.signups, t = v.team, c = card("Season sign-up", su.needed ? su.count + " teams are in. " + su.needed + " more needed to start." : su.count + " teams are in, enough to start."), owner = t.role === "owner";
    add(c, el("h2", "", su.you_in ? t.name + " is in" : "Sign up " + t.name));
    if (su.you_in) { add(c, el("p", "tmute", "Your matches show up here once the league closes sign-ups and makes the schedule.")); if (owner) add(c, button("Pull out of the season", "danger", function () {
      dialog("Pull " + t.name + " out?", [el("p", "", "You can sign up again while sign-ups are open.")], "Pull out", function () { call("signup", { on: false }, t.name + " is out of the season."); }, true); })); }
    else if (!owner) add(c, el("p", "tmute", "Only your team's owner can sign the team up."));
    else if (t.roster < v.roster_needed) add(c, el("p", "tmute", "Your team needs " + v.roster_needed + " players to sign up. You have " + t.roster + "."), link("Invite players", "myteam.html"));
    else add(c, button("Sign up team", "primary", function () { call("signup", { on: true }, t.name + " is signed up for the season."); }));
    return c;
  }
  function ask(m, v) {
    var s = el("select"), l = add(el("label", "mtfield"), el("span", "", "New time"), s);
    v.open_times.forEach(function (t) { var o = el("option", "", when(t)); o.value = t; add(s, o); });
    dialog("Move the match with " + m.them.name, [el("p", "", "It is set for " + when(m.time) + ". The other team accepts or declines, then league staff give the final OK."), l,
      m.move ? el("p", "", m.move.yours ? "This replaces your earlier request." : "This replaces their request.") : null].filter(Boolean),
      "Send request", function () { call("move", { match: m.id, seen: m.seen, time: Number(s.value) }, "Request sent to " + m.them.name + "."); });
  }
  function match(m, v, big) {
    var r = m.result, c = el("div", "mmrow" + (big ? " big card tbox" : "")), side = el("div", "mmside"), name = m.them.name === "TBD" ? "To be decided" : m.them.name, info = el("div", "grow"), mv = m.move, note;
    if (big) add(info, el("div", "eyebrow", "Next match"));
    add(info, el(big ? "h2" : "b", "", (m.stage === "regular" ? "" : m.stage === "final" ? "Final: " : m.stage === "tiebreak" ? "Tiebreak: " : "Semi-final: ") + "vs " + name), el("div", "tmute", when(m.time) + ", " + field(m)));
    if (r) add(side, el("span", "mmres " + (r.won ? "won" : "lost"), (r.won ? "Won" : "Lost") + (r.forfeit ? " by forfeit" : " " + r.score[0] + " - " + r.score[1])));
    else if (m.can_move && v.open_times.length && !(mv && mv.you_answer)) add(side, button(mv && mv.yours ? "Change request" : "Ask to move", "", function () { ask(m, v); }));
    add(c, badge(m.them, big), info, side);
    if (mv && !r) {
      note = el("div", "mmnote"); add(c, note);
      if (mv.state === "agreed") add(note, el("span", "grow", "Both teams agreed to " + when(mv.time) + ". Waiting for league staff."));
      else if (mv.yours) add(note, el("span", "grow", "You asked to move this to " + when(mv.time) + ". Waiting for " + name + "."));
      else { add(note, el("span", "grow", name + " asked to move this to " + when(mv.time) + "."));
        if (mv.you_answer) add(note, button("Accept", "primary", function () { call("answer", { match: m.id, seen: m.seen, on: true }, "Accepted. League staff give the final OK."); }), button("Decline", "", function () { call("answer", { match: m.id, seen: m.seen, on: false }, "Declined. The match stays at its time."); }));
        else add(note, el("small", "tmute", "Your owner or captain can answer.")); }
    } else if (!r && m.can_move && big) add(c, el("p", "tiny mmwide", "Moves for this match close " + when(m.deadline) + "."));
    return c;
  }
  function draw(v) {
    box.textContent = ""; box.hidden = false; var t = v.team;
    if (!t) { add(box, add(card("My matches", "You need a team to play in the season."), link("Start or join a team", "myteam.html", "primary"))); return; }
    add(box, add(el("div", "plhero"), badge(t, true), add(el("div", "grow"), el("div", "eyebrow", v.season_name || "The league"), el("h1", "", t.name)), link("Manage team", "myteam.html")));
    if (v.signups) { add(box, signup(v)); return; }
    if (!v.matches.length) { add(box, card("Season", v.state === "none" ? "No season is open right now." : "Your team is not in this season.")); return; }
    var left = v.matches.filter(function (m) { return !m.result; }), past = v.matches.filter(function (m) { return m.result; }).reverse(), next = left.shift(), won = past.filter(function (m) { return m.result.won; }).length;
    add(box, el("p", "tmute", "Record: " + won + " - " + (past.length - won) + ". Times are shown in " + zone() + "."));
    if (t.forfeits) add(box, el("p", "mmwarn", "Forfeited matches: " + t.forfeits + ". At " + t.forfeit_limit + " your team is out of the season."));
    if (next) add(box, match(next, v, true));
    [["Coming up", left], ["Played", past]].forEach(function (g) { if (!g[1].length) return; var c = card(g[0]); g[1].forEach(function (m) { add(c, match(m, v)); }); add(box, c); });
    add(box, el("p", "tiny", (t.can_manage ? "" : "Only your team's owner or captain can move a match. ") + "To forfeit a match, use the League page in the game."));
  }
  function load(quiet) {
    fetch(API + "/web/season", { credentials: "include", cache: "no-store" }).then(function (r) {
      if (r.status === 401) { say(""); box.hidden = false; box.textContent = ""; add(box, add(card("My matches", "Sign in to see your team's matches, sign up for the season or move a match."), link("Sign in", "signin.html", "primary"))); return null; }
      return r.json().then(function (j) { if (!r.ok) { if (!quiet) say(j.error || "Your matches could not be loaded.", true); return null; } return j; });
    }).then(function (j) { if (j) { if (!quiet) say(""); draw(j); } }).catch(function () { if (!quiet) say("Your matches could not be loaded. Please try again in a moment.", true); });
  }
  load();
})();

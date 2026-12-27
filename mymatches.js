/* My matches: season sign-up and moving a match. Every rule lives on the league server; this page only asks and shows the answer. Names are always inserted as text. */
(function () {
  "use strict";
  var API = "https://api.playbunkered.com", LOGO = "https://servers.breaklinegaming.com/v1/teams/logo/", FIELDS = window.BKFields || {}, box = document.getElementById("mm-body"), msg = document.getElementById("mm-msg"), busy = false;
  if (!box) return;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function add(p) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) p.append(arguments[i]); return p; }
  var fade = 0;
  function say(text, bad) { clearTimeout(fade); if (text && !bad && text !== "Saving.") fade = setTimeout(function () { msg.hidden = true; }, 6000); msg.textContent = text || ""; msg.className = "mtmsg" + (bad ? " bad" : ""); msg.hidden = !text; if (text) msg.scrollIntoView({ block: "nearest" }); }
  function button(text, cls, fn) { var b = el("button", "btn small" + (cls ? " " + cls : ""), text); b.type = "button"; b.onclick = fn; return b; }
  function link(text, href, cls) { var a = el("a", "btn small" + (cls ? " " + cls : ""), text); a.href = href; return a; }
  function clock(t) { return new Date(t * 1000).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }); }
  function card(title, note) { return add(el("div", "card tbox"), el("div", "eyebrow", title), note ? el("p", "tmute", note) : null); }
  // The hourly job keeps a small copy of each team logo here; until it has one, the full logo comes from the game server.
  function logoTo(i, id) { var to = /^[0-9a-f]{16}$/.test(id || "") ? ["img/teams/" + id + ".webp", LOGO + id + ".png", "img/icon_small.png"] : ["img/icon_small.png"]; i.onerror = function () { if (to.length) i.src = to.shift(); }; i.src = to.shift(); }
  function badge(t, size) { var i = el("img", size ? "mtlogo" : "tlogo"); i.alt = ""; if (!size) i.width = i.height = 30; logoTo(i, t.logo); return i; }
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
      dialog("Pull " + t.name + " out?", [el("p", "", su.closed ? "Sign-ups are closed, so you cannot sign up again this season." : "You can sign up again while sign-ups are open.")], "Pull out", function () { call("signup", { on: false }, t.name + " is out of the season."); }, true); })); }
    else if (su.closed) add(c, el("p", "tmute", "Sign-ups are closed for this season."));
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
  // ---- match chat. One chat open at a time; its box is kept while the page redraws, so nothing half-typed is lost.
  var chat = null;
  function post(action, data) {
    return fetch(API + "/web/chat/" + action, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
      .then(function (r) { if (r.status === 401) { location.href = "signin.html"; throw 0; } return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || "That did not work. Please try again."); return j; }); });
  }
  function toggleChat(m) {
    if (chat && chat.id === m.id) { closeChat(); return; }
    closeChat(true);
    var c = chat = { id: m.id, box: el("div", "mmchat"), list: el("div", "mmlist"), foot: el("div"), note: el("p", "tiny"), last: null, busy: false };
    c.list.setAttribute("role", "log"); c.list.tabIndex = 0; c.note.setAttribute("role", "status");
    add(c.box, el("p", "tiny", "Only the owners and captains of both teams are in this chat. League staff can read it if there's a problem. Messages are kept for up to 30 days."), c.list, c.foot, c.note);
    add(c.list, el("p", "tmute", "Loading messages.")); draw(view); m.chat.unread = 0; talk(c, "open", {});
    c.timer = setInterval(function () { if (!document.hidden && !c.busy) talk(c, "open", {}, true); }, 10000);
  }
  function closeChat(quiet) { if (!chat) return; clearInterval(chat.timer); chat = null; if (!quiet) draw(view); }
  function talk(c, action, data, quiet) {
    data.match = c.id; if (!quiet) c.note.textContent = ""; c.busy = true;
    return post(action, data).then(function (v) { c.busy = false; if (c === chat) { showChat(c, v); if (quiet !== "keep") c.note.className = "tiny"; } return true; })
      .catch(function (e) { c.busy = false; if (e !== 0 && c === chat && !quiet) { c.note.className = "tiny bad"; c.note.textContent = e instanceof TypeError ? "We could not reach the server. Check the chat before sending again." : e.message; } return false; });
  }
  function eventText(m) {
    var who = m.us ? "Your team" : m.team, t = when(m.when);
    return m.event === "asked" ? who + " asked to move the match to " + t + "." : m.event === "agreed" ? who + " accepted " + t + ". Waiting for league staff." : m.event === "declined" ? who + " declined the move to " + t + "." : m.event === "moved" ? "League staff moved the match to " + t + "." : "League staff turned down the move to " + t + ".";
  }
  function showChat(c, v) {
    var same = JSON.stringify(v); if (same === c.last) return;
    var events = v.messages.filter(function (m) { return m.event; }).length, low = c.list.scrollHeight - c.list.scrollTop - c.list.clientHeight < 40, first = c.last === null; c.last = same;
    if (!first && events !== c.events) load(true);   // someone answered a move: bring the match above up to date
    c.events = events; c.list.textContent = ""; c.list.hidden = v.age !== "ok";
    if (!v.messages.length) add(c.list, el("p", "tmute", "No messages yet. Say hello to " + v.them + "."));
    v.messages.forEach(function (m) {
      if (m.hidden) { add(c.list, add(el("div", "mmsay hid"), el("span", "tmute", "Message from a player you blocked. "), button("Unblock", "mini", function () { talk(c, "unblock", { message: m.id }); }))); return; }
      if (m.event) { add(c.list, el("div", "mmevent", eventText(m))); return; }
      var head = add(el("div", "mmwho"), el("b", "", m.mine ? "You" : m.name), el("span", "tmute", (m.mine ? "" : m.team + ", ") + clock(m.time)));
      if (!m.mine) add(head, button("Report", "mini", function () { report(c, m); }), button("Block", "mini", function () {
        dialog("Block " + m.name + "?", [el("p", "", "You stop seeing each other's messages, here and in the game. You can unblock them here or in the game's social panel.")], "Block player", function () { talk(c, "block", { message: m.id }); }, true); }));
      add(c.list, add(el("div", "mmsay" + (m.us ? " us" : "")), head, el("p", "", m.text)));
    });
    if (first || low) c.list.scrollTop = c.list.scrollHeight;
    var kind = v.age !== "ok" ? v.age : !v.open ? "closed" : v.muted_until ? "muted" : "write"; if (kind === c.kind) return; c.kind = kind; c.foot.textContent = "";
    if (kind === "under13") add(c.foot, el("p", "", "Messages are for players 13 and older."));
    else if (kind === "closed") add(c.foot, el("p", "tmute", "This match is finished, so its chat is closed."));
    else if (kind === "muted") add(c.foot, el("p", "tmute", "Your messages are paused until " + day(v.muted_until) + " after a report."));
    else if (kind === "needed") age(c); else write(c);
  }
  function age(c) {
    var mo = el("select"), yr = el("select"), now = new Date().getFullYear(), i;
    add(mo, new Option("Month", "")); add(yr, new Option("Year", ""));
    for (i = 1; i <= 12; i++) add(mo, new Option(new Date(2000, i - 1, 1).toLocaleString("en-US", { month: "long" }), i)); for (i = now; i >= now - 100; i--) add(yr, new Option(i, i));
    var f = el("form", "mtform"), b = el("button", "btn small primary", "Continue"); b.type = "submit";
    f.onsubmit = function (e) { e.preventDefault(); if (!mo.value || !yr.value) { c.note.textContent = "Pick your birth month and year."; return; } talk(c, "age", { month: Number(mo.value), year: Number(yr.value) }); };
    add(c.foot, el("p", "", "Messages are for players 13 and older. When were you born? You answer this once, for the game and the website. We keep only the result, not the date."),
      add(f, add(el("label", "mtfield"), el("span", "", "Month"), mo), add(el("label", "mtfield"), el("span", "", "Year"), yr), b));
  }
  function write(c) {
    var f = el("form", "mmwrite"), t = el("textarea"), b = el("button", "btn small primary", "Send"); b.type = "submit"; t.maxLength = 300; t.rows = 2; t.placeholder = "Type a message"; t.setAttribute("aria-label", "Message");
    t.onkeydown = function (e) { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); f.requestSubmit(); } };
    f.onsubmit = function (e) { e.preventDefault(); var text = t.value.trim(); if (!text || b.disabled) return; b.disabled = true; talk(c, "send", { text: text }).then(function (ok) { b.disabled = false; if (ok) { if (t.value.trim() === text) t.value = ""; c.list.scrollTop = c.list.scrollHeight; } t.focus(); }); };
    add(c.foot, add(f, t, b));
  }
  function report(c, m) {
    var why = el("textarea"); why.rows = 3; why.maxLength = 180;
    dialog("Report " + m.name + "?", [el("p", "", "We send this message and the latest messages in the chat to the league owner."), add(el("label", "mtfield"), el("span", "", "What is wrong?"), why)], "Send report", function () {
      talk(c, "report", { message: m.id, reason: why.value.trim() }).then(function (ok) { if (ok) c.note.textContent = "Report sent. Thank you."; }); }, true);
  }
  function match(m, v, big) {
    var r = m.result, c = el("div", "mmrow" + (big ? " big card tbox" : "")), side = el("div", "mmside"), name = m.them.name === "TBD" ? "To be decided" : m.them.name, info = el("div", "grow"), mv = m.move, note;
    if (big) add(info, el("div", "eyebrow", "Next match"));
    add(info, el(big ? "h2" : "b", "", (m.stage === "regular" ? "" : m.stage === "final" ? "Final, game " + m.game + ": " : m.stage === "tiebreak" ? "Tiebreak: " : "Semi-final, game " + m.game + ": ") + "vs " + name), el("div", "tmute", when(m.time) + ", " + field(m) + (m.if_needed ? ". Only played if needed" : "")));
    if (r) add(side, el("span", "mmres " + (r.won ? "won" : "lost"), (r.won ? "Won" : "Lost") + (r.forfeit ? " by forfeit" : " " + r.score[0] + " - " + r.score[1])));
    else if (m.can_move && v.open_times.length && !(mv && mv.you_answer)) add(side, button(mv && mv.yours ? "Change request" : "Ask to move", "", function () { ask(m, v); }));
    if (m.chat) { var cb = button((chat && chat.id === m.id ? "Close chat" : "Chat") + (m.chat.unread && !(chat && chat.id === m.id) ? " (" + m.chat.unread + " new)" : ""), m.chat.unread ? "primary" : "", function () { toggleChat(m); }); cb.setAttribute("aria-expanded", String(!!(chat && chat.id === m.id))); add(side, cb); }
    add(c, badge(m.them, big), info, side);
    if (mv && !r) {
      note = el("div", "mmnote"); add(c, note);
      if (mv.state === "agreed") add(note, el("span", "grow", "Both teams agreed to " + when(mv.time) + ". Waiting for league staff."));
      else if (mv.yours) add(note, el("span", "grow", "You asked to move this to " + when(mv.time) + ". Waiting for " + name + "."));
      else { add(note, el("span", "grow", name + " asked to move this to " + when(mv.time) + "."));
        if (mv.you_answer) add(note, button("Accept", "primary", function () { call("answer", { match: m.id, seen: m.seen, on: true }, "Accepted. League staff give the final OK."); }), button("Decline", "", function () { call("answer", { match: m.id, seen: m.seen, on: false }, "Declined. The match stays at its time."); }));
        else add(note, el("small", "tmute", "Your owner or captain can answer.")); }
    } else if (!r && m.can_move && big) add(c, el("p", "tiny mmwide", "Moves for this match close " + when(m.deadline) + "."));
    if (chat && chat.id === m.id) add(c, chat.box);
    return c;
  }
  var view = null;
  function draw(v) {
    var focus = chat && chat.box.contains(document.activeElement) ? document.activeElement : null, at = chat ? chat.list.scrollTop : 0; view = v; paint(v);
    if (chat && !v.matches.some(function (m) { return m.id === chat.id && m.chat; })) closeChat(true);
    if (chat) chat.list.scrollTop = at; if (focus) focus.focus();
  }
  function paint(v) {
    box.textContent = ""; box.hidden = false; var t = v.team;
    if (!t) { add(box, add(card("My matches", "You need a team to play in the season."), link("Start or join a team", "myteam.html", "primary"))); return; }
    var own = document.getElementById("mm-h"); if (own) own.remove();   // the team name is the heading now
    add(box, add(el("div", "plhero"), badge(t, true), add(el("div", "grow"), el("div", "eyebrow", v.season_name || "The league"), el("h1", "", t.name)), link("Manage team", "myteam.html")));
    if (v.signups) { add(box, signup(v)); return; }
    if (!v.matches.length) { add(box, card("Season", v.state === "none" ? "No season is open right now." : v.in_season === false ? "Your team is not in this season." : v.next_release ? "Your first match isn't out yet. Each week comes out Monday at 9 AM Eastern. The next one is " + when(v.next_release) + " your time." : "You have no matches yet.")); return; }
    var left = v.matches.filter(function (m) { return !m.result; }), past = v.matches.filter(function (m) { return m.result; }).reverse(), next = left.shift(), won = past.filter(function (m) { return m.result.won; }).length;
    add(box, el("p", "tmute", "Record: " + won + " - " + (past.length - won) + ". Times are shown in " + zone() + "."));
    if (t.forfeits) add(box, el("p", "mmwarn", "Forfeited matches: " + t.forfeits + ". At " + t.forfeit_limit + " your team is out of the season."));
    if (next) add(box, match(next, v, true));
    else if (v.next_release) add(box, card("Next match", "Your next match isn't out yet. Each week comes out Monday at 9 AM Eastern. The next one is " + when(v.next_release) + " your time."));
    [["Coming up", left], ["Played", past]].forEach(function (g) { if (!g[1].length) return; var c = card(g[0]); g[1].forEach(function (m) { add(c, match(m, v)); }); add(box, c); });
    if (next && v.next_release) add(box, el("p", "tmute", "The next matches come out " + when(v.next_release) + "."));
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

/* Admin panel: Website, News, Players, Reports and System. Uses the helpers of admin.js (window.BKAdmin). The server decides who may do what on every request;
   a tab only appears once the server has answered for it. */
(function () {
  "use strict";
  var K = window.BKAdmin, API = "https://api.playbunkered.com"; if (!K) return;
  var el = K.el, add = K.add, card = K.card, line = K.line, button = K.button, sure = K.sure, say = K.say, when = K.when, box = function (n) { return document.getElementById("ad-" + n); }, busy = false, state = null, editing = null, found = null;
  var BUILT = []; try { BUILT = JSON.parse(box("news").dataset.posts); } catch (e) {}
  function get(p) { return fetch(API + p, { credentials: "include", cache: "no-store" }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }); }); }
  function put(act, data, done, then) {
    if (busy) return; busy = true; say("Saving.");
    fetch(API + "/web/admin/site/" + act, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }).then(K.read).then(function (x) {
      busy = false; if (!x.ok) { say(x.j.error || "That did not work. Please try again.", true); if (x.status === 409) load(); return; }
      (then || draw)(x.j); say(done); if (window.BKSay) BKSay(done);
    }).catch(function (e) { busy = false; if (e !== 0) say("We could not confirm that. Reload the page to check before trying again.", true); });
  }
  function field(label, input) { return add(el("label", "ap-f"), el("span", "", label), input); }
  function input(v, most, hint) { var i = el("input"); i.value = v || ""; i.maxLength = most; if (hint) i.placeholder = hint; return i; }
  function pick(options, v) { var s = el("select"); options.forEach(function (o) { var x = el("option", "", o[1]); x.value = o[0]; add(s, x); }); s.value = String(v); return s; }
  function list(c, rows, none) { if (!rows.length) add(c, el("p", "", none)); rows.forEach(function (r) { add(c, r); }); return c; }
  function logs(rows) { return rows.map(function (e) { return line(e.by + " " + e.what, when(e.time)); }); }

  // ---- Website
  var NAMES = [["signin", "Website sign-in", "Signing in with Epic. Staff can still get in"], ["ladder", "Player ladder", "The public ladder page"], ["find", "Find a team", "Players and teams looking for each other"], ["friends", "Friends and messages", "On the website only, not in the game"], ["discord", "Connect Discord", "The button on the dashboard"], ["matches", "Match pages", "Match details and match history"]];
  function website(j) {
    var t = box("website"), b = j.banner; t.textContent = ""; var c = card("Site banner", b ? "Up now" + (b.until ? ", until " + when(b.until) + "." : ", until you take it down.") : "One line across the top of every page, for news like a server restart or a sign-up deadline.");
    var text = input(b && b.text, 120, "Servers restart tonight at 9 PM Eastern."), kind = pick([["news", "News (blue)"], ["warn", "Warning (amber)"]], b ? b.kind : "news"), link = input(b && b.link, 120, "patchnotes.html"), hours = pick([[6, "6 hours"], [24, "1 day"], [168, "1 week"], [0, "I take it down"]], 24), show = el("div", "ap-ban");
    function face() { show.className = "ap-ban " + (kind.value === "warn" ? "warn" : ""); show.textContent = text.value || "Your message shows here."; if (link.value.trim()) add(show, el("u", "", "Read more")); } [text, kind, link].forEach(function (i) { i.addEventListener("input", face); }); face();
    var row = add(el("div", "ap-in"), button(b ? "Update it" : "Put it up", "primary", function () { put("banner", { text: text.value, kind: kind.value, link: link.value.trim(), hours: Number(hours.value) }, "The banner is up."); }), b ? button("Take it down", "danger", function () { put("banner", { on: false }, "The banner is down."); }) : null);
    add(t, add(c, field("Message", text), add(el("div", "ap-in"), field("Style", kind), field("Link (optional)", link), field("Take it down after", hours)), el("p", "ap-lab", "Preview"), show, row));
    if (!j.owner) return;
    var sw = card("Pages and features", "Switch something off if it breaks. Visitors see a short \"Back soon\" note instead."), de = card("Page details", "Leave a box empty to use what the page says now.");
    NAMES.forEach(function (n) {
      var on = j.off.indexOf(n[0]) < 0, s = el("button", "ap-sw"), l = line(n[1], n[2]); s.type = "button"; s.setAttribute("role", "switch"); s.setAttribute("aria-checked", String(on)); s.setAttribute("aria-label", n[1]);
      var go = function () { put("switch", { feature: n[0], on: !on }, n[1] + (on ? " is off." : " is on."), function (v) { draw(v); var again = box("website").querySelector('[aria-label="' + n[1] + '"]'); if (again) again.focus(); }); };
      s.onclick = function () { if (on) sure("Switch off " + n[1].toLowerCase() + "?", "Everyone sees a \"Back soon\" note until you switch it back on." + (n[0] === "signin" ? " Players who are already signed in stay signed in." : ""), "Switch off", go); else go(); }; add(sw, add(l, s));
    });
    var d = j.details, f = { tagline: input(d.tagline, 40, "Open alpha on PC"), headline: input(d.headline, 40, "Fight for every"), lead: el("textarea"), download: input(d.download, 30, "Download and play"), discord: input(d.discord, 80, "https://discord.gg/wav4fdtU4m") }; f.lead.rows = 3; f.lead.maxLength = 240; f.lead.value = d.lead || ""; f.lead.placeholder = "Fast 5v5 tournament paintball built around movement, positioning and teamwork.";
    add(de, field("Small line above the headline", f.tagline), field("Headline, before the word that changes", f.headline), field("Text under the headline", f.lead), field("Download button on the home page", f.download), field("Discord invite, on every page", f.discord));
    add(de, add(el("div", "ap-in"), button("Save changes", "primary", function () { var o = {}; Object.keys(f).forEach(function (k) { o[k] = f[k].value.trim(); }); put("details", o, "The page details are saved."); }), j.can_undo ? button("Undo last change", "", function () { put("details", { undo: true }, "The last change is undone."); }) : null)); add(t, add(el("div", "ap-two"), sw, de));
  }

  // ---- News
  var PICS = [["field", "Indoor field"], ["field2", "Indoor field, side view"], ["marker", "Marker, first person"], ["mask", "CRBN goggle"], ["loader", "CRBN loader"], ["christmas", "Christmas"], ["dashboard", "Player dashboard"], ["", "No picture"]];
  function local(t) { var d = new Date(t * 1000); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); }
  function news(j) {
    var t = box("news"), e = editing, now = Date.now() / 1000; t.textContent = ""; var c = card(e ? "Edit post" : "Write a post", e ? "Changes show as soon as you save." : "Shows first on the News page and the home page.");
    var title = input(e && e.title, 80, "What's the news?"), text = el("textarea"), tag = pick([["News", "News"], ["League", "League"], ["Update", "Update"], ["Guide", "Guide"]], e ? e.tag : "News"), pic = pick(PICS, e ? e.picture : "field"), later = e && e.state === "live" && e.at > now, wh = pick([["now", e && e.state === "live" && !later ? "Keep it up" : "Post now"], ["draft", "Save as a draft"], ["at", "Pick a time"]], e ? (later ? "at" : e.state === "live" ? "now" : "draft") : "now"), at = el("input"), pre = el("div", "ap-pre");
    text.rows = 9; text.maxLength = 5000; text.value = e ? e.text : ""; text.placeholder = "Write it here. Leave an empty line between paragraphs."; at.type = "datetime-local"; at.value = local(later ? e.at : now + 86400); var af = field("Goes up at (your time)", at); function face() { af.hidden = wh.value !== "at"; pre.textContent = ""; pre.append(el("h3", "", title.value || "Your title"), window.BKPost ? window.BKPost(text.value || "Your text shows here.") : el("p", "", text.value)); }
    [title, text, wh].forEach(function (i) { i.addEventListener("input", face); }); face();
    function save() {
      var d = { title: title.value, text: text.value, tag: tag.value, picture: pic.value, state: wh.value === "draft" ? "draft" : "live" }; if (e) { d.id = e.id; d.seen = e.edited; }
      if (wh.value === "at") { d.at = Math.floor(new Date(at.value).getTime() / 1000); if (!d.at) { say("Pick a date and time.", true); return; } }
      put("post", d, wh.value === "draft" ? "The draft is saved." : wh.value === "at" ? "It goes up " + when(d.at) + "." : "Your post is up.", function (v) { editing = null; draw(v); });
    }
    add(c, field("Title", title), field("Text", text), el("p", "tiny", "For a list, start lines with \"- \". For a link, write [the words](join.html)."), add(el("div", "ap-in"), field("Label", tag), field("Picture", pic), field("When", wh)), af, el("p", "ap-lab", "Preview"), pre, add(el("div", "ap-in"), button(e ? "Save" : "Save post", "primary", save), e ? button("Cancel", "", function () { editing = null; news(state); }) : null));
    var mine = card("Posts from the panel", j.posts.length ? "Newest first." : "None yet. The first one you write shows here."), old = card("Posts built into the site", "These came with the website. You can hide them, but not edit them here.");
    j.posts.forEach(function (p) {
      var up = p.state === "live", set = function (s, said) { return function () { put("post", { id: p.id, seen: p.edited, state: s }, said); }; };
      add(mine, add(line(p.title, up ? (p.at > now ? "Goes up " : "Posted ") + when(p.at) : p.state === "draft" ? "Draft" : "Hidden", up ? "" : "ap-warn"), button("Edit", "", function () { editing = p; news(state); box("news").querySelector("input").focus(); }), up ? button("Hide", "", set("hidden", "The post is hidden.")) : button(p.state === "draft" ? "Post it" : "Show", "", set("live", "The post is up.")),
        button("Delete", "danger", function () { sure("Delete this post?", "\"" + p.title + "\" is gone for good. Hide it instead if you may want it back.", "Delete", set("delete", "The post is deleted.")); })));
    });
    BUILT.forEach(function (p) { var hid = j.gone.indexOf(p[0]) >= 0; add(old, add(line(p[1], hid ? "Hidden" : p[2], hid ? "ap-warn" : ""), button(hid ? "Show" : "Hide", "", function () { put("gone", { post: p[0], hide: !hid }, hid ? "The post is back." : "The post is hidden."); }))); });
    add(t, add(el("div", "ap-two"), c, add(el("div"), mine, old)));
  }

  // ---- Players (owner)
  var ask = { n: "", show: "all", sort: "seen" }, opened = {}, turn = 0, typing = 0, parts = null;
  var SHOW = [["all", "All"], ["online", "Online now"], ["week", "Played this week"], ["new", "New this week"], ["web", "Signed in on the website"], ["limited", "Blocked or hidden"]], LONG = [[1, "1 day"], [3, "3 days"], [7, "7 days"], [14, "14 days"], [30, "30 days"], [90, "90 days"]];
  function label(k) { return k === "limited" && found && found.can && found.can.on ? "Blocked, hidden, suspended or muted" : SHOW.filter(function (x) { return x[0] === k; })[0][1]; }
  function day(t) { return new Date(t * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); }
  function long(s) { var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? h + " h " + m + " min" : m + " min"; }
  function ago(t) { var s = Date.now() / 1000 - t, n = function (x, w) { x = Math.floor(x); return x + " " + w + (x === 1 ? "" : "s") + " ago"; }; return !t ? "Not seen in the game yet" : "Last seen " + (s < 3600 ? n(Math.max(1, s / 60), "minute") : s < 86400 ? n(s / 3600, "hour") : s < 30 * 86400 ? n(s / 86400, "day") : new Date(t * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })); }
  function players(j) {
    if (!j.owner || parts) return; var t = box("players"), q = input("", 64, "Player name"), f = el("form", "ap-in"), c = card("Players", "Everyone with a name in the game. Checks again every minute."), chips = el("div", "ap-range"), order = pick([["seen", "Last seen"], ["time", "Most time played"], ["new", "Newest"], ["name", "Name"]], "seen"), out = el("div"), note = el("p", "ap-lab"), more = button("Show more", "", function () { fetchPlayers(true); });
    q.type = "search"; q.setAttribute("aria-label", "Player name"); order.setAttribute("aria-label", "Sort by"); note.setAttribute("role", "status"); more.hidden = true; t.textContent = "";
    SHOW.forEach(function (x) { var b = button(x[1], "", function () { ask.show = x[0]; fetchPlayers(); }); b.dataset.show = x[0]; add(chips, b); });
    q.oninput = function () { clearTimeout(typing); typing = setTimeout(function () { ask.n = q.value; fetchPlayers(); }, 300); }; f.onsubmit = function (e) { e.preventDefault(); clearTimeout(typing); ask.n = q.value; fetchPlayers(); }; order.onchange = function () { ask.sort = order.value; fetchPlayers(); };
    add(t, add(c, add(f, q, order), chips, note, out, more)); parts = { q: q, chips: chips, out: out, note: note, more: more }; fetchPlayers();
  }
  function fetchPlayers(more, quiet) {   // quiet: the check every minute. Everything already shown is read again, so nothing jumps away
    var mine = ++turn, have = found ? found.players.length : 0, want = more ? have + 25 : quiet ? Math.max(25, have) : 25, rows = [];
    function next(from) { return get("/web/admin/players?n=" + encodeURIComponent(ask.n.trim()) + "&show=" + ask.show + "&sort=" + ask.sort + "&from=" + from).then(function (x) { if (!x.ok) throw x.j.error; rows = rows.concat(x.j.players); return rows.length < want && rows.length < x.j.total && x.j.players.length ? next(rows.length) : x.j; }); }
    return next(0).then(function (j) { if (mine !== turn) return; j.players = rows; found = j; showPlayers(); }).catch(function (e) { if (mine !== turn) return; parts.note.textContent = typeof e === "string" ? e : "The player list could not be loaded. Please try again."; });
  }
  function showPlayers() {
    var o = parts.out, focus = document.activeElement, at = focus && o.contains(focus) ? focus.dataset.who : ""; o.textContent = ""; parts.more.hidden = found.players.length >= found.total;
    [].forEach.call(parts.chips.children, function (b) { b.setAttribute("aria-pressed", String(b.dataset.show === ask.show)); b.textContent = label(b.dataset.show) + " (" + found.counts[b.dataset.show] + ")"; });
    parts.note.textContent = found.total ? "Showing " + found.players.length + " of " + found.total + "." : "Nobody matches."; if (found.can && found.can.down) parts.note.textContent += " Suspensions and mutes could not be read just now. Checking again in a minute.";
    found.players.forEach(function (p) {
      var w = el("div", "ap-pl"), l = line(p.name, p.online ? "Online for " + long(p.session) + (p.doing ? ": " + p.doing : "") : ago(p.last), p.online ? "ap-ok" : ""), more = el("small", "", [p.team, p.rank, p.total ? long(p.total) + " played" : "", p.blocked ? "Blocked from the website" : "", p.hidden ? "Profile hidden" : "", p.suspended ? "Suspended" : "", p.muted ? "Muted" : ""].filter(Boolean).join(", ")), b = button(opened[p.who] ? "Close" : "Open", "", function () { opened[p.who] = !opened[p.who]; showPlayers(); });
      b.dataset.who = p.who; b.setAttribute("aria-label", (opened[p.who] ? "Close " : "Open ") + p.name); b.setAttribute("aria-expanded", String(!!opened[p.who])); add(l.firstChild, more); add(w, add(l, b)); if (opened[p.who]) add(w, person(p)); add(o, w); if (at === p.who) b.focus();
    });
  }
  function search(n) { say(""); parts.q.value = n; ask.n = n; ask.show = "all"; return fetchPlayers().then(function () { if (found) found.players.forEach(function (p) { if (p.name === n) opened[p.who] = true; }); showPlayers(); }); }
  function act(p, what, done) { put("player", { who: p.who, do: what }, done, function (v) { state.limited = v.limited; state.log = v.log; trail(state); fetchPlayers(false, true); }); }
  function limit(p, d, done) { d.who = p.who; put("limit", d, done, function (v) { state.limited = v.limited; state.log = v.log; trail(state); fetchPlayers(false, true); }); }
  function controls(p, w) {   // suspend, mute and rename. The game server checks the owner again and keeps its own log
    if (!found.can || !found.can.on || found.can.down) return;
    add(w, add(line("League play", p.suspended ? "Suspended " + (p.suspended.until ? "until " + day(p.suspended.until) : "until you lift it") + ". Reason: " + p.suspended.reason : "A suspension keeps them out of league matches. They can still play everything else.", p.suspended ? "ap-warn" : ""), p.suspended ? button("Lift suspension", "", function () { limit(p, { do: "unsuspend" }, p.name + " can play league matches again."); }) : button("Suspend", "danger", function () {
      var len = pick(LONG.concat([[365, "1 year"], [0, "Until I lift it"]]), 7), why = input("", 200, "What happened?");
      sure("Suspend " + p.name + "?", "They can't play in league matches until it ends.", "Suspend", function () { var r = why.value.trim(); if (!r) return "Write the reason first."; limit(p, { do: "suspend", days: Number(len.value), reason: r }, p.name + " is suspended from league play."); }, [field("For how long", len), field("Reason, kept in the league log", why)]);
    })));
    add(w, add(line("Messages", p.muted ? "Muted until " + day(p.muted) + "." : "Muting pauses their friend messages and league match chat. Voice chat and in-game chat still work.", p.muted ? "ap-warn" : ""), p.muted ? button("Unmute", "", function () { limit(p, { do: "unmute" }, p.name + " can send messages again."); }) : button("Mute", "danger", function () {
      var len = pick(LONG, 7); sure("Mute " + p.name + "?", "They see that their messages are paused, and until when.", "Mute", function () { limit(p, { do: "mute", days: Number(len.value) }, p.name + " is muted."); }, [field("For how long", len)]);
    })));
    if (found.can.rename) add(w, add(line("Player name", "They can pick another name later, but not the one you took off."), button("Change name", "", function () {
      var n = input("", 12, "3 to 12 letters or numbers"); sure("Change " + p.name + "'s name?", "It changes in the game the next time they join a match.", "Change name", function () { var v = n.value.trim(); if (v.length < 3) return "Type the new name, 3 to 12 letters or numbers."; limit(p, { do: "rename", name: v, now: p.name }, p.name + " is now " + v + ". This list shows it within a minute."); }, [field("New name", n)]);
    }), button("Take name off", "danger", function () { sure("Take the name off " + p.name + "?", "They show as \"Player\" and the game asks them to pick a new one.", "Take it off", function () { limit(p, { do: "rename", name: "", now: p.name }, p.name + " has to pick a new name. This list shows it within a minute."); }); })));
  }
  function person(p) {
    var w = el("div", "ap-who"), facts = [p.team || "No team", p.rank || "Unranked", p.since ? "first played " + new Date(p.since * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : ""].filter(Boolean).join(", ");
    var web = [p.signed_in ? "Signed in to the website" : "Not signed in to the website", p.public ? "public profile on" : "public profile off", p.discord ? "Discord connected" : "Discord not connected"].join(", ");
    add(w, el("p", "ap-lab", facts + (p.sessions ? ", " + p.sessions + (p.sessions === 1 ? " session" : " sessions") : "") + ". " + web + "."));
    if (p.signed_in) add(w, add(line("Sign out everywhere", "They have to sign in to the website again."), button("Sign out", "", function () { act(p, "signout", p.name + " is signed out of the website."); })));
    add(w, add(line("Public profile", p.hidden ? "Hidden by you." : "Hiding it takes them off the ladder and closes their player page."), p.hidden ? button("Show again", "", function () { act(p, "show", p.name + "'s profile can show again."); }) : button("Hide", "", function () { sure("Hide " + p.name + "'s public profile?", "They see a note on their dashboard that staff hid it.", "Hide profile", function () { act(p, "hide", p.name + "'s public profile is hidden."); }); })));
    if (p.listed || p.team) add(w, add(line("Find a team", "Takes them off the website's list, with their team's post if they run the team. The list in the game stays."), button("Remove", "", function () { act(p, "unlist", p.name + " is off the website's Find a team page."); })));
    add(w, add(line("Website access", p.blocked ? "Blocked." : "Blocking signs them out and stops them signing in. They can still play the game."), p.blocked ? button("Unblock", "", function () { act(p, "unblock", p.name + " can use the website again."); }) : button("Block", "danger", function () { sure("Block " + p.name + " from the website?", "They are signed out now and can't sign in again until you unblock them. They can still play the game.", "Block", function () { act(p, "block", p.name + " is blocked from the website."); }); })));
    controls(p, w); return w;
  }

  // ---- Reports, sent from the scoreboard in the game
  function reports(j) {
    var t = box("reports"), all = K.tab("reports"); all.hidden = false; K.badge("reports", j.open); document.dispatchEvent(new CustomEvent("bk-reports", { detail: j.open })); t.textContent = "";
    var from = j.messages && j.messages !== "off" ? "the scoreboard, friend messages and match chat" : "the scoreboard";
    var open = card("Player reports", j.open ? "Sent by players from " + from + " in the game. Mark each one when you've dealt with it." : "Nothing is waiting. Reports players send from " + from + " in the game show up here."), done = card("Dealt with", ""), n = 0;
    j.reports.forEach(function (r) {
      var w = el("div", "ap-who"), l = line(r.player + ": " + (r.kind ? r.reason || "no reason given" : r.reason.toLowerCase()), "Reported by " + r.by + ", " + when(r.time) + ". " + [r.map, r.where].filter(Boolean).join(", ") + (r.on_player > 1 ? ". " + r.on_player + " reports about this player" : "")); add(w, l);
      if (r.kind) {
        if (r.message) add(w, el("p", "ap-lab", "The message"), add(el("div", "ap-chat"), el("p", "", r.message)));
        if (r.chat.length) {
          var talk = el("div", "ap-chat"), more = button("Show the conversation", "", function () { talk.hidden = !talk.hidden; more.textContent = talk.hidden ? "Show the conversation" : "Hide the conversation"; more.setAttribute("aria-expanded", String(!talk.hidden)); });
          talk.hidden = true; more.setAttribute("aria-expanded", "false"); r.chat.forEach(function (c) { add(talk, el("p", "", c)); }); add(w, add(el("div", "ap-in"), more), talk);
        }
      } else if (r.chat.length) { var q = el("div", "ap-chat"); r.chat.forEach(function (c) { add(q, el("p", "", c)); }); add(w, el("p", "ap-lab", "Match chat, as the reporter saw it"), q); }
      var send = function (s, note, said) { put("report", { id: r.id, seen: r.state, state: s, note: note || "" }, said, reports); };
      if (r.state === "open") { var note = input("", 200, "What did you do? (optional)"); note.setAttribute("aria-label", "Note about " + r.player); add(w, add(el("div", "ap-in"), note, button("Dealt with", "primary", function () { send("done", note.value, "Marked as dealt with."); }), button("Dismiss", "", function () { send("dismissed", note.value, "The report is dismissed."); }), state && state.owner && r.known ? button("Open player", "", function () { K.tab("players").click(); search(r.player); }) : null)); add(open, w); }
      else { n++; add(w, el("p", "ap-lab", (r.state === "done" ? "Dealt with by " : "Dismissed by ") + r.handled_by + ", " + when(r.handled) + (r.note ? ": " + r.note : ""))); l.append(button("Open again", "", function () { send("open", "", "The report is open again."); })); add(done, w); }
    });
    if (j.messages === "down") add(open, el("p", "ap-lab", "Reports about messages and match chat could not be read just now, so they are missing here. Reload the page to try again."));
    add(t, open, n ? done : null);
  }
  function loadReports() { return get("/web/admin/reports").then(function (x) { if (x.ok) reports(x.j); else if (x.status !== 404 && x.status !== 403) { K.tab("reports").hidden = false; box("reports").textContent = ""; add(box("reports"), card("Player reports", x.j.error)); } }).catch(function () {}); }

  // ---- System
  function trail(j) { var o = box("log"); o.textContent = ""; add(o, list(card("What staff did here", j.log.length ? "Every change made with the website tools, newest first. Kept for 12 months." : ""), logs(j.log), "Nothing yet.")); }
  function system() {
    return get("/web/admin/system").then(function (x) {
      if (!x.ok) return; var t = box("system"), a = card("Is everything working?", "Checked " + when(x.j.time) + "."), b = card("Website errors", x.j.errors.length ? "Faults on our side in the last 7 days. Send me these if one keeps coming back." : "No faults on our side in the last 7 days."); t.textContent = "";
      x.j.checks.forEach(function (c) { add(a, line(c.name, c.text, c.ok ? "ap-ok" : "ap-warn")); }); add(a, add(el("div", "ap-in"), button("Check again", "", system))); x.j.errors.forEach(function (e) { add(b, line(e.what + (e.n > 1 ? ", " + e.n + " times" : ""), "Last " + when(e.time) + (e.where ? ". " + e.where : ""))); });
      add(t, add(el("div", "ap-two"), a, b));
    }).catch(function () {});
  }

  function draw(j) { state = j; ["website", "news", "system"].concat(j.owner ? "players" : []).forEach(function (n) { K.tab(n).hidden = false; }); website(j); news(j); players(j); trail(j); }
  function load() {   // a refused or lost answer must never just hide the tabs: say so and try again
    var again = function (why) { if (state) return; say((why || "Some tabs could not be loaded.") + " Trying again in 20 seconds.", true); setTimeout(function () { load().then(function () { if (state) say(""); }); }, 20000); };
    return get("/web/admin/site").then(function (x) { if (x.ok) { draw(x.j); K.again(); } else if (x.status !== 403 && x.status !== 404) again(x.j.error); }, function () { again(); });
  }
  K.start = function () { load().then(loadReports).then(function () { K.again(); return system(); }); setInterval(function () { if (!document.hidden && !document.querySelector("#ad-reports input:focus") && ![].some.call(document.querySelectorAll("#ad-reports input"), function (i) { return i.value; })) loadReports(); if (parts && !document.hidden && !document.querySelector("dialog[open]") && !K.tab("players").hidden && K.tab("players").getAttribute("aria-selected") === "true") fetchPlayers(false, true); }, 60000); };
  if (K.ready) K.start();   // admin.js got its answer before this file arrived
})();

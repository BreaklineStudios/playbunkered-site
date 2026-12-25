/* Friends and messages: the same list and messages as in the game. Every rule lives on the league server. Names and messages are always inserted as text. */
(function () {
  "use strict";
  var API = "https://api.playbunkered.com";
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function add(p) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) p.append(arguments[i]); return p; }

  // The dashboard only needs the button and its count.
  var dash = document.getElementById("pl-friends");
  if (dash) {
    fetch(API + "/web/friends", { credentials: "include", cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (v) {
      if (!v) return; var n = v.unread + v.requests_in.length; dash.hidden = false; dash.textContent = "Friends" + (n ? " (" + n + " new)" : ""); if (n) dash.classList.add("primary");
    }).catch(function () {});
  }
  var box = document.getElementById("fr-body"), msg = document.getElementById("fr-msg"); if (!box) return;

  var view = null, open = null, busy = false, fade = 0, listSeen = "", side = el("div", "frside"), talk = el("div", "card frtalk"), lists = el("div"), found = el("input");
  function say(text, bad) { clearTimeout(fade); if (text && !bad) fade = setTimeout(function () { msg.hidden = true; }, 6000); msg.textContent = text || ""; msg.className = "mtmsg" + (bad ? " bad" : ""); msg.hidden = !text; if (text) msg.scrollIntoView({ block: "nearest" }); }
  function button(text, cls, fn) { var b = el("button", "btn small" + (cls ? " " + cls : ""), text); b.type = "button"; b.onclick = fn; return b; }
  function clock(t) { return new Date(t * 1000).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }); }
  function ago(t) { if (!t) return "Offline"; var d = Math.floor((Date.now() / 1000 - t) / 86400); return d < 1 ? "Last on today" : d === 1 ? "Last on yesterday" : d < 30 ? "Last on " + d + " days ago" : "Last on over a month ago"; }
  function about(p) { return p.d_rank + (p.team ? ", " + p.team : ""); }
  function ask(path, data) {
    return fetch(API + "/web/friends" + path, data ? { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) } : { credentials: "include", cache: "no-store" })
      .then(function (r) { if (r.status === 401) { signedOut(); throw 0; } return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || "That did not work. Please try again."); return j; }); });
  }
  function signedOut() { clearInterval(timer); box.hidden = true; msg.hidden = false; msg.className = "mtmsg"; msg.textContent = "Sign in to see your friends and messages. "; var a = el("a", "btn small primary", "Sign in"); a.href = "signin.html"; msg.append(a); }
  function why(e) { return e instanceof TypeError ? "We could not reach the server. Check before trying again." : e.message; }
  function change(action, data, done) {
    if (busy) return; busy = true;
    ask("/" + action, data).then(function (v) { busy = false; if (v.friends) draw(v); say(done || ""); }).catch(function (e) { busy = false; if (e !== 0) { say(why(e), true); load(true); } });
  }
  function dialog(title, parts, yes, fn) {
    var d = el("dialog", "mtdialog"); add(d, el("h3", "", title)); parts.forEach(function (p) { add(d, p); });
    add(d, add(el("div", "mtrow"), button(yes, "danger", function () { d.close(); fn(); }), button("Cancel", "", function () { d.close(); })));
    d.onclose = function () { d.remove(); }; document.body.append(d); d.showModal();
  }
  function load(quiet) { return ask("").then(function (v) { draw(v); if (!quiet) say(""); }).catch(function (e) { if (e !== 0 && !view) say(why(e), true); }); }

  function person(p, line) { return add(el("div", "grow"), el("b", "", p.name), el("small", "tmute", line)); }
  function group(title, rows) { if (rows.length) { add(lists, el("div", "eyebrow", title)); rows.forEach(function (r) { lists.append(r); }); } }
  function draw(v) {
    view = v; box.hidden = false;
    if (v.age !== "ok") { listSeen = ""; close(); age(v.age); return; }
    if (!box.contains(side)) { box.textContent = ""; add(box, add(el("div", "frgrid"), side, talk)); if (!open) blank(); }
    if (open && !v.friends.some(function (f) { return f.id === open.id; })) close();
    if (open) { var o = v.friends.filter(function (f) { return f.id === open.id; })[0]; o.unread = 0; open.head.textContent = o.online ? (o.status || "Online in the game") : ago(o.last_seen); }
    document.dispatchEvent(new CustomEvent("bk-friends", { detail: v.requests_in.length + v.friends.reduce(function (n, p) { return n + p.unread; }, 0) }));
    var same = JSON.stringify([v, open && open.id]); if (same === listSeen) return; listSeen = same;
    var at = document.activeElement && lists.contains(document.activeElement) ? document.activeElement.dataset.k : ""; lists.textContent = "";
    group("Friend requests", v.requests_in.map(function (p) { return add(el("div", "frrow"), person(p, about(p)), button("Accept", "primary", function () { change("accept", { id: p.id }, "You and " + p.name + " are friends."); }), button("Decline", "", function () { change("decline", { id: p.id }, "Request declined."); })); }));
    group("Friends (" + v.friends.length + ")", v.friends.map(function (p) {
      var b = el("button", "frrow frpick" + (open && open.id === p.id ? " on" : "")); b.type = "button"; b.dataset.k = p.id; b.setAttribute("aria-pressed", String(!!(open && open.id === p.id))); b.onclick = function () { start(p); };
      return add(b, el("i", "frdot" + (p.online ? " on" : "")), person(p, p.online ? (p.status || "Online in the game") : ago(p.last_seen)), p.unread ? el("span", "frnew", p.unread + " new") : null); }));
    if (!v.friends.length) add(lists, el("p", "tmute", "No friends yet. Add a player by their BUNKERED name."));
    group("Requests you sent", v.requests_out.map(function (p) { return add(el("div", "frrow"), person(p, "Waiting for an answer"), button("Cancel", "", function () { change("cancel", { id: p.id }, "Request cancelled."); })); }));
    group("Blocked", v.blocked.map(function (p) { return add(el("div", "frrow"), person(p, "You don't see each other's messages"), button("Unblock", "", function () { change("unblock", { id: p.id }, p.name + " is unblocked. Send a friend request to talk again."); })); }));
    if (at) { var f = lists.querySelector('[data-k="' + at + '"]'); if (f) f.focus(); }
  }
  function blank() { talk.textContent = ""; add(talk, el("p", "tmute", "Pick a friend to read and send messages.")); }
  function close() { if (!open) return; clearInterval(open.timer); open = null; box.classList.remove("talking"); blank(); }

  // ---- one conversation
  function start(p) {
    if (open && open.id === p.id) return; if (open) clearInterval(open.timer);
    var c = open = { id: p.id, name: p.name, head: el("small", "tmute"), list: el("div", "mmlist"), note: el("p", "tiny"), last: null, busy: false }; box.classList.add("talking");
    c.list.setAttribute("role", "log"); c.list.tabIndex = 0; c.note.setAttribute("role", "status"); talk.textContent = "";
    var f = el("form", "mmwrite"), t = el("textarea"), b = el("button", "btn small primary", "Send"); b.type = "submit"; t.maxLength = 300; t.rows = 2; t.placeholder = "Type a message"; t.setAttribute("aria-label", "Message to " + p.name);
    t.onkeydown = function (e) { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); f.requestSubmit(); } };
    f.onsubmit = function (e) {
      e.preventDefault(); var text = t.value.trim(); if (!text || b.disabled) return; b.disabled = true; c.note.textContent = "";
      ask("/send", { id: c.id, text: text }).then(function () { b.disabled = false; if (t.value.trim() === text) t.value = ""; t.focus(); return read(c, true); }).catch(function (x) { b.disabled = false; if (x !== 0) { c.note.className = "tiny bad"; c.note.textContent = why(x); } });
    };
    add(talk, add(el("div", "frhead"), button("Back", "frback", function () { close(); listSeen = ""; draw(view); }), add(el("div", "grow"), el("h2", "", p.name), c.head),
      button("Remove", "mini", function () { dialog("Remove " + p.name + "?", [el("p", "", "You will not be friends any more, here and in the game.")], "Remove friend", function () { change("remove", { id: c.id }, p.name + " is removed from your friends."); }); }),
      button("Block", "mini", function () { dialog("Block " + p.name + "?", [el("p", "", "You stop being friends and cannot message each other, here and in the game.")], "Block player", function () { change("block", { id: c.id }, p.name + " is blocked."); }); })),
      c.list, add(f, t, b), c.note, el("p", "tiny", "Messages are kept for up to 30 days. If one of you reports a message, the league owner can read it and the latest messages around it."));
    add(c.list, el("p", "tmute", "Loading messages.")); listSeen = ""; draw(view); read(c);
    c.timer = setInterval(function () { if (!document.hidden && !c.busy) read(c); }, 10000);
    if (matchMedia("(min-width:861px)").matches) t.focus(); else talk.scrollIntoView({ block: "start" });
  }
  function read(c, down) {
    c.busy = true;
    return ask("/messages", { id: c.id }).then(function (v) {
      c.busy = false; if (c !== open) return; if (c.note.className !== "tiny") { c.note.className = "tiny"; c.note.textContent = ""; }
      var same = JSON.stringify(v); if (same === c.last) return;
      var low = down || c.last === null || c.list.scrollHeight - c.list.scrollTop - c.list.clientHeight < 40, lastMine = v.messages.filter(function (m) { return m.mine; }).pop(); c.last = same; c.list.textContent = "";
      if (!v.messages.length) add(c.list, el("p", "tmute", "No messages yet. Say hello to " + c.name + "."));
      v.messages.forEach(function (m) {
        var head = add(el("div", "mmwho"), el("b", "", m.mine ? "You" : c.name), el("span", "tmute", clock(m.time) + (m === lastMine && m.seen ? ", seen" : "")));
        if (!m.mine) add(head, button("Report", "mini", function () { report(c, m); }));
        add(c.list, add(el("div", "mmsay" + (m.mine ? " us" : "")), head, el("p", "", m.text)));
      });
      if (low) c.list.scrollTop = c.list.scrollHeight;
    }).catch(function (e) { c.busy = false; if (e !== 0 && c === open) { c.note.className = "tiny bad"; c.note.textContent = why(e); } });
  }
  function report(c, m) {
    var t = el("textarea"); t.rows = 3; t.maxLength = 180;
    dialog("Report " + c.name + "?", [el("p", "", "We send this message and the latest messages in this conversation to the league owner."), add(el("label", "mtfield"), el("span", "", "What is wrong?"), t)], "Send report", function () {
      ask("/report", { id: c.id, message: m.id, reason: t.value.trim() }).then(function () { say("Report sent. Thank you."); }).catch(function (e) { if (e !== 0) say(why(e), true); }); });
  }
  function age(state) {
    if (state === "under13") { box.textContent = ""; add(box, add(el("div", "card tbox"), el("p", "", "Friends and messages are for players 13 and older."))); return; }
    if (box.querySelector("select")) return; box.textContent = "";
    var mo = el("select"), yr = el("select"), now = new Date().getFullYear(), i, f = el("form", "mtform"), b = el("button", "btn small primary", "Continue"); b.type = "submit"; add(mo, new Option("Month", "")); add(yr, new Option("Year", ""));
    for (i = 1; i <= 12; i++) add(mo, new Option(new Date(2000, i - 1, 1).toLocaleString("en-US", { month: "long" }), i)); for (i = now; i >= now - 100; i--) add(yr, new Option(i, i));
    f.onsubmit = function (e) { e.preventDefault(); if (!mo.value || !yr.value) { say("Pick your birth month and year.", true); return; } change("age", { month: Number(mo.value), year: Number(yr.value) }); };
    add(box, add(el("div", "card tbox"), el("h2", "", "One question first"), el("p", "", "Friends and messages are for players 13 and older. When were you born? You answer this once, for the game and the website. We keep only the result, not the date."),
      add(f, add(el("label", "mtfield"), el("span", "", "Month"), mo), add(el("label", "mtfield"), el("span", "", "Year"), yr), b)));
  }

  var form = el("form", "frfind"), go = el("button", "btn small primary", "Add"); go.type = "submit"; found.maxLength = 64; found.placeholder = "BUNKERED name"; found.setAttribute("aria-label", "BUNKERED name of the player to add"); found.autocomplete = "off";
  form.onsubmit = function (e) { e.preventDefault(); var name = found.value.trim(); if (!name || busy) return; busy = true;
    ask("/add", { name: name }).then(function (v) { busy = false; found.value = ""; draw(v); say(v.friends.some(function (f) { return f.name.toLowerCase() === name.toLowerCase(); }) ? "You and " + name + " are friends." : "Friend request sent to " + name + "."); }).catch(function (x) { busy = false; if (x !== 0) say(why(x), true); }); };
  add(side, add(form, found, go), lists);
  var timer = setInterval(function () { if (!document.hidden && !busy) load(true); }, 20000);
  load();
})();

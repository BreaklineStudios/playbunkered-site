/* My team page. Every rule lives on the game server; this page only asks and shows the answer. Names are always inserted as text. */
(function () {
  "use strict";
  var API = "https://api.playbunkered.com", LOGO = API + "/v1/teams/logo/", box = document.getElementById("mt-body"), msg = document.getElementById("mt-msg"), busy = false;
  if (!box) return;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function add(p) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) p.append(arguments[i]); return p; }
  function say(text, bad) { msg.textContent = text || ""; msg.className = "mtmsg" + (bad ? " bad" : ""); msg.hidden = !text; }
  function button(text, cls, fn) { var b = el("button", "btn small" + (cls ? " " + cls : ""), text); b.type = "button"; b.onclick = fn; return b; }
  function card(title, note) { var c = el("div", "card tbox"); add(c, el("div", "eyebrow", title), note ? el("p", "tmute", note) : null); return c; }
  function field(label, attrs) { var l = el("label", "mtfield"), i = el("input"); Object.keys(attrs).forEach(function (k) { i.setAttribute(k, attrs[k]); }); add(l, el("span", "", label), i); l.input = i; return l; }
  function logo(id) { var i = el("img", "mtlogo"); i.alt = ""; i.src = id ? LOGO + id + ".png" : "img/icon_small.png"; i.onerror = function () { i.onerror = null; i.src = "img/icon_small.png"; }; return i; }

  function call(action, data, done) {
    if (busy) return; busy = true; say("Saving.");
    fetch(API + "/web/team/" + action, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data || {}) })
      .then(function (r) { if (r.status === 401) { location.href = "signin.html"; throw 0; } return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (x) { busy = false; if (!x.ok) { say(x.j.error || "That did not work. Please try again.", true); return; } if (x.j.saved) { say("Saved. Reload the page to see it."); return; } if (action !== "invite") draw(x.j); say(typeof done === "function" ? done(x.j) : done); })
      .catch(function (e) { busy = false; if (e !== 0) say("We could not confirm that. Reload the page to check before trying again.", true); });
  }
  function sure(title, text, yes, fn) {
    var d = el("dialog", "mtdialog"), b = button(yes, "danger", function () { d.close(); fn(); });
    add(d, el("h3", "", title), el("p", "", text), add(el("div", "mtrow"), b, button("Cancel", "", function () { d.close(); })));
    d.onclose = function () { d.remove(); }; document.body.append(d); d.showModal();
  }

  function draw(m) {
    box.textContent = "";
    if (m.invites.length && !m.team) {
      var inv = card("Invites");
      m.invites.forEach(function (i) {
        add(inv, add(el("div", "mtline"), add(el("div", "grow"), el("b", "", i.name), el("span", "tmute", " Invited by " + (i.owner || "the owner"))),
          button("Join", "primary", function () { call("accept", { team: i.team }, "Welcome to " + i.name + "."); }), button("Decline", "", function () { call("decline", { team: i.team }, "Invite declined."); })));
      });
      add(box, inv);
    }
    if (!m.team) { drawNone(); return; }
    var t = m.team, owner = t.role === "owner", manage = owner || t.role === "captain", captain = t.members.some(function (p) { return p.role === "captain"; });
    add(box, add(el("div", "plhero"), logo(t.logo), add(el("div", "grow"), el("div", "eyebrow", owner ? "You own this team" : t.role === "captain" ? "You are the captain" : "Your team"),
      add(el("h1", "", t.name + " "), el("small", "", "[" + t.tag + "]")), el("p", "tmute", t.members.length + " of " + t.max + " roster spots filled")),
      add(el("div", "mtrow"), linkTo("Public page", "team.html?t=" + t.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")))));
    var grid = el("div", "mtgrid"), left = el("div"), right = el("div"); add(box, add(grid, left, right));

    var r = card("Roster");
    t.members.forEach(function (p) {
      var line = add(el("div", "mtline"), add(el("div", "grow"), el("b", "", p.name + (p.you ? " (you)" : "")), p.role ? el("span", "mttag", p.role) : null));
      if (owner && !p.you) {
        if (p.role === "captain") add(line, button("Remove captain", "", function () { call("demote", { player: p.ref }, p.name + " is no longer captain."); }));
        else if (!captain) add(line, button("Make captain", "", function () { call("promote", { player: p.ref }, p.name + " is now captain."); }));
      }
      if (manage && !p.you && p.role !== "owner") add(line, button("Remove", "danger", function () {
        sure("Remove " + p.name + "?", "They leave the roster straight away and must wait 7 days before they can play a league match.", "Remove player", function () { call("remove", { player: p.ref }, p.name + " was removed."); }); }));
      add(r, line);
    });
    add(left, r);

    if (manage) {
      var f = field("Player name", { maxlength: 12, autocomplete: "off", placeholder: "Their BUNKERED name" }), ic = card("Invite a player", t.members.length >= t.max ? "Your roster is full." : "They answer the invite in the game or on this page.");
      if (t.members.length < t.max) add(ic, form(f, "Send invite", function () { call("invite", { player: f.input.value.trim() }, function (j) { f.input.value = ""; return "Invite sent to " + j.invited + "."; }); }));
      add(left, ic);
    }
    if (owner) {
      var lc = card("Team logo", "A PNG with a transparent background, 64 to 512 pixels, up to 500 KB. A league admin approves it before it shows."), pick = field("Choose a file", { type: "file", accept: "image/png" });
      add(lc, add(el("div", "mtrow"), logo(t.logo), t.logo_pending ? add(el("div", "mtrow"), logo(t.logo_pending), el("span", "mttag", "Waiting for approval")) : null), form(pick, "Upload logo", function () {
        var file = pick.input.files[0]; if (!file) { say("Choose a PNG first.", true); return; }
        if (file.type !== "image/png" || file.size > 512000) { say("The logo must be a PNG up to 500 KB.", true); return; }
        var rd = new FileReader(); rd.onload = function () { call("logo", { png: String(rd.result).split(",")[1] }, "Logo sent for approval."); }; rd.onerror = function () { say("That file could not be read.", true); }; rd.readAsDataURL(file);
      })); add(right, lc);
      var now = t.colours_pending.primary ? t.colours_pending : t.colours, c1 = field("Primary", { type: "color", value: "#" + (now.primary || "E3161B") }), c2 = field("Secondary", { type: "color", value: "#" + (now.secondary || "0D0D0F") });
      add(right, add(card("Team colours", t.colours_pending.primary ? "Your new colours are waiting for a league admin." : "A league admin approves new colours."), form([c1, c2], "Save colours", function () { call("colours", { primary: c1.input.value, secondary: c2.input.value }, "Colours sent for approval."); })));
      var g = field("Tag", { maxlength: 3, value: t.tag, autocomplete: "off" });
      add(right, add(card("Team tag", "3 letters or numbers, shown next to your players' names."), form(g, "Save tag", function () { call("tag", { tag: g.input.value.trim() }, "Tag saved."); })));
    }
    var last = card(owner ? "Ownership" : "Leave team"), others = t.members.filter(function (p) { return !p.you; });
    if (owner && others.length) {
      var s = el("select"); others.forEach(function (p) { var o = el("option", "", p.name); o.value = p.ref; add(s, o); });
      var sl = add(el("label", "mtfield"), el("span", "", "New owner"), s);
      add(last, el("p", "tmute", "Transfer the team before you can leave it."), form(sl, "Transfer ownership", function () {
        var p = others[s.selectedIndex]; sure("Give the team to " + p.name + "?", "They become the owner and only they can give it back. You stay on the roster.", "Transfer ownership", function () { call("transfer", { player: p.ref }, p.name + " now owns the team."); }); }, "danger"));
    } else add(last, el("p", "tmute", owner ? "You are the only player, so leaving ends the team for good." : "You can join another team right away, but must wait 7 days before playing a league match."),
      button(owner ? "End team" : "Leave team", "danger", function () { sure(owner ? "End " + t.name + "?" : "Leave " + t.name + "?", owner ? "The team, its name and its tag are gone. This cannot be undone." : "You need a new invite to come back.", owner ? "End team" : "Leave team", function () { call("leave", { role: t.role }, owner ? "Team ended." : "You left the team."); }); }));
    add(right, last);
    add(right, el("p", "tiny", "Team jerseys are still requested in the game, on the Team page."));
  }
  function linkTo(text, href) { var a = el("a", "btn small", text); a.href = href; return a; }
  function form(fields, text, fn, cls) { var f = el("form", "mtform"), b = el("button", "btn small " + (cls || "primary"), text); b.type = "submit"; [].concat(fields).forEach(function (x) { add(f, x); }); f.onsubmit = function (e) { e.preventDefault(); fn(); }; return add(f, b); }
  function drawNone() {
    var n = field("Team name", { maxlength: 24, autocomplete: "off", required: "" }), g = field("Tag (optional)", { maxlength: 3, autocomplete: "off" }), c = card("Start a team", "You become the owner. Invite up to 9 more players.");
    add(box, add(c, form([n, g], "Create team", function () { call("create", { name: n.input.value.trim(), tag: g.input.value.trim() }, "Your team is ready. Invite your players."); })), el("p", "tmute", "Joining someone else's team? Ask its owner or captain to invite you by your BUNKERED name."));
  }

  fetch(API + "/web/team", { credentials: "include", cache: "no-store" }).then(function (r) {
    if (r.status === 401) { location.replace("signin.html"); return null; }
    return r.json().then(function (j) { if (!r.ok) { say(j.error || "Your team could not be loaded.", true); return null; } return j; });
  }).then(function (j) { if (j) { say(""); draw(j); box.hidden = false; } }).catch(function () { say("Your team could not be loaded. Please try again in a moment.", true); });
})();

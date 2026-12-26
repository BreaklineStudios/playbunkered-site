/* League approvals. The game server decides who may open this and whether an answer still fits what is waiting. Text from players is only ever inserted as text. */
(function () {
  "use strict";
  var API = "https://api.playbunkered.com", PIC = API + "/v1/teams/logo/", box = document.getElementById("ad-body"), msg = document.getElementById("ad-msg"), busy = false;
  if (!box) return;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function add(p) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) p.append(arguments[i]); return p; }
  function say(text, bad) { msg.textContent = text || ""; msg.className = "mtmsg" + (bad ? " bad" : ""); msg.hidden = !text; }
  function button(text, cls, fn) { var b = el("button", "btn small " + (cls || ""), text); b.type = "button"; b.onclick = fn; return b; }
  function pic(id, cls, alt) { var i = el("img", cls); i.alt = alt; i.src = PIC + id + ".png"; return i; }
  // Approving needs the picture on screen: the button wakes up only once every copy of it has loaded.
  function after(b, pics) {
    var left = pics.length; b.disabled = left > 0; pics.forEach(function (p) {
      p.addEventListener("load", function () { if (--left === 0) b.disabled = false; });
      p.addEventListener("error", function () { p.replaceWith(el("span", "mttag", "Picture could not be loaded")); });
    }); return b;
  }
  function read(r) { if (r.status === 401) { location.href = "signin.html"; throw 0; } return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }); }
  function load(note) {
    return fetch(API + "/web/admin", { credentials: "include", cache: "no-store" }).then(read).then(function (x) {
      if (!x.ok) { box.hidden = true; say(x.j.error || "This page could not be loaded.", true); return; } draw(x.j.approvals); if (note) say(note, true); else say(""); });
  }
  function answer(a, choice, done) {
    if (busy) return; busy = true; say("Saving.");
    var send = { team: a.team, kind: a.kind, seen: a.seen }; Object.keys(choice).forEach(function (k) { send[k] = choice[k]; });
    fetch(API + "/web/admin/decide", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(send) }).then(read).then(function (x) {
      busy = false; if (x.ok) { draw(x.j.approvals); say(done); return; }
      if (x.status === 409) return load(x.j.error); say(x.j.error || "That did not work. Please try again.", true);
    }).catch(function (e) { busy = false; if (e !== 0) say("We could not confirm that. Reload the page to check before trying again.", true); });
  }
  function sure(title, text, yes, fn) {
    var d = el("dialog", "mtdialog"); add(d, el("h3", "", title), el("p", "", text), add(el("div", "mtrow"), button(yes, "danger", function () { d.close(); fn(); }), button("Cancel", "", function () { d.close(); })));
    d.onclose = function () { d.remove(); }; document.body.append(d); d.showModal();
  }
  function swatch(hex) { var s = el("div", "tcol"), i = el("i"); if (/^[0-9A-Fa-f]{6}$/.test(hex)) i.style.background = "#" + hex; return add(s, i, el("span", "", "#" + hex)); }
  function section(title, rows, empty, one) { var s = el("div", "card tbox"); add(s, el("div", "eyebrow", title + (rows.length ? " (" + rows.length + ")" : ""))); if (!rows.length) add(s, el("p", "tmute", empty)); rows.forEach(function (a) { add(s, one(a)); }); add(box, s); }
  function draw(all) {
    box.textContent = ""; box.hidden = false;
    var of = function (k) { return all.filter(function (a) { return a.kind === k; }); }, open = of("jersey").filter(function (a) { return a.state !== "building"; }), building = of("jersey").filter(function (a) { return a.state === "building"; });
    section("Team logos", of("logo"), "No logos are waiting.", function (a) {
      var two = [pic(a.logo, "adlogo dark", a.name + " logo on dark"), pic(a.logo, "adlogo light", a.name + " logo on light")];
      return add(el("div", "mtline"), add(el("div", "adpics"), two[0], two[1]), el("b", "grow", a.name),
        after(button("Approve", "primary", function () { answer(a, { on: true }, a.name + "'s logo is approved."); }), two),
        button("Decline", "danger", function () { sure("Decline this logo?", a.name + " keeps its current logo and can upload another. The declined file is deleted.", "Decline logo", function () { answer(a, { on: false }, a.name + "'s logo was declined."); }); }));
    });
    section("Team colours", of("colours"), "No colours are waiting.", function (a) {
      return add(el("div", "mtline"), add(el("div", "tcols"), swatch(a.primary), swatch(a.secondary)), el("b", "grow", a.name),
        button("Approve", "primary", function () { answer(a, { on: true }, a.name + "'s colours are approved."); }), button("Decline", "danger", function () { answer(a, { on: false }, a.name + "'s colours were declined."); }));
    });
    function jersey(a) {
      var shot = a.image ? pic(a.image, "admock", a.name + " jersey mock-up") : null, w = el("div", "adjersey"), info = el("div", "grow"), acts = el("div", "mtrow"), waits = a.state === "needs_mockup";
      add(info, add(el("h3", "", a.name), waits ? el("span", "mttag", "Waiting for a new mock-up") : null), a.time ? el("p", "tmute", "Sent " + new Date(a.time * 1000).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })) : null, el("p", "", "Colours: " + (a.colours || "not given")), a.notes ? el("p", "adnotes", a.notes) : null);
      if (a.link) { var l = el("a", "", a.link); l.href = a.link; l.target = "_blank"; l.rel = "noopener noreferrer nofollow"; var host = ""; try { host = new URL(a.link).hostname; } catch (e) {} add(info, add(el("p", "adlink", "Player's link, goes to "), el("b", "", host || "an unknown site"), document.createTextNode(": "), l)); }
      if (a.state !== "building") add(acts, after(button(waits ? "Accept anyway" : "Accept", "primary", function () { answer(a, { on: true }, a.name + "'s jersey is accepted. It now shows as being built."); }), shot ? [shot] : []));
      if (!waits) add(acts, button("Ask for a new mock-up", "", function () { answer(a, { ask: "mockup" }, a.name + " was asked for a new mock-up."); }));
      if (a.state !== "building") add(acts, button("Decline", "danger", function () { sure("Decline this jersey request?", a.name + " can apply again. The mock-up is deleted.", "Decline request", function () { answer(a, { on: false }, a.name + "'s jersey request was declined."); }); }));
      if (a.image) { var big = el("a"); big.href = PIC + a.image + ".png"; big.target = "_blank"; big.rel = "noopener"; add(w, add(big, shot)); }
      return add(w, add(info, acts));
    }
    section("Jersey requests", open, "No jersey requests are waiting.", jersey);
    if (building.length) section("Jerseys being built", building, "", jersey);
  }
  // Match chats: only opened when there is a problem, and every opening is written to the league log.
  var chats = document.getElementById("ad-chats");
  function when(t) { return new Date(t * 1000).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }); }
  function told(m) { var t = when(m.when); return { asked: m.team + " asked to move to " + t, agreed: m.team + " accepted " + t, declined: m.team + " declined " + t, moved: "Staff moved the match to " + t, refused: "Staff turned down " + t }[m.event] || ""; }
  if (chats) fetch(API + "/web/admin/chats", { credentials: "include", cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    if (!j) return; var s = el("div", "card tbox"); add(s, el("div", "eyebrow", "Match chats"), el("p", "tmute", j.chats.length ? "Open one only if there's a problem. Each time you open a chat, it's written to the league log." : "No match chats yet."));
    j.chats.forEach(function (c) {
      var line = el("div", "mtline"), b = button("Read chat", "", function () {
        b.disabled = true; fetch(API + "/web/admin/chat", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ match: c.match }) }).then(read).then(function (x) {
          b.disabled = false; if (!x.ok) { say(x.j.error, true); return; }
          var d = el("dialog", "mtdialog adchat"), list = el("div", "mmlist"); x.j.messages.forEach(function (m) {
            add(list, m.event ? el("div", "mmevent", told(m)) : add(el("div", "mmsay"), add(el("div", "mmwho"), el("b", "", m.name), el("span", "tmute", m.team + ", " + when(m.time))), el("p", "", m.text))); });
          add(d, el("h3", "", x.j.home + " vs " + x.j.away), list, add(el("div", "mtrow"), button("Close", "", function () { d.close(); }))); d.onclose = function () { d.remove(); }; document.body.append(d); d.showModal();
        }).catch(function (e) { b.disabled = false; if (e !== 0) say("That chat could not be loaded. Please try again.", true); });
      });
      add(s, add(line, add(el("div", "grow"), el("b", "", c.home + " vs " + c.away), el("div", "tmute", c.messages + (c.messages === 1 ? " message" : " messages") + ", last " + when(c.last))), b));
    }); add(chats, s);
  }).catch(function () {});
  // Visitors: daily totals only. The server keeps nothing about who visited.
  var visits = document.getElementById("ad-visits"), FROM = { direct: "Typed in or unknown", discord: "Discord", search: "Search engines", steam: "Steam", video: "YouTube and Twitch, mixed", social: "Social media, mixed", reddit: "Reddit", tiktok: "TikTok", youtube: "YouTube", twitch: "Twitch", instagram: "Instagram", facebook: "Facebook", x: "X", email: "Email", gofundme: "GoFundMe", other: "Other websites" };
  function table(title, heads, rows) {
    var w = el("div", "advis"), t = el("table", "ldtable"), h = el("tr"), b = el("tbody"); heads.forEach(function (x, i) { add(h, el("th", i ? "ldpoints" : "", x)); });
    rows.forEach(function (r) { var tr = el("tr"); r.forEach(function (x, i) { add(tr, el("td", i ? "ldpoints" : "", x)); }); add(b, tr); }); return add(w, el("h3", "", title), add(t, add(el("thead"), h), b));
  }
  if (visits) fetch(API + "/web/admin/visits", { credentials: "include", cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    if (!j) return; var s = el("div", "card tbox"), sum = function (k, list) { return list.reduce(function (n, d) { return n + d[k]; }, 0); }, num = function (n) { return n.toLocaleString("en-US"); }, week = j.days.slice(-7);
    add(s, el("div", "eyebrow", "Website visitors"), el("p", "", "Last 7 days: " + num(sum("visits", week)) + " visits, " + num(sum("views", week)) + " pages opened, " + num(sum("got", week)) + " download clicks. Last 30 days: " + num(sum("visits", j.days)) + " visits, " + num(sum("views", j.days)) + " pages opened, " + num(sum("got", j.days)) + " download clicks."),
      el("p", "tmute", "A visit is someone arriving from outside the site, so one person can count more than once. Browsers that ask not to be tracked aren't counted."));
    var clicks = {}; j.got.forEach(function (p) { clicks[p.name] = p.n; });   // a place can have download clicks without a visit in the same 30 days
    var places = j.from.map(function (p) { var n = clicks[p.name] || 0; delete clicks[p.name]; return { name: p.name, n: p.n, got: n }; }).concat(Object.keys(clicks).map(function (k) { return { name: k, n: 0, got: clicks[k] }; }));
    if (j.since) add(s, add(el("div", "adtables"), table("Last 10 days", ["Day", "Visits", "Pages opened", "Download clicks"], j.days.slice(-10).reverse().map(function (d) { return [new Date(d.day + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }), num(d.visits), num(d.views), num(d.got)]; })),
      add(el("div"), table("Pages, last 30 days", ["Page", "Opened"], j.pages.slice(0, 12).map(function (p) { return [p.name, num(p.n)]; })), table("Where visits came from, last 30 days", ["From", "Visits", "Download clicks"], places.map(function (p) { return [FROM[p.name] || p.name, num(p.n), num(p.got)]; })))));
    // Our own visits stay out: opening this page as staff stops counting this browser, until someone turns it back on here.
    var note = el("p", "tmute"), flip = button("", "", function () { try { localStorage.setItem("bk_nocount", localStorage.getItem("bk_nocount") === "1" ? "0" : "1"); } catch (e) {} own(); });
    function own() { var off = false; try { if (localStorage.getItem("bk_nocount") === null) localStorage.setItem("bk_nocount", "1"); off = localStorage.getItem("bk_nocount") === "1"; } catch (e) {}
      note.textContent = off ? "Your visits in this browser are not counted. For another browser or phone, open playbunkered.com/?from=me on it once." : "Your visits in this browser are counted."; flip.textContent = off ? "Count this browser" : "Don't count this browser"; }
    own(); add(s, note, flip,
      el("p", "tmute", "Links for your posts: add ?from= and the place, such as playbunkered.com/?from=reddit. Places: reddit, discord, tiktok, youtube, twitch, instagram, facebook, x, steam, gofundme, email."));
    add(visits, s);
  }).catch(function () {});
  load().catch(function (e) { if (e !== 0) say("This page could not be loaded. Please try again in a moment.", true); });
})();

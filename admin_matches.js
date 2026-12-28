/* Admin panel, League tab: moving matches and fixing results. The game server decides who may do what; text from people is only ever inserted as text. */
(function () {
  "use strict";
  var K = window.BKAdmin, home = document.getElementById("ad-season"), API = "https://api.playbunkered.com", all = null, show = "week", busy = false, asked = false; if (!K || !home) return;
  var el = K.el, add = K.add, card = K.card, button = K.button, say = K.say, ET = "America/New_York", box = el("div"); box.id = "ad-matches"; home.before(box);
  function when(t) { return new Date(t * 1000).toLocaleString("en-US", { timeZone: ET, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }); }
  function day(t) { return new Date(t * 1000).toLocaleString("en-US", { timeZone: ET, month: "short", day: "numeric" }); }
  function eastern(v) {   // "2027-01-29T20:00" as typed, meant as Eastern time -> seconds
    var p = /^(\d+)-(\d+)-(\d+)T(\d+):(\d+)/.exec(v); if (!p) return 0; var want = Date.UTC(p[1], p[2] - 1, p[3], p[4], p[5]), t = want + 5 * 36e5;
    for (var i = 0; i < 2; i++) { var q = {}; new Intl.DateTimeFormat("en-US", { timeZone: ET, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(new Date(t)).forEach(function (x) { q[x.type] = +x.value; }); t += want - Date.UTC(q.year, q.month - 1, q.day, q.hour, q.minute); }
    return t / 1000;
  }
  function vs(m) { return (m.home === "TBD" && m.away === "TBD" ? "Teams not decided yet" : m.home + " vs " + m.away) + (series(m) ? ", game " + m.game : ""); }
  function series(m) { return m.stage === "semi1" || m.stage === "semi2" || m.stage === "final"; }
  function part(m) { return { semi1: "Semi-final 1", semi2: "Semi-final 2", final: "Final", tiebreak: "Tiebreak" }[m.stage] || "Week " + (m.week + 1); }
  function score(m) { var r = m.result, a = r.home >= r.away; return r.forfeit === "both" ? vs(m) + ": both forfeited" : a ? m.home + " " + r.home + ", " + m.away + " " + r.away : m.away + " " + r.away + ", " + m.home + " " + r.home; }
  function put(act, m, data, done) {
    if (busy) return; busy = true; say("Saving."); data.match = m.id; data.seen = m.seen;
    fetch(API + "/web/admin/match/" + act, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }).then(K.read).then(function (x) {
      busy = false; if (!x.ok) { say(x.j.error || "That did not work. Please try again.", true); if (x.status === 409) load(); return; }
      draw(x.j); say(done); if (window.BKSay) BKSay(done);
    }).catch(function (e) { busy = false; if (e !== 0) say("We could not confirm that. Reload the page to check before trying again.", true); });
  }
  function field(label, x) { return add(el("label", "ap-f"), el("span", "", label), x); }
  function pick(list) { var s = el("select"); list.forEach(function (o) { var p = el("option", "", o[1]); p.value = o[0]; s.append(p); }); return s; }
  function text(hint) { var i = el("input"); i.maxLength = 200; i.placeholder = hint; return i; }
  function num(v, label) { var i = el("input"); i.type = "number"; i.min = 0; i.max = 99; i.inputMode = "numeric"; i.value = v; return field(label, i); }
  function move(m) {
    var others = series(m) ? [] : all.matches.filter(function (o) { return o !== m && !o.no_move && !series(o) && o.time > all.now; });
    var t = pick(all.times.filter(function (x) { return x !== m.time; }).map(function (x) { return ["t" + x, when(x) + " (free)"]; }).concat(others.map(function (o) { return ["s" + o.id, "Swap with " + vs(o) + ", " + when(o.time)]; }), [["", "Another day or time"]]));
    var own = el("input"), why = text("Why is it moving? (optional)"), mine = field("New day and time (Eastern)", own); own.type = "datetime-local"; t.onchange = function () { mine.hidden = !!t.value; }; t.onchange();
    K.sure("Move " + vs(m) + "?", "Now " + when(m.time) + " ET. " + (series(m) ? "The games after it move with it. " : "") + "The referee comes off the match and has to sign up again. Both teams see the new time in their match chat.", "Move match", function () {
      var v = t.value, d = { reason: why.value }, said;
      if (v[0] === "s") { var o = others.filter(function (x) { return x.id === v.slice(1); })[0]; d.other = o.id; d.seen_other = o.seen; said = "The two matches are swapped."; }
      else { d.time = v ? +v.slice(1) : eastern(own.value); if (!d.time) return "Pick a day and a time."; said = "The match is now " + when(d.time) + " ET."; }
      put("move", m, d, said);
    }, [field("New time (Eastern)", t), mine, field("Reason (saved in the log)", why)]);
  }
  function result(m) {
    var r = m.result, h = num(r && !r.forfeit ? r.home : "", m.home), a = num(r && !r.forfeit ? r.away : "", m.away), H = h.querySelector("input"), A = a.querySelector("input"), two = add(el("div", "ap-in"), h, a);
    var f = pick([["", "No, it was played"], ["home", m.home + " forfeited"], ["away", m.away + " forfeited"]].concat(m.stage === "tiebreak" ? [] : [["both", "Both teams forfeited" + (series(m) ? " (the higher seed goes through)" : "")]])), why = text("What was wrong?"), pre = el("div", "ap-pre"); f.value = r ? r.forfeit : ""; pre.setAttribute("role", "status");
    function look() {
      var w = f.value === "home" ? m.away : f.value === "away" ? m.home : f.value ? "" : H.value === "" || A.value === "" || H.value === A.value ? null : +H.value > +A.value ? m.home : m.away; two.hidden = !!f.value; pre.hidden = w === null; pre.textContent = "";
      if (w === null) return; add(pre, el("b", "", w ? w + " wins " + (f.value ? "5-0." : Math.max(H.value, A.value) + "-" + Math.min(H.value, A.value) + ".") : series(m) ? "The lower seed takes the forfeit." : "Both teams take a loss."), " The standings change right away." + (r && !r.forfeit && f.value ? " The match's stats come off the players' records." : ""));
    }
    H.oninput = A.oninput = f.onchange = look; look();
    K.sure(r ? "Correct this result?" : "Add a result?", r ? "Saved as " + score(m) + "." : vs(m) + ", for a match the league server didn't save.", r ? "Save correction" : "Save result", function () {
      var d = { forfeit: f.value }; if (!f.value) { if (!/^\d{1,2}$/.test(H.value) || !/^\d{1,2}$/.test(A.value)) return "Enter both scores, from 0 to 99."; if (+H.value === +A.value) return "A match needs a winner, so the scores can't be the same."; d.home = +H.value; d.away = +A.value; }
      if (r) { if (!why.value.trim()) return "Write the reason."; d.reason = why.value; } put(r ? "correct" : "add", m, d, r ? "The result is corrected." : "The result is saved.");
    }, [two, field("Was it a forfeit?", f)].concat(r ? [field("Reason (saved in the log)", why)] : [], [pre]));
  }
  function remove(m) {
    var why = text("Why is it being removed?"); K.sure("Remove this result?", score(m) + ". The match goes back to having no result" + (m.result.forfeit ? "." : ", and its stats come off the players' records."), "Remove result", function () { if (!why.value.trim()) return "Write the reason."; put("remove", m, { reason: why.value }, "The result is removed."); }, [field("Reason (saved in the log)", why)]);
  }
  function row(m) {
    var r = m.result, f = m.last, bits = (r ? day(m.time) + ". " + part(m) + (r.forfeit && r.forfeit !== "both" ? ". Forfeit by " + (r.forfeit === "home" ? m.home : m.away) : "") + ". Saved by " + r.by : when(m.time) + " ET. " + part(m) + (m.map ? ", " + m.map : "") + ". " + (m.refs.length ? "Referee: " + m.refs.join(", ") : "No referee yet"));
    var w = el("div", "ap-row ap-match"), d = add(el("div"), el("b", "", r ? score(m) + (series(m) ? ", game " + m.game : "") : vs(m)), el("small", "", bits)); add(w, d);
    if (f && f.what !== "added") add(d, el("small", "ap-warn", { moved: "Moved", corrected: "Corrected", removed: "Result removed" }[f.what] + " by " + f.by + ", " + day(f.time) + ". Was " + (f.what === "moved" ? when(f.was) : f.was) + (f.reason ? ". Reason: " + f.reason : "")));
    var stop = r ? m.no_result : m.no_move && m.no_result ? m.no_move : ""; if (stop) add(d, el("small", "", stop));
    var B = function (t, fn) { var b = button(t, "", fn); b.setAttribute("aria-label", t + ": " + vs(m)); add(w, b); };
    if (!m.no_move) B("Move", function () { move(m); }); if (!m.no_result) { B(r ? "Correct" : "Add result", function () { result(m); }); if (r) B("Remove", function () { remove(m); }); } return w;
  }
  function draw(j) {
    all = j; box.textContent = ""; if (!j.matches.length) return;
    var asks = j.matches.filter(function (m) { return m.ask; }); if (asks.length) {
      var c = card("Moves to approve", "Both teams agreed. The match moves when you approve it."); asks.forEach(function (m) {
        var w = add(el("div", "ap-row ap-match"), add(el("div"), el("b", "", vs(m)), el("small", "", "From " + when(m.time) + " to " + when(m.ask) + " ET"), m.no_move ? el("small", "", m.no_move) : null));
        if (!m.no_move) add(w, button("Approve", "primary", function () { put("decide", m, { on: true }, "The match is now " + when(m.ask) + " ET."); }), button("Refuse", "", function () { put("decide", m, { on: false }, "The move is refused. The match stays where it was."); })); add(c, w); }); add(box, c);
    }
    var next = j.matches.filter(function (m) { return !m.result; })[0], week = next ? next.week : -1;
    var kinds = [["week", "This week", function (m) { return m.week === week; }], ["open", "No result yet", function (m) { return !m.result; }], ["done", "Finished", function (m) { return m.result; }], ["all", "Whole season", function () { return true; }]], k = kinds.filter(function (x) { return x[0] === show; })[0];
    var list = card("Matches", j.season + ". Times are Eastern. Every change is saved in the log with your name."), bar = el("div", "ap-range"), hits = j.matches.filter(k[2]); if (show === "done") hits.reverse();
    kinds.forEach(function (x) { var b = button(x[1], "", function () { show = x[0]; draw(all); var n = box.querySelector('.ap-range [aria-pressed="true"]'); if (n) n.focus(); }); b.setAttribute("aria-pressed", String(x[0] === show)); add(bar, b); }); add(list, bar);
    if (!hits.length) add(list, el("p", "", show === "done" ? "No match has a result yet." : "Every match has a result.")); hits.forEach(function (m) { add(list, row(m)); }); add(box, list);
  }
  function load() { return fetch(API + "/web/admin/matches", { credentials: "include", cache: "no-store" }).then(K.read).then(function (x) { if (x.ok) draw(x.j); else if (x.status !== 403 && x.status !== 404) { box.textContent = ""; add(box, card("Matches", x.j.error)); } }).catch(function () {}); }
  function look() { if (!all && !asked && K.tab("league").getAttribute("aria-selected") === "true") { asked = true; load(); } }
  new MutationObserver(look).observe(K.tab("league"), { attributes: true, attributeFilter: ["aria-selected"] }); look();   // asked for only once the League tab is open
  setInterval(function () { if (all && !document.hidden && !busy && !document.querySelector("dialog[open]") && K.tab("league").getAttribute("aria-selected") === "true") load(); }, 60000);
})();

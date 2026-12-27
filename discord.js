/* Connect Discord on the dashboard. Shown only while the server has it switched on. */
(function () {
  "use strict";
  var API = "https://api.playbunkered.com", box = document.getElementById("pl-discord");
  if (!box) return;
  var msg = document.getElementById("dc-msg"), off = document.getElementById("dc-off"), said = document.getElementById("dc-said");
  function draw(d) {
    msg.textContent = d.connected ? "Connected as " + d.name + ". Your league team's role follows your roster. Changes take about a minute."
      : "League players need a connected Discord from January 18. You get your league team's role automatically, which opens your team's voice channel.";
    document.getElementById("dc-go").style.display = d.connected ? "none" : ""; off.hidden = !d.connected; box.hidden = false;
  }
  off.onclick = function () {
    off.disabled = true; said.textContent = "Saving.";
    fetch(API + "/web/discord/disconnect", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: "{}" })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw j.error; draw(j); said.textContent = "Disconnected. The role goes away in about a minute."; }); })
      .catch(function (why) { said.textContent = typeof why === "string" ? why : "That was not saved. Please try again."; }).then(function () { off.disabled = false; });
  };
  fetch(API + "/web/discord", { credentials: "include", cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (!d) return;
    draw(d);
    if (location.hash === "#discord" && d.connected) { said.textContent = "Your Discord is connected."; history.replaceState(null, "", location.pathname); setTimeout(function () { box.scrollIntoView({ block: "center" }); }, 400); }
  }).catch(function () {});
})();

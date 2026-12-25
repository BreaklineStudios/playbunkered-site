// Support page: are the game servers up, and which version is live.
(function () {
  var box = document.getElementById("su-stat"), text = box.querySelector("span"), build = document.getElementById("su-build");
  function show(cls, words) { box.className = "su-stat " + cls; text.textContent = words; }
  fetch("https://servers.breaklinegaming.com/v1/servers").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
    var all = d.servers || [], up = all.filter(function (s) { return s.ready; });
    if (!up.length) return show("down", "The game servers are down right now. An update may be going live.");
    show("up", up.length === all.length ? "All servers are up." : up.length + " of " + all.length + " servers are up.");
    if (up[0].build) build.textContent = "Latest version: " + up[0].build;
  }).catch(function () { show("down", "We can't reach the servers from here. Check your internet connection, then the Discord."); });
})();

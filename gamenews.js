// "In the game now" on the News page: shows the game's own news board, so it never falls behind an update. Without an answer the list in the page stays.
(function () {
  "use strict";
  var list = document.getElementById("gn-list"); if (!list) return;
  fetch("https://servers.breaklinegaming.com/v1/news", { cache: "no-store" })
    .then(function (r) { if (!r.ok) throw 0; return r.json(); })
    .then(function (d) {
      var items = (d.items || []).filter(function (x) { return x && typeof x.title === "string" && x.title.trim() && typeof x.body === "string"; }).slice(0, 6);
      if (!items.length) return;
      list.textContent = "";
      items.forEach(function (x) {
        var li = document.createElement("li"), b = document.createElement("b"), s = document.createElement("span");
        b.textContent = x.title.slice(0, 90); s.textContent = x.body.slice(0, 300); li.append(b, s); list.append(li);          // text only
      });
    }).catch(function () {});
})();

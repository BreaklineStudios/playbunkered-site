/* Play page: switch between keyboard and controller controls. */
(function () {
  "use strict";
  var b = [document.getElementById("pl-kb"), document.getElementById("pl-pad")], l = [document.getElementById("pl-kbkeys"), document.getElementById("pl-padkeys")];
  b.forEach(function (x, i) { x.addEventListener("click", function () { b.forEach(function (y, j) { y.setAttribute("aria-pressed", String(i === j)); l[j].hidden = i !== j; }); if (window.BKSay) BKSay(i ? "Showing controller controls" : "Showing keyboard and mouse controls"); }); });
})();

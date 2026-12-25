/* Roadmap totals */
// Count the roadmap items so the totals always match the lists above.
(function () {
  var all = document.querySelectorAll(".phase li"), done = document.querySelectorAll(".phase li.ok").length, wip = document.querySelectorAll(".phase li.wip").length;
  var pct = Math.round(100 * done / all.length);
  document.getElementById("pct").textContent = pct + "%";
  document.getElementById("bar").style.width = pct + "%";
  document.getElementById("nDone").textContent = done;
  document.getElementById("nWip").textContent = wip;
  document.getElementById("nPlan").textContent = all.length - done - wip;
})();

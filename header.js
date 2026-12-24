/* Header button: "Dashboard" while this browser is signed in, "Sign in" otherwise. player.js keeps only the date the sign-in runs out.
   It is a label, not a permission: the server still checks every request. */
(function () {
  "use strict";
  var b = document.querySelector("header.site .btn.signin"), until = 0;
  try { until = Number(localStorage.getItem("bk_signed_in_until")) || 0; } catch (e) {}
  if (!b || until * 1000 <= Date.now()) return;
  b.textContent = "Dashboard"; b.href = "/dashboard.html";
  if (/^\/dashboard(\.html)?$/.test(location.pathname)) b.setAttribute("aria-current", "page");
})();

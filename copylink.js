/* "Copy link" button on news posts: copies this page's address. */
(function () {
  "use strict";
  document.querySelectorAll("[data-copylink]").forEach(function (b) {
    var words = b.textContent, link = document.querySelector('link[rel="canonical"]');
    b.addEventListener("click", function () {
      function say(t) { b.textContent = t; if (window.BKSay) BKSay(t); setTimeout(function () { b.textContent = words; }, 1800); }
      if (!navigator.clipboard) { say("Copy it from the address bar"); return; }
      navigator.clipboard.writeText(link ? link.href : location.href.split("#")[0]).then(function () { say("Link copied"); }, function () { say("Copy it from the address bar"); });
    });
  });
})();

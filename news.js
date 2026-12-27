/* News posts written in the admin panel: the cards on News and the home page, and the post itself on news-post.html?p=... Everything is put on the page as text.
   window.BKSite comes from header.js: the answer of /web/site, or null when the server can't be reached. Then the posts that are part of the site still show. */
(function () {
  "use strict";
  var API = "https://api.playbunkered.com", list = document.querySelector(".stories"), home = document.querySelector("#news .news"), one = document.getElementById("np");
  var PIC = { field: ["wh_corner", "An indoor paintball field in BUNKERED"], field2: ["wh_side", "An indoor paintball field in BUNKERED"], marker: ["crbn_fpv", "First-person view of a marker and loader on an outdoor field"], mask: ["mask", "A CRBN goggle in BUNKERED"],
    loader: ["loader", "A CRBN DRV loader in BUNKERED"], christmas: ["xmas", "Merry Christmas from BUNKERED"], dashboard: ["news_signin", "A BUNKERED player dashboard"] };
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function day(t) { var e = el("time", "", new Date(t * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/New_York" })); e.dateTime = new Date(t * 1000).toISOString().slice(0, 10); return e; }
  function picture(p) { var k = PIC[p.picture]; if (!k) return null; var i = el("img"); i.src = "img/" + k[0] + ".jpg"; i.alt = k[1]; i.loading = "lazy"; return i; }
  function url(p) { return "news-post.html?p=" + encodeURIComponent(p.id); }
  // [words](page.html) becomes a link, only to the places the server allows as well.
  var OK = /^([a-z0-9-]{1,60}\.html(\?[A-Za-z0-9=_-]{1,60})?(#[A-Za-z0-9_-]{1,40})?|https:\/\/(discord\.gg\/[A-Za-z0-9-]{2,32}|store\.steampowered\.com\/app\/[0-9]{1,10}(\/[A-Za-z0-9_]{0,60}\/?)?|playbunkered\.com(\/[A-Za-z0-9\/._-]{0,80})?))$/;
  function words(to, text) {
    var re = /\[([^\]\n]+)\]\(([^)\s]+)\)/g, at = 0, m; while ((m = re.exec(text))) { if (!OK.test(m[2])) continue; to.append(text.slice(at, m.index)); var a = el("a", "", m[1]); a.href = m[2]; to.append(a); at = re.lastIndex; } to.append(text.slice(at)); return to;
  }
  // A blank line starts a new paragraph; lines starting with "- " are a list.
  window.BKPost = function (text) {
    var box = el("div", "np-body"), ul = null, p = null; text.split("\n").forEach(function (l) {
      if (/^\s*-\s+/.test(l)) { p = null; if (!ul) { ul = el("ul"); box.append(ul); } ul.append(words(el("li"), l.replace(/^\s*-\s+/, ""))); return; } ul = null;
      if (!l.trim()) { p = null; return; } if (p) p.append(el("br")); else { p = el("p"); box.append(p); } words(p, l);
    }); return box;
  };
  if (one) {
    var id = "", msg = document.getElementById("np-msg"); try { id = new URLSearchParams(location.search).get("p") || ""; } catch (e) {}
    var none = function (t) { msg.textContent = t; msg.hidden = false; };
    if (!/^[a-z0-9-]{1,60}$/.test(id)) none("That post is not here any more."); else fetch(API + "/web/news?p=" + id, { cache: "no-store" }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw j.error; return j; }); }).then(function (p) {
      msg.hidden = true; document.title = p.title + " - BUNKERED"; document.getElementById("np-title").textContent = p.title; var meta = el("div", "meta"); meta.append(el("b", "", p.tag), day(p.at)); one.append(meta);
      var i = picture(p); if (i) { i.className = "np-pic"; i.removeAttribute("loading"); one.append(i); } one.append(window.BKPost(p.text)); document.getElementById("np-acts").hidden = false;
    }).catch(function (e) { none(typeof e === "string" ? e : "This post could not be loaded. Please try again in a moment."); });
    return;
  }
  if ((!list && !home) || !window.BKSite) return;
  window.BKSite.then(function (s) {
    if (!s) return; [].forEach.call(document.querySelectorAll(".bk-post"), function (x) { x.remove(); });
    s.gone.forEach(function (id) { var a = list ? document.getElementById(id) : home.querySelector('a[href="news-' + id + '.html"]'); if (a) a.hidden = true, a.style.display = "none"; });
    s.posts.slice().reverse().forEach(function (p) {
      var i = picture(p), tag = el("span", "tag", p.tag), pic = el("div", "pic"), txt = el("div", "txt"), a, h;
      if (list) {
        a = el("article", "story bk-post"); a.id = "post-" + p.id; if (i) { h = el("a"); h.href = url(p); h.tabIndex = -1; h.setAttribute("aria-hidden", "true"); h.append(i); pic.append(h, tag); a.append(pic); }
        h = el("h2"); var l = el("a", "", p.title), more = el("a", "btn small", "Read more"); l.href = more.href = url(p); more.setAttribute("aria-label", "Read more: " + p.title); h.append(l); txt.append(day(p.at), h, el("p", "", p.intro), more); a.append(txt); list.prepend(a);
      } else {
        a = el("a", "post bk-post"); a.href = url(p); pic.append(i || picture({ picture: "field" }), tag); txt.append(day(p.at), el("h3", "", p.title), el("p", "", p.intro), el("span", "more", "Read more \u2192")); a.append(pic, txt); home.prepend(a);
      }
    });
    if (home) [].filter.call(home.children, function (x) { return !x.hidden; }).forEach(function (x, n) { x.style.display = n < 3 ? "" : "none"; });   // the home page keeps its three newest
  });
})();

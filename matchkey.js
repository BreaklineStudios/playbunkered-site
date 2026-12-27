/* The address of one match page. _robot/league_pages.py has the same rule: change both together. */
window.BKMatchKey = function (m) {
  function slug(n) { return String(n || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); }
  if (m.home.name === "TBD" || m.away.name === "TBD" || !slug(m.home.name) || !slug(m.away.name)) return "";
  return (m.stage === "regular" ? "week" + (m.week + 1) : m.stage === "tiebreak" ? "tiebreak" : slug(m.stage) + "-game" + m.game) + "-" + slug(m.home.name) + "-vs-" + slug(m.away.name);
};
/* A playoff game's series: how many wins it takes, whether this game was never needed, and whether it is only played if the series gets that far. */
window.BKSeries = function (d, m) {
  var s = ((d.playoffs || {}).series || []).filter(function (x) { return x.id === m.stage; })[0]; if (!s) return null;
  var games = d.matches.filter(function (x) { return x.stage === m.stage; }).length, to = Math.floor((s.best_of || games || 3) / 2) + 1, played = s.wins_home + s.wins_away;
  return { to: to, over: !m.result && !!s.winner, maybe: !m.result && !s.winner && m.game > played + to - Math.max(s.wins_home, s.wins_away) };
};

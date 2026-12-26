/* The address of one match page. _robot/league_pages.py has the same rule: change both together. */
window.BKMatchKey = function (m) {
  function slug(n) { return String(n || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); }
  if (m.home.name === "TBD" || m.away.name === "TBD" || !slug(m.home.name) || !slug(m.away.name)) return "";
  return (m.stage === "regular" ? "week" + (m.week + 1) : m.stage === "tiebreak" ? "tiebreak" : slug(m.stage) + "-game" + m.game) + "-" + slug(m.home.name) + "-vs-" + slug(m.away.name);
};

"""Makes one page and one link picture per league team and per league match, from the public league lists. Runs every hour on GitHub (see league-pages.yml) and can be run by hand:
    python league_pages.py FOLDER          FOLDER is the website; its team.html and match.html are the templates
It holds no passwords, reads only public addresses, and writes only team-*.html, match-*.html, their pictures, small copies of the team logos, and the list of known pages inside team.html and match.html.
The pages always show live numbers; only the preview (title, words, picture) is made here. Nothing changed in the league means nothing changes here. No player names."""
import datetime, glob, hashlib, html, io, json, os, re, sys, urllib.request
SITE, TEAMS, MATCHES, LOGO = "https://playbunkered.com", "https://servers.breaklinegaming.com/v1/league/standings", "https://api.playbunkered.com/web/schedule", "https://servers.breaklinegaming.com/v1/teams/logo/%s.png"
MAY = re.compile(r"(team|match)(-[a-z0-9-]+)?\.html|img/share/(team|match)-[a-z0-9-]+\.jpg|img/teams/[0-9a-f]{16}\.webp"); STAGE = {"semi1": "Semi-final 1", "semi2": "Semi-final 2", "final": "The final", "tiebreak": "Tiebreak"}
BLOCK = re.compile(r"<!-- share -->.*?<!-- /share -->\n", re.S); MOST_GONE = 5


def get(u, limit=3_000_000):
    with urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"}), timeout=20) as r: b = r.read(limit + 1)
    if len(b) > limit: raise SystemExit("Too large: " + u)
    return b
def slug(n): return re.sub("[^a-z0-9]+", "-", str(n or "").lower()).strip("-")
def rgb(v, other): return tuple(int(v[i:i + 2], 16) for i in (0, 2, 4)) if isinstance(v, str) and re.fullmatch("[0-9a-fA-F]{6}", v) else other
def colours(t): c = t.get("colours") or {}; return rgb(c.get("primary"), (227, 22, 27)), rgb(c.get("secondary"), (35, 95, 138))
def look(x): return hashlib.md5(json.dumps(x, sort_keys=True).encode()).hexdigest()[:8]
def eastern(t):
    """(date, clock) in US Eastern time. Summer time runs from the second Sunday of March to the first Sunday of November, 2 AM."""
    u = datetime.datetime(1970, 1, 1) + datetime.timedelta(seconds=t); sunday = lambda m, n: (d := datetime.datetime(u.year, m, 1)) + datetime.timedelta(days=(6 - d.weekday()) % 7 + 7 * n)
    summer = sunday(3, 1) + datetime.timedelta(hours=7) <= u < sunday(11, 0) + datetime.timedelta(hours=6); e = u - datetime.timedelta(hours=4 if summer else 5)
    return e, f"{e.hour % 12 or 12}{':%02d' % e.minute if e.minute else ''} {'PM' if e.hour > 11 else 'AM'}"
def match_key(m):   # matchkey.js has the same rule: change both together
    h, a = slug(m["home"]["name"]), slug(m["away"]["name"])
    if "TBD" in (m["home"]["name"], m["away"]["name"]) or not h or not a: return ""
    return ("week%d" % (m["week"] + 1) if m["stage"] == "regular" else "tiebreak" if m["stage"] == "tiebreak" else "%s-game%d" % (slug(m["stage"]), m["game"])) + f"-{h}-vs-{a}"
def stage(m): return "Week %d" % (m["week"] + 1) if m["stage"] == "regular" else STAGE.get(m["stage"], "Playoffs") + ("" if m["stage"] == "tiebreak" else ", game %d" % m["game"])


class Site:
    def __init__(self, folder): self.d = folder; self.changed = []
    def path(self, n):
        if not MAY.fullmatch(n): raise SystemExit("Not allowed to touch " + n)
        return os.path.join(self.d, *n.split("/"))
    def read(self, n): return open(self.path(n), encoding="utf-8", newline="").read() if os.path.exists(self.path(n)) else ""
    def write(self, n, s):
        if s != self.read(n): open(self.path(n), "w", encoding="utf-8", newline="").write(s); self.changed.append(n)
    def picture(self, n, im): im.convert("RGB").save(self.path(n), quality=86, optimize=True); self.changed.append(n)
    def drop(self, n):
        if os.path.exists(self.path(n)): os.remove(self.path(n)); self.changed.append("removed " + n)
    def art(self, n): return os.path.join(self.d, *n.split("/"))


# ---------------------------------------------------------------- pictures
def base(s):
    from PIL import Image, ImageOps
    im = ImageOps.fit(Image.open(s.art("img/wh_corner.jpg")).convert("RGB"), (1200, 630), 3).convert("RGBA"); im.alpha_composite(Image.new("RGBA", im.size, (7, 8, 12, 212))); return im
def font(s, n): from PIL import ImageFont; return ImageFont.truetype(s.art("fonts/BarlowSemiCondensed-Bold.ttf"), n)
def glow(im, c, strength, reach, right=False):
    from PIL import Image
    W, H = im.size; g = Image.new("L", (W, 1)); [g.putpixel((x, 0), int(strength * max(0, 1 - (W - x if right else x) / reach))) for x in range(W)]; im.paste(Image.new("RGBA", im.size, c + (255,)), (0, 0), g.resize(im.size))
def badge(s, t, size):
    from PIL import Image, ImageOps
    own = re.fullmatch("[0-9a-f]{16}", t.get("logo") or ""); l = Image.open(io.BytesIO(get(LOGO % t["logo"])) if own else s.art("press/bunkered-icon-color.png")).convert("RGBA"); return ImageOps.contain(l.crop(l.getbbox() or (0, 0) + l.size), (size, size), 3)
def mark(s):
    from PIL import Image
    m = Image.open(s.art("img/title.png")).convert("RGBA"); m = m.crop(m.getbbox()); m.thumbnail((230, 80), 3); return m
def stripe(d, a, b): d.rectangle((0, 618, 600, 630), fill=a); d.rectangle((600, 618, 1200, 630), fill=b)
def team_picture(s, t):
    from PIL import ImageDraw
    a, b = colours(t); im = base(s); glow(im, a, 120, 760); d = ImageDraw.Draw(im); l = badge(s, t, 310); d.rectangle((60, 135, 420, 495), fill=(7, 8, 12, 235), outline=(255, 255, 255, 60), width=2); im.alpha_composite(l, (240 - l.width // 2, 315 - l.height // 2)); name = t["name"].upper(); size = 120
    while d.textlength(name, font(s, size)) > 690 and size > 40: size -= 4
    d.text((470, 200), "BUNKERED LEAGUE", font=font(s, 32), fill="#cfd3dc"); d.text((470, 238), name, font=font(s, size), fill="white"); d.text((470, 246 + int(size * 1.2)), "ROSTER, RECORD AND RANKS", font=font(s, 36), fill="#ff5a5e")
    m = mark(s); im.alpha_composite(m, (1150 - m.width, 590 - m.height)); stripe(d, a, b); return im
def match_picture(s, m):
    from PIL import ImageDraw
    r, (a, _), (b, _) = m["result"], colours(m["home"]), colours(m["away"]); im = base(s); glow(im, a, 130, 560); glow(im, b, 130, 560, True); d = ImageDraw.Draw(im); mid = lambda y, t, f, c, x=600: d.text((x - d.textlength(t, f) / 2, y), t, font=f, fill=c)
    for k, x in (("home", 235), ("away", 965)):
        t = m[k]; l = badge(s, t, 280); im.alpha_composite(l, (x - l.width // 2, 265 - l.height // 2)); n = t["name"].upper(); size = 58
        while d.textlength(n, font(s, size)) > 400 and size > 20: size -= 2
        mid(430, n, font(s, size), "white" if not r or r["winner"] == k else "#9aa2af", x)
    mid(60, stage(m).upper(), font(s, 36), "#cfd3dc"); e, clock = eastern(m["time"])
    if not r: mid(195, "VS", font(s, 130), "white"); mid(345, e.strftime("%a, %b ").upper() + str(e.day), font(s, 42), "#ff5a5e"); mid(392, clock + " EASTERN", font(s, 32), "#cfd3dc")
    elif not r["winner"]: mid(245, "FORFEIT", font(s, 74), "white"); mid(345, "BOTH TEAMS", font(s, 42), "#ff5a5e")
    else: mid(195, "%d - %d" % tuple(r["score"]), font(s, 130), "white"); mid(345, "FORFEIT" if r["forfeit"] else "FINAL", font(s, 42), "#ff5a5e")
    g = mark(s); im.alpha_composite(g, (600 - g.width // 2, 594 - g.height)); stripe(d, a, b); return im


# ---------------------------------------------------------------- pages
def share(title, words, pic, v, alt):
    e = lambda x: html.escape(x, quote=True)
    return "<!-- share -->\n" + "\n".join(['<meta name="robots" content="noindex">', '<meta property="og:type" content="website">', '<meta property="og:site_name" content="BUNKERED">', f'<meta property="og:title" content="{e(title)}">', f'<meta property="og:description" content="{e(words)}">',
        f'<meta property="og:image" content="{SITE}/img/share/{pic}.jpg?v={v}">', '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">', f'<meta property="og:image:alt" content="{e(alt)}">', '<meta name="twitter:card" content="summary_large_image">', '<meta name="theme-color" content="#e3161b">']) + "\n<!-- /share -->\n"
def once(s, a, b):
    if s.count(a) != 1: raise SystemExit("The template changed: expected this once: " + a)
    return s.replace(a, b)
def template(s, kind, known):
    """team.html or match.html with its list of known pages refreshed."""
    old = s.read(kind + ".html"); tag = '<meta name="%s-pages" content="%s">\n'; pat = re.compile(tag % (kind, "[a-z0-9 -]*"))
    if len(pat.findall(old)) != 1 or len(BLOCK.findall(old)) != 1: raise SystemExit(f"{kind}.html is not the template this expects")
    new = pat.sub(tag % (kind, " ".join(known)), old); s.write(kind + ".html", new); return new
def version(s, n): m = re.search(r'og:image" content="[^"]*\?v=([0-9a-f]+)"', s.read(n)); return m[1] if m else ""
def make(s, kind, items):
    """items: {key: (title, share title, words, alt text, page description, looks, draw, name shown before the page loads)}"""
    have = {os.path.basename(p)[len(kind) + 1:-5] for p in glob.glob(os.path.join(s.d, kind + "-*.html"))}; gone = have - set(items)
    if kind == "team" and len(gone) > MOST_GONE: raise SystemExit(f"{len(gone)} teams would disappear at once, so nothing was changed: " + ", ".join(sorted(gone)))
    v = {k: look(x[5]) for k, x in items.items()}; todo = [k for k in items if version(s, f"{kind}-{k}.html") != v[k] or not os.path.exists(s.path(f"img/share/{kind}-{k}.jpg"))]; drawn = {k: items[k][6]() for k in todo}   # every picture is ready before anything is written
    page = template(s, kind, sorted(items))
    for k, (title, st, words, alt, desc, _, _, name) in items.items():
        e = html.escape; p = once(once(page, *{"team": ("<title>Team - BUNKERED</title>", f"<title>{e(title)} - BUNKERED</title>"), "match": ("<title>Match - BUNKERED</title>", f"<title>{e(title)} - BUNKERED</title>")}[kind]), {"team": 'content="A team in the BUNKERED league."', "match": 'content="A match in the BUNKERED league."'}[kind], f'content="{e(desc)}"')
        p = once(p, {"team": '<span id="tm-name">Loading team</span>', "match": '<h1 id="mt-title">Loading match</h1>'}[kind], {"team": f'<span id="tm-name">{e(name)}</span>', "match": f'<h1 id="mt-title">{e(name)}</h1>'}[kind]); block = share(st, words, f"{kind}-{k}", v[k], alt)
        s.write(f"{kind}-{k}.html", BLOCK.sub(lambda _: block, p))
        if k in drawn: s.picture(f"img/share/{kind}-{k}.jpg", drawn[k])
    for k in sorted(gone): s.drop(f"{kind}-{k}.html"); s.drop(f"img/share/{kind}-{k}.jpg")
def teams(s, data):
    out = {}
    for t in sorted((t for t in data["all_teams"] if isinstance(t.get("name"), str) and slug(t["name"])), key=lambda t: slug(t["name"])):
        n = t["name"]; out.setdefault(slug(n), (n, n, f"{n} in the BUNKERED league. See the roster size, division ranks and league record.", f"The {n} logo and name", f"{n} in the BUNKERED league.", [n, t.get("logo"), t.get("colours")], lambda t=t: team_picture(s, t), n))
    if not out: raise SystemExit("The team list came back empty, so nothing was changed.")
    return out
def matches(s, data):
    out = {}; won = {x["id"] for x in (data.get("playoffs") or {}).get("series", []) if x["winner"]}
    for m in data["matches"]:
        k = match_key(m)
        if not k or m["stage"] in won and not m["result"]: continue   # a third game that is not needed gets no page
        h, a, r, (e, clock) = m["home"]["name"], m["away"]["name"], m["result"], eastern(m["time"]); title = f"{h} vs {a}"; part = f"{stage(m)} of the BUNKERED league."
        if not r: words = f"{e.strftime('%A, %B')} {e.day}, {clock} Eastern. {part}"
        elif not r["winner"]: words = f"Both teams forfeited. {part}"
        else: words = f"Final score: {h} {r['score'][0]}, {a} {r['score'][1]}{' (forfeit)' if r['forfeit'] else ''}. {part}"
        looks = [stage(m), m["time"], r and [r["winner"], r["score"], r["forfeit"]]] + [[t["name"], t.get("logo"), t.get("colours")] for t in (m["home"], m["away"])]
        out.setdefault(k, (title, title, words, f"The logos of {h} and {a}", f"{title}, {stage(m)} of the BUNKERED league.", looks, lambda m=m: match_picture(s, m), title))
    return out
def logos(s, data):
    """Small copies of the team logos for the web pages. A logo that cannot be read is skipped: the pages then use the full one from the game server."""
    from PIL import Image
    want = {t["logo"] for t in data["all_teams"] if isinstance(t.get("logo"), str) and re.fullmatch("[0-9a-f]{16}", t["logo"])}; os.makedirs(s.art("img/teams"), exist_ok=True)
    for i in sorted(want):
        n = f"img/teams/{i}.webp"
        if os.path.exists(s.path(n)): continue
        try:
            im = Image.open(io.BytesIO(get(LOGO % i, 600_000))); im.load(); im = im.convert("RGBA"); im.thumbnail((240, 240), 3); b = io.BytesIO(); im.save(b, "WEBP", quality=85, method=6)
        except (Exception, SystemExit) as e: print("Logo skipped:", i, type(e).__name__); continue
        with open(s.path(n), "wb") as f: f.write(b.getvalue())
        s.changed.append(n)
    for p in sorted(glob.glob(os.path.join(s.d, "img", "teams", "*.webp"))):
        if os.path.basename(p)[:-5] not in want: s.drop("img/teams/" + os.path.basename(p))
def main(folder, team_data=None, match_data=None):
    s = Site(folder); team_data = team_data or json.loads(get(TEAMS)); t = teams(s, team_data); d = match_data or json.loads(get(MATCHES)); m = matches(s, d)
    if not isinstance(d["matches"], list): raise SystemExit("The schedule is not readable, so nothing was changed.")
    make(s, "team", t); logos(s, team_data)
    if m: make(s, "match", m)   # between seasons the old match pages stay
    print(len(t), "teams,", len(m), "matches.", "Changed: " + ", ".join(s.changed) if s.changed else "Nothing changed."); return s.changed
if __name__ == "__main__": main(sys.argv[1] if len(sys.argv) > 1 else ".")

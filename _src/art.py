"""Animated SVG banners (900x600) for the BPO and Manpower services.

Drawn in code so they stay sharp at every size, weigh little and can move.
build.py drops them in wherever site.html says <!--ART:bpo--> or <!--ART:manpower-->.
CSS motion lives in enhance.css (.art .a-*). Ids carry a prefix so both fit on one page.
"""

HEAD = "'Space Grotesk',Inter,system-ui,sans-serif"
BODY = "Inter,system-ui,sans-serif"
INK, SOFT = "#101A33", "#51607A"

SKIN = {"a": ("#FFD3AE", "#E3A378"), "b": ("#F2BC90", "#CF8D62"), "c": ("#DFA476", "#B5744B")}
TILE = [("#A855F7", "#6D28D9"), ("#3DA8FF", "#1148C9"), ("#34D399", "#0E8F5E"), ("#FFB04A", "#F0641E")]

# 24x24 line icons
ICON = {
    "pin": '<path d="M12 21s-7-6.500-7-12a7 7 0 0 1 14 0c0 5.500-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    "headset": '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/><path d="M19 20c0 1.5-2 2.5-6 2.5"/>',
    "chat": '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 21l1.7-5A8 8 0 1 1 21 12Z"/><path d="M9 12h.01M13 12h.01M17 12h.01"/>',
    "mail": '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    "doc": '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
    "people": '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.6 2.7-5.6 6-5.6s6 2 6 5.6"/><circle cx="17" cy="9" r="2.4"/><path d="M16.5 14.5c2.7.2 4.5 2 4.5 4.8"/>',
    "shield": '<path d="M12 3 4.5 6v6c0 4.6 3.2 7.8 7.5 9 4.3-1.2 7.5-4.4 7.5-9V6z"/><path d="m8.8 12 2.3 2.3 4.2-4.4"/>',
    "laptop": '<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M2.5 19h19l-2-4h-15z"/>',
    "cap": '<path d="m12 5 10 4-10 4L2 9z"/><path d="M6 11.5V16c3.5 2.6 8.500 2.6 12 0v-4.5M22 9v5"/>',
    "wifi": '<path d="M2.5 9a15 15 0 0 1 19 0M6 13a10 10 0 0 1 12 0M9.5 16.5a5 5 0 0 1 5 0"/><path d="M12 20h.01"/>',
    "camera": '<path d="M3 7h13l5 3v6H3z"/><circle cx="9" cy="11.500" r="2.3"/><path d="M8 16v4h8"/>',
    "printer": '<path d="M7 9V3h10v6M7 18H4v-8h16v8h-3"/><path d="M7 14h10v7H7z"/>',
}


class Art:
    def __init__(self, prefix):
        self.p, self.defs, self.out = prefix, [], []

    def grad(self, a, b, x2=0, y2=1, a_op=1, b_op=1):
        gid = "%s-g%d" % (self.p, len(self.defs))
        self.defs.append('<linearGradient id="%s" x1="0" y1="0" x2="%s" y2="%s"><stop offset="0" stop-color="%s" stop-opacity="%s"/>'
                         '<stop offset="1" stop-color="%s" stop-opacity="%s"/></linearGradient>' % (gid, x2, y2, a, a_op, b, b_op))
        return "url(#%s)" % gid

    def radial(self, a, b, a_op=1, b_op=1, cx=".5", cy=".5"):
        gid = "%s-g%d" % (self.p, len(self.defs))
        self.defs.append('<radialGradient id="%s" cx="%s" cy="%s"><stop offset="0" stop-color="%s" stop-opacity="%s"/>'
                         '<stop offset="1" stop-color="%s" stop-opacity="%s"/></radialGradient>' % (gid, cx, cy, a, a_op, b, b_op))
        return "url(#%s)" % gid

    def add(self, *bits):
        self.out.extend(bits)

    def svg(self, label):
        return ('<svg class="art" viewBox="0 0 900 600" role="img" aria-label="%s" xmlns="http://www.w3.org/2000/svg"><defs>%s</defs>%s</svg>'
                % (label, "".join(self.defs), "".join(self.out)))


def text(x, y, s, size=13, fill=SOFT, weight=500, anchor="start", family=BODY, fit=0):
    squeeze = ' textLength="%d" lengthAdjust="spacingAndGlyphs"' % fit if fit and len(s) * size * .56 > fit else ""
    return '<text x="%s" y="%s" font-family="%s" font-size="%s" font-weight="%s" fill="%s" text-anchor="%s"%s>%s</text>' % (
        x, y, family, size, weight, fill, anchor, squeeze, s)


def rect(x, y, w, h, r=0, fill="#fff", extra=""):
    return '<rect x="%s" y="%s" width="%s" height="%s" rx="%s" fill="%s"%s/>' % (x, y, w, h, r, fill, extra)


def oval(cx, cy, rx, ry, fill, extra=""):
    return '<ellipse cx="%s" cy="%s" rx="%s" ry="%s" fill="%s"%s/>' % (cx, cy, rx, ry, fill, extra)


def path(d, fill="none", extra=""):
    return '<path d="%s" fill="%s"%s/>' % (d, fill, extra)


def line(d, color, width, extra=""):
    return path(d, "none", ' stroke="%s" stroke-width="%s" stroke-linecap="round" stroke-linejoin="round"%s' % (color, width, extra))


def moving(cls, delay, inner):
    return '<g class="a-%s" style="animation-delay:%ss">%s</g>' % (cls, delay, inner)


def icon(name, x, y, size=24, stroke="#1368E8"):
    return ('<g transform="translate(%s %s) scale(%.3f)" fill="none" stroke="%s" stroke-width="1.9" '
            'stroke-linecap="round" stroke-linejoin="round">%s</g>') % (x, y, size / 24, stroke, ICON[name])


def shadowed(x, y, w, h, r=16):
    """A white card with a soft shadow (stacked rects: cheaper to animate than a blur filter)."""
    return (rect(x - 3, y + 4, w + 6, h + 6, r + 3, "#3B5BC4", ' opacity=".05"')
            + rect(x - 1, y + 3, w + 2, h + 3, r + 1, "#3B5BC4", ' opacity=".08"')
            + rect(x, y, w, h, r, "#fff", ' stroke="#DCE6FF"'))


def chip(art, x, y, w, icon_name, title, sub, colors, delay):
    return moving("float", delay, shadowed(x, y, w, 58)
                  + rect(x + 10, y + 11, 36, 36, 12, art.grad(*colors)) + icon(icon_name, x + 17, y + 18, 22, "#fff")
                  + text(x + 54, y + 26, title, 13, INK, 700, fit=w - 62) + text(x + 54, y + 43, sub, 11, fit=w - 62))


def backdrop(art):
    art.add(rect(0, 0, 900, 600, 0, art.grad("#FFFFFF", "#DCE6FF", 1, 1)))
    for cx, cy, r, color, delay in ((660, 150, 240, "#7CC4FF", 0), (880, 380, 190, "#B69CFF", -4), (90, 560, 190, "#7CC4FF", -7), (330, 20, 130, "#FFC79A", -2)):
        art.add(moving("drift", delay, oval(cx, cy, r, r, art.radial(color, color, .45, 0))))
    # city on the horizon
    city = "".join(rect(x, 420 - h, w, h, 3) for x, w, h in ((416, 30, 80), (450, 22, 132), (478, 34, 100), (772, 26, 118), (802, 36, 86), (842, 24, 150), (870, 30, 104)))
    art.add('<g opacity=".34" fill="%s">%s</g>' % (art.grad("#8FAEF2", "#DCE6FF"), city.replace(' fill="#fff"', "")))
    # clouds
    for x, y, s, delay in ((420, 118, 1, 0), (826, 232, .75, -5)):
        puff = oval(x, y, 34 * s, 17 * s, "#fff") + oval(x + 27 * s, y - 9 * s, 24 * s, 19 * s, "#fff") + oval(x + 52 * s, y + 1 * s, 30 * s, 15 * s, "#fff")
        art.add(moving("drift", delay, '<g opacity=".8">%s</g>' % puff))
    # floating specks
    for i, (x, y, r, c) in enumerate(((398, 70, 4, "#6D28D9"), (610, 30, 3, "#1368E8"), (884, 150, 5, "#00B4FF"), (388, 300, 3, "#FF8A3D"), (862, 318, 3, "#6D28D9"), (408, 420, 4, "#16A34A"))):
        art.add(moving("float", -i * .8, oval(x, y, r, r, c, ' opacity=".55"')))


def platform(art, cx=652, cy=416):
    beam = art.grad("#4FB6FF", "#4FB6FF", 0, 1, 0, .34)
    for i, (dx, w) in enumerate(((-168, 36), (-60, 56), (44, 30), (140, 44))):
        art.add(moving("beam", -i * .9, rect(cx + dx, cy - 190, w, 190, 0, beam)))
    art.add(oval(cx, cy + 22, 238, 46, "#3B5BC4", ' opacity=".10"'))
    art.add(path("M%d %d v16 a232 42 0 0 0 464 0 v-16z" % (cx - 232, cy), art.grad("#7EA2F5", "#3F63CF")))
    art.add(oval(cx, cy, 232, 42, art.grad("#FFFFFF", "#CFE0FF")))
    art.add(oval(cx, cy, 198, 33, "none", ' stroke="%s" stroke-width="4"' % art.grad("#A855F7", "#00B4FF", 1, 0)))
    art.add(oval(cx, cy, 218, 38, "none", ' class="a-ring" stroke="#00B4FF" stroke-width="2.5" stroke-dasharray="60 34"'))
    art.add(oval(cx, cy, 165, 26, art.radial("#4FB6FF", "#4FB6FF", .6, 0)))


def plant(art, x, y, s, delay):
    leaf = art.grad("#5BD08C", "#12804F")
    leaves = "".join(path("M0 -26 C%d %d %d %d %d %d C%d %d %d %d 0 -26z" % pts, leaf) for pts in (
        (-10, -54, -34, -62, -36, -66, -34, -40, -16, -28),
        (10, -56, 32, -66, 36, -70, 36, -44, 18, -28),
        (-16, -60, -8, -84, 2, -92, 14, -72, 8, -48),
        (-20, -34, -36, -42, -42, -38, -32, -22, -14, -22),
        (20, -34, 36, -42, 42, -38, 32, -22, 14, -22)))
    pot = path("M-19 -28h38l-6 28h-26z", art.grad("#FFFFFF", "#C9D6F5")) + rect(-22, -32, 44, 8, 4, "#fff")
    art.add('<g transform="translate(%s %s) scale(%s)">%s%s</g>' % (x, y, s, moving("sway", delay, leaves), pot))


def face(art, skin, hair, style, cy=-214):
    light, dark = SKIN[skin]
    out = []
    if style == "long":
        out.append(path("M-31 %d C-38 %d 38 %d 31 %d L36 %d Q22 %d 12 %d L-12 %d Q-22 %d -36 %dz"
                        % (cy - 6, cy - 50, cy - 50, cy - 6, cy + 40, cy + 52, cy + 34, cy + 34, cy + 52, cy + 40), hair))
    if style == "bun":
        out.append(oval(0, cy - 38, 13, 12, hair))
    out.append(rect(-9, cy + 18, 18, 18, 7, dark))
    out.append(oval(-25, cy + 2, 5, 7, dark) + oval(25, cy + 2, 5, 7, dark))
    out.append(oval(0, cy, 25, 28, art.radial(light, dark, cx=".4", cy=".36")))
    if style in ("long", "bun"):
        out.append(path("M-27 %d C-29 %d -12 %d 2 %d C20 %d 31 %d 27 %d C20 %d 14 %d 8 %d C2 %d -14 %d -27 %dz"
                        % (cy - 1, cy - 28, cy - 37, cy - 36, cy - 36, cy - 20, cy - 1, cy - 10, cy - 20, cy - 25, cy - 15, cy - 9, cy - 1), hair))
    else:
        out.append(path("M-26 %d C-31 %d -12 %d 4 %d C22 %d 31 %d 26 %d C22 %d 18 %d 14 %d C4 %d -12 %d -23 %d Z"
                        % (cy - 3, cy - 31, cy - 41, cy - 38, cy - 37, cy - 21, cy - 1, cy - 14, cy - 19, cy - 22, cy - 12, cy - 10, cy - 11), hair))
    out.append(line("M-16 %dq6 -4 12 -1M4 %dq6 -3 12 1" % (cy - 6, cy - 7), "#3B2417", 2.4))
    eyes = "".join(oval(x, cy + 2, 3.4, 4.2, "#2B1B12") + oval(x + 1.2, cy + .4, 1.2, 1.4, "#fff") for x in (-10, 10))
    out.append(moving("eye", 0, eyes))
    out.append(line("M1 %dq3 6 -2 8" % (cy + 4), dark, 2))
    out.append(path("M-9 %dq9 11 18 0z" % (cy + 16), "#fff", ' stroke="#9A4A3A" stroke-width="1.6" stroke-linejoin="round"'))
    out.append(oval(-16, cy + 12, 5, 3, "#F4846F", ' opacity=".35"') + oval(16, cy + 12, 5, 3, "#F4846F", ' opacity=".35"'))
    return "".join(out)


def human(art, x, y, s, shirt, skin="a", hair="#2B1B12", style="short", pose="down", wear=(), pants=("#33477F", "#1B2A55"), legs=True, delay=0):
    """A figure standing with the middle of its feet at (x, y). shirt = (light, dark)."""
    light, dark = SKIN[skin]
    cloth = art.grad(shirt[0], shirt[1], 1, .5)
    arm = lambda d, hand: line(d, shirt[1], 17) + line(d, shirt[0], 9, ' opacity=".55"') + oval(hand[0], hand[1], 8.5, 9, light)
    out, front = [], []
    if pose == "down":
        out.append(arm("M-32 -166Q-49 -144 -47 -110", (-47, -102)) + arm("M32 -166Q49 -144 47 -110", (47, -102)))
    elif pose == "crossed":
        front.append(arm("M-32 -166Q-50 -130 -24 -128L18 -140", (21, -141)) + arm("M32 -166Q50 -128 24 -122L-18 -132", (-21, -133)))
    elif pose == "tablet":
        front.append(rect(-24, -156, 48, 38, 6, "#14213F") + rect(-20, -152, 40, 30, 3, art.grad("#BFE3FF", "#6FB6FF"))
                     + line("M-13 -130v-8M-4 -130v-15M5 -130v-11M14 -130v-18", "#1148C9", 4)
                     + arm("M-32 -166Q-50 -136 -26 -126", (-23, -125)) + arm("M32 -166Q50 -136 26 -126", (23, -125)))
    elif pose == "wave":
        out.append(arm("M32 -166Q49 -144 47 -110", (47, -102)))
        front.append('<g>%s<animateTransform attributeName="transform" type="rotate" values="0 -32 -166;-12 -32 -166;5 -32 -166;0 -32 -166" dur="2.4s" repeatCount="indefinite"/></g>'
                     % arm("M-32 -166Q-58 -152 -54 -184", (-54, -193)))
    elif pose == "type":
        out.append(arm("M-32 -166Q-58 -134 -46 -112", (-42, -108)) + arm("M32 -166Q58 -134 46 -112", (42, -108)))
    if legs:
        pant = art.grad(pants[0], pants[1], 1, 0)
        out.append(path("M-30 -110h28l-4 100h-18z", pant) + path("M2 -110h28l-6 100h-18z", pant))
        out.append(path("M-27 -12h19v12h-27q-4 -10 8 -12z", "#14213F") + path("M8 -12h19q12 2 8 12h-27z", "#14213F"))
    out.append(path("M-38 -156C-37 -176 -22 -186 0 -186C22 -186 37 -176 38 -156L31 -106Q0 -98 -31 -106Z", cloth))
    out.append(path("M-11 -186Q0 -172 11 -186Z", light))
    if "tie" in wear:
        out.append(path("M-18 -185L0 -156L18 -185Q0 -180 -18 -185Z", "#fff") + path("M-5 -172h10l4 40-9 13-9-13z", art.grad("#3DA8FF", "#1148C9")))
    if "vest" in wear:
        out.append(path("M-34 -168L-15 -184L-9 -105L-31 -106L-37 -150ZM34 -168L15 -184L9 -105L31 -106L37 -150Z", art.grad("#FFB04A", "#F0641E")))
        out.append(line("M-33 -138H-13M13 -138H33M-32 -122H-12M12 -122H32", "#FFF6B8", 6))
    if "apron" in wear:
        out.append(line("M-16 -184L-18 -160M16 -184L18 -160", "#DDF7E8", 5) + path("M-22 -160h44l7 82h-58z", art.grad("#FFFFFF", "#CFF1DD")) + rect(-14, -132, 28, 20, 5, "#B9E8CD"))
    if "badge" in wear:
        out.append(path("M19 -160l13 4v9c0 8-6 13-13 16-7-3-13-8-13-16v-9z", art.grad("#FFE38A", "#F2A900")) + line("M-34 -108H34", "#0B1224", 9) + rect(-7, -113, 14, 10, 2, "#FFC83D"))
    if "id" in wear:
        out.append(line("M-10 -184L14 -146L20 -184", "#FF8A3D", 3) + rect(6, -148, 18, 24, 3, "#fff", ' stroke="#C9D6F5"') + oval(15, -140, 4, 4, "#1368E8") + line("M10 -130h10", "#9AAAD4", 2))
    out.append(face(art, skin, hair, style))
    if "cap" in wear:
        out.append(path("M-30 -232c2 -22 15 -30 30 -30s28 8 30 30z", art.grad("#22325F", "#0B1224")) + rect(-33, -236, 66, 9, 4, "#0B1224") + oval(0, -250, 6, 6, "#FFC83D"))
    if "helmet" in wear:
        out.append(path("M-30 -230c0 -27 14 -38 30 -38s30 11 30 38z", art.grad("#FFD15C", "#F29A0B")) + rect(-37, -234, 74, 10, 5, "#E8890A") + line("M0 -266v30", "#FFE08A", 6))
    if "hkcap" in wear:
        out.append(path("M-29 -230c3 -22 15 -30 29 -30s26 8 29 30q-29 -12 -58 0z", art.grad("#4ADE94", "#0E8F5E")))
    if "headset" in wear:
        out.append(line("M-29 -214a29 33 0 0 1 58 0", "#14213F", 6) + rect(-35, -224, 13, 24, 6, "#14213F") + rect(22, -224, 13, 24, 6, "#14213F")
                   + line("M27 -202q-1 16 -18 17", "#14213F", 3.5) + rect(0, -190, 13, 9, 4, "#14213F") + oval(28.5, -212, 3, 3, "#00E0FF", ' class="a-blink"'))
    out.extend(front)
    if "wrench" in wear:
        out.append(line("M47 -100l10 34", "#8FA1C7", 8) + line("M52 -62a9 9 0 1 0 14 -5", "#8FA1C7", 6))
    if "toolbox" in wear:
        out.append(line("M36 -96q11 -16 24 0", "#14213F", 5) + rect(26, -92, 46, 32, 6, art.grad("#FFB04A", "#F0641E")) + rect(26, -80, 46, 5, 0, "#C2500F") + rect(44, -84, 10, 12, 3, "#FFE1B8"))
    if "mop" in wear:
        out.append(line("M49 -150L56 -12", "#B98A55", 6) + path("M40 -14h32l4 14h-40z", art.grad("#BFE3FF", "#6FB6FF")))
    shade = oval(x, y, 44 * s, 8 * s, "#1B2A55", ' opacity=".18"') if legs else ""
    return shade + '<g transform="translate(%s %s) scale(%s)">%s</g>' % (x, y, s, moving("breathe", delay, "".join(out)))


def headline(art, badge_icon, badge, line1, line2, copy, checks):
    width = 66 + int(len(badge) * 8.6)
    art.add(shadowed(34, 30, width, 46, 23))
    art.add(oval(57, 53, 23, 23, art.grad("#6D28D9", "#1368E8", 1, 1)) + icon(badge_icon, 45, 41, 24, "#fff"))
    art.add(text(90, 58, badge, 15, INK, 700, family=HEAD, fit=width - 66))
    art.add(text(34, 138, line1, 42, INK, 700, family=HEAD, fit=360))
    art.add(text(34, 186, line2, 42, art.grad("#7C3AED", "#00A6FF", 1, 0), 700, family=HEAD, fit=360))
    for i, s in enumerate(copy):
        art.add(text(36, 224 + i * 23, s, 14.5, fit=340))
    for i, s in enumerate(checks):
        y = 310 + i * 36
        art.add(moving("rise", .2 + i * .15, shadowed(34, y - 4, 290, 28, 14) + oval(50, y + 10, 9, 9, art.grad("#34D399", "#0E8F5E"))
                       + line("M46 %dl3 3 6-6" % (y + 10), "#fff", 2.2) + text(68, y + 15, s, 12.5, INK, 600, fit=246)))


def tiles(art, items):
    for i, (icon_name, title, sub) in enumerate(items):
        x, y, (c1, c2) = 29 + i * 214, 468, TILE[i]
        art.add(moving("rise", .35 + i * .15,
                       shadowed(x, y, 200, 116, 18) + rect(x, y, 200, 116, 18, art.grad(c1, c2, 0, 1, .09, 0))
                       + rect(x + 80, y + 12, 40, 40, 13, art.grad(c1, c2, 1, 1)) + icon(icon_name, x + 88, y + 20, 24, "#fff")
                       + text(x + 100, y + 73, title, 13.5, INK, 700, "middle", fit=180) + text(x + 100, y + 91, sub, 11, SOFT, 500, "middle", fit=184)
                       + rect(x + 82, y + 102, 36, 4, 2, c1)))


def bpo():
    a = Art("bpo")
    backdrop(a)
    # globe and orbit: customers everywhere
    a.add(oval(652, 204, 150, 150, a.radial("#FFFFFF", "#9CC4FF", .9, .35, ".4", ".35")))
    mesh = "".join(oval(652, 204, rx, 150, "none") for rx in (150, 104, 52)) + "".join(oval(652, 204 + dy, int((150 ** 2 - dy ** 2) ** .5), 10, "none") for dy in (-96, -48, 0, 48, 96))
    a.add('<g stroke="#1368E8" stroke-opacity=".16" stroke-width="1.5">%s</g>' % mesh)
    orbit = "M452 236C452 190 540 152 652 152S852 190 852 236 764 320 652 320 452 282 452 236Z"
    a.add(path(orbit, "none", ' class="a-ring" stroke="#6D28D9" stroke-opacity=".35" stroke-width="2" stroke-dasharray="7 10"'))
    for begin, color in ((0, "#00B4FF"), (-3, "#FF8A3D"), (-6, "#6D28D9")):
        a.add('<circle r="6" fill="%s"><animateMotion dur="9s" begin="%ss" repeatCount="indefinite" path="%s"/></circle>' % (color, begin, orbit))
    platform(a)
    # two team mates behind
    for x, shirt, skin, hair, style, delay in ((492, ("#B794FF", "#6D28D9"), "b", "#3A2016", "long", -1.4), (812, ("#4ADE94", "#0E8F5E"), "c", "#1B120C", "short", -2.6)):
        a.add(human(a, x, 446, .9, shirt, skin, hair, style, "type", ("headset",), legs=False, delay=delay))
        a.add(rect(x - 54, 350, 108, 11, 5, a.grad("#3B5188", "#1B2A55")) + rect(x - 30, 316, 60, 36, 7, a.grad("#4A619C", "#22325F")) + oval(x, 334, 6, 6, "#7CC4FF", ' class="a-blink"') + rect(x - 45, 361, 8, 50, 3, "#33477F") + rect(x + 37, 361, 8, 50, 3, "#33477F"))
    # lead agent
    for i, r in enumerate((62, 86, 110)):
        a.add('<circle class="a-wave" style="animation-delay:%ss" cx="652" cy="208" r="%s" fill="none" stroke="#1368E8" stroke-width="2.5"/>' % (i * .7, r))
    a.add(human(a, 652, 532, 1.52, ("#4FA8FF", "#1148C9"), "a", "#2B1B12", "bun", "type", ("headset", "id"), legs=False))
    a.add(path("M532 386h240l10 16H522z", a.grad("#5570B0", "#2A3D6E")) + rect(522, 401, 260, 13, 5, "#1B2A55"))
    a.add(rect(540, 414, 13, 30, 5, "#33477F") + rect(751, 414, 13, 30, 5, "#33477F"))
    a.add(rect(599, 326, 106, 64, 9, a.grad("#5A73B5", "#1E2D5A", 1, 1)) + oval(652, 358, 12, 12, a.radial("#FFFFFF", "#4FB6FF"), ' class="a-blink"') + rect(586, 386, 132, 8, 4, "#C9D6F5"))
    a.add(rect(734, 362, 24, 25, 6, a.grad("#FFB04A", "#F0641E")) + line("M758 368h4a6 6 0 0 1 0 12h-4", "#F0641E", 3.5))
    a.add(line("M741 355q-6-8 0-15t0-14M752 355q-6-8 0-15t0-14", "#9AAAD4", 2.5, ' class="a-steam"'))
    plant(a, 448, 442, .9, 0)
    plant(a, 862, 442, .8, -2)
    # floating panels
    bars = "".join('<rect class="a-bar" style="animation-delay:%ss" x="%s" y="66" width="9" height="42" rx="4" fill="%s"/>' % (-i * .23, 772 + i * 15, a.grad("#A855F7", "#00B4FF")) for i in range(6))
    a.add(moving("float", -2, shadowed(758, 24, 116, 96) + text(772, 47, "Live calls", 12, INK, 700) + oval(857, 43, 4.5, 4.5, "#16A34A", ' class="a-blink"') + bars))
    a.add(chip(a, 424, 36, 170, "headset", "Voice support", "Inbound + outbound", TILE[0], 0))
    a.add(chip(a, 396, 134, 154, "chat", "Chat support", "Customer queries", TILE[1], -1.5))
    a.add(chip(a, 744, 144, 144, "mail", "Email desk", "Follow-ups", TILE[3], -3))
    headline(a, "headset", "BPO & Customer Support", "Your Customers.", "Our Dedicated Team.",
             ["Aapka process, hamari trained team:", "voice, chat, email aur back-office", "support ek hi jagah se."],
             ["Aapke SOP par training", "Dedicated agents for your workflow", "Regular performance reporting"])
    tiles(a, [("headset", "Voice Support", "Inbound & outbound calls"), ("chat", "Chat & Email", "Queries and follow-ups"),
              ("doc", "Back-Office", "Data entry & order processing"), ("cap", "Hiring & Training", "Agents trained on your SOPs")])
    return a.svg("BPO and customer support: a team of agents with headsets handling voice, chat and email queries")


def manpower():
    a = Art("mp")
    backdrop(a)
    # halo behind the team
    a.add(oval(652, 214, 168, 168, a.radial("#FFFFFF", "#9CC4FF", .9, .2)))
    a.add(oval(652, 214, 168, 168, "none", ' class="a-ring" stroke="#6D28D9" stroke-opacity=".3" stroke-width="2" stroke-dasharray="7 12"'))
    a.add(oval(652, 214, 132, 132, "none", ' stroke="#1368E8" stroke-opacity=".18" stroke-width="2"'))
    platform(a)
    # outer pair, inner pair, then the lead in front
    a.add(human(a, 466, 406, 1.04, ("#3B5188", "#14213F"), "b", "#1B120C", "short", "crossed", ("cap", "badge"), ("#22325F", "#0B1224"), delay=-1))
    a.add(human(a, 838, 406, 1.04, ("#8FA8E8", "#4A63A8"), "c", "#1B120C", "short", "down", ("vest", "helmet", "wrench"), delay=-2.2))
    a.add(human(a, 562, 420, 1.12, ("#4FA8FF", "#1148C9"), "a", "#3A2016", "long", "wave", ("headset",), delay=-1.8))
    a.add(human(a, 744, 420, 1.12, ("#4ADE94", "#0E8F5E"), "b", "#2B1B12", "bun", "down", ("apron", "hkcap", "mop"), delay=-3))
    a.add(human(a, 652, 436, 1.22, ("#4A619C", "#1B2A55"), "a", "#2B1B12", "short", "tablet", ("tie",), delay=-.6))
    plant(a, 424, 446, .72, 0)
    plant(a, 880, 446, .66, -2)
    # floating panels
    a.add(moving("pop", 0, oval(652, 70, 34, 34, "#16A34A", ' opacity=".18"') + oval(652, 70, 26, 26, a.grad("#34D399", "#0E8F5E"))
                 + '<path class="a-draw" d="m639 71 9 9 18-19" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'))
    a.add(chip(a, 414, 40, 180, "shield", "Verified staff", "Background checked", TILE[2], 0))
    a.add(chip(a, 718, 34, 156, "doc", "PF / ESI", "Compliance", TILE[1], -1.5))
    headline(a, "people", "Manpower Supply Service", "Right People.", "Ready To Work.",
             ["Skilled aur unskilled staff: hiring se", "lekar payroll aur compliance tak", "ki zimmedari hamari team ki."],
             ["Background-verified candidates", "Daily, monthly ya long-term", "Short-notice aur bulk deployment"])
    tiles(a, [("people", "Skilled & Unskilled", "Warehouse, field & office"), ("headset", "Calling & BPO", "Domestic & international"),
              ("shield", "Security & Cleaning", "Guards and housekeeping"), ("laptop", "IT Support", "Technical & non-technical")])
    return a.svg("Manpower supply: security guard, calling agent, office executive, housekeeping staff and technician standing as one team")


def doorstep():
    a = Art("dr")
    backdrop(a)
    platform(a)
    # the house or shop being visited
    a.add(rect(664, 206, 204, 214, 8, a.grad("#FFFFFF", "#D6E2FF")))
    a.add(path("M646 214L766 134L886 214q4 8 -6 8H652q-10 0 -6 -8z", a.grad("#5B7FE0", "#2A45A8")) + line("M656 214L766 141L876 214", "#8FB0FF", 4))
    a.add(oval(766, 186, 15, 15, "#fff") + icon("people", 755, 175, 22, "#2A45A8"))
    for x in (678, 822):
        a.add(rect(x, 252, 34, 44, 6, a.grad("#BFE3FF", "#6FB6FF"), ' stroke="#fff" stroke-width="4"') + line("M%d 252v44M%d 274h34" % (x + 17, x), "#fff", 3))
    a.add(rect(718, 262, 86, 158, 8, a.grad("#FFE7B0", "#FFB95C")) + rect(718, 262, 86, 158, 8, "none", ' stroke="#2A45A8" stroke-width="5"'))
    a.add(human(a, 760, 420, .6, ("#B794FF", "#6D28D9"), "b", "#3A2016", "long", "wave", legs=True, delay=-1.3))
    a.add(path("M804 262l28 12v134l-28 12z", a.grad("#4A67C4", "#2A45A8")) + oval(825, 346, 3.5, 3.5, "#FFC83D"))
    a.add(rect(712, 420, 98, 9, 3, "#9DB4EC"))
    # service van
    van = (rect(408, 334, 98, 70, 12, a.grad("#FFFFFF", "#D6E2FF"), ' stroke="#B9C9F5"') + path("M506 352h22q8 0 13 8l9 16v28h-44z", a.grad("#4FA8FF", "#1148C9"))
           + path("M511 358h15q4 0 7 4l7 13h-29z", "#D9EEFF") + rect(408, 380, 98, 12, 0, a.grad("#A855F7", "#00B4FF", 1, 0))
           + text(457, 370, "IT VAN", 17, "#1148C9", 700, "middle", family=HEAD) + oval(547, 392, 3.5, 5, "#FFD15C", ' class="a-blink"'))
    a.add(moving("breathe", -.5, van))
    for x in (434, 522):
        a.add(oval(x, 406, 15, 15, "#14213F") + oval(x, 406, 6, 6, "#C9D6F5"))
    # technician arriving with the tool box
    a.add(human(a, 606, 440, 1.14, ("#4FA8FF", "#1148C9"), "a", "#2B1B12", "short", "down", ("cap", "id", "toolbox"), delay=-.4))
    # route to the door
    route = "M470 326C486 232 560 214 606 214S724 226 760 258"
    a.add(path(route, "none", ' class="a-ring" stroke="#6D28D9" stroke-opacity=".5" stroke-width="2.5" stroke-dasharray="6 10"'))
    a.add('<circle r="6" fill="#FF8A3D"><animateMotion dur="3.4s" repeatCount="indefinite" path="%s"/></circle>' % route)
    pin = path("M606 150c-12 -15 -22 -26 -22 -39a22 22 0 0 1 44 0c0 13 -10 24 -22 39z", a.grad("#FF8A3D", "#E5484D")) + oval(606, 110, 9, 9, "#fff")
    a.add(moving("float", -1, pin))
    plant(a, 868, 444, .72, -1)
    a.add(chip(a, 404, 36, 150, "pin", "Ghar par", "Home visit", TILE[2], 0))
    a.add(chip(a, 708, 34, 166, "doc", "Office / Shop", "Business visit", TILE[1], -1.5))
    headline(a, "pin", "Door-to-Door IT Services", "IT Help,", "At Your Door.",
             ["Computer, network, CCTV ya software:", "engineer aapke ghar, shop ya office", "tak aata hai."],
             ["Ghar, shop aur office visit", "Ek hi team, saare IT kaam", "Online request, phir visit"])
    tiles(a, [("laptop", "Computer & Laptop", "Setup & troubleshooting"), ("wifi", "Wi-Fi & Network", "Router, LAN, security"),
              ("camera", "CCTV Camera", "Install & remote view"), ("printer", "Software & Printer", "Install & configure")])
    return a.svg("Door-to-door IT services: an engineer with a tool box arriving at a customer's door, with a service van")


def maintenance():
    a = Art("mt")
    backdrop(a)
    platform(a)
    # server rack being looked after
    a.add(rect(424, 196, 104, 222, 12, a.grad("#24335E", "#121B38")) + rect(424, 196, 104, 222, 12, "none", ' stroke="#8FB0FF" stroke-width="3"'))
    for i in range(6):
        y = 210 + i * 33
        a.add(rect(435, y, 82, 25, 5, "#31447A") + line("M444 %dh34M444 %dh24" % (y + 9, y + 17), "#6C86C9", 2))
        a.add(oval(492, y + 12, 3.5, 3.5, "#34D399", ' class="a-blink"') + oval(506, y + 12, 3.5, 3.5, "#FFC83D"))
    # monitor showing a healthy system
    a.add(rect(742, 236, 128, 90, 10, "#14213F") + rect(749, 243, 114, 76, 5, a.grad("#EAF3FF", "#C9DBFF")))
    a.add(line("M756 290h18l8-22 12 36 10-26 8 12h42", "#16A34A", 3.5) + rect(798, 326, 16, 22, 0, "#9DB4EC") + rect(776, 346, 60, 8, 4, "#7E97D6"))
    a.add(rect(744, 354, 126, 10, 3, a.grad("#7EA2F5", "#3F63CF")) + rect(754, 364, 8, 54, 2, "#5B78C8") + rect(852, 364, 8, 54, 2, "#5B78C8"))
    # engineers
    a.add(human(a, 706, 440, .98, ("#B794FF", "#6D28D9"), "b", "#3A2016", "long", "tablet", ("id",), delay=-1.3))
    a.add(human(a, 590, 440, 1.14, ("#4FA8FF", "#1148C9"), "a", "#2B1B12", "short", "down", ("cap", "id", "toolbox"), delay=-.4))
    # turning gears
    def gear(cx, cy, r, color, dur):
        teeth = "".join('<rect x="%s" y="%s" width="%s" height="%s" rx="2" fill="%s" transform="rotate(%d %s %s)"/>'
                        % (cx - r * .16, cy - r * 1.3, r * .32, r * .5, color, k * 45, cx, cy) for k in range(8))
        return ('<g>%s%s%s<animateTransform attributeName="transform" type="rotate" from="0 %s %s" to="%s %s %s" dur="%ss" repeatCount="indefinite"/></g>'
                % (teeth, oval(cx, cy, r, r, color), oval(cx, cy, r * .42, r * .42, "#fff"), cx, cy, 360 if dur > 0 else -360, cx, cy, abs(dur)))
    a.add(gear(652, 112, 30, "#6D28D9", 9) + gear(696, 152, 19, "#FF8A3D", -6))
    badge = oval(806, 164, 34, 34, a.grad("#34D399", "#0E8F5E")) + icon("shield", 786, 144, 40, "#fff")
    a.add(moving("float", -1, badge))
    plant(a, 888, 444, .66, -1)
    a.add(chip(a, 404, 36, 150, "doc", "AMC Plan", "Saal bhar", TILE[2], 0))
    a.add(chip(a, 708, 34, 166, "pin", "One-time", "Repair visit", TILE[1], -1.5))
    headline(a, "shield", "IT Service & Maintenance", "Systems Fit,", "Work Smooth.",
             ["Computer, network, server aur CCTV", "ki dekhbhaal aur repair,", "ek hi team se."],
             ["Ek baar ki repair ya saalana AMC", "Ghar, shop aur office ke liye", "Jhansi aur aas-paas visit"])
    tiles(a, [("laptop", "Computer & Laptop", "Repair & upkeep"), ("wifi", "Network & Server", "Check & backup"),
              ("camera", "CCTV Camera", "Cleaning & checkup"), ("printer", "Software & Printer", "Fix & update")])
    return a.svg("IT service and maintenance: engineers looking after a server rack and an office computer")


ART = {"bpo": bpo(), "manpower": manpower(), "doorstep": doorstep(), "maintenance": maintenance()}

"""Animated SVG banners (900x600) for the BPO and Manpower services.

Drawn here so they stay sharp at every size, weigh a few KB and can move.
build.py drops them in wherever site.html says <!--ART:bpo--> or <!--ART:manpower-->.
Motion lives in enhance.css (.art .a-*). Ids carry a prefix so two can share a page.
"""

HEAD = "'Space Grotesk',Inter,system-ui,sans-serif"
BODY = "Inter,system-ui,sans-serif"


def text(x, y, s, size=13, fill="#51607A", weight=500, anchor="start", family=BODY, length=None):
    fit = ' textLength="%s" lengthAdjust="spacingAndGlyphs"' % length if length else ""
    return '<text x="%s" y="%s" font-family="%s" font-size="%s" font-weight="%s" fill="%s" text-anchor="%s"%s>%s</text>' % (
        x, y, family, size, weight, fill, anchor, fit, s)


def box(x, y, w, h, r=14, fill="#fff", extra=""):
    return '<rect x="%s" y="%s" width="%s" height="%s" rx="%s" fill="%s"%s/>' % (x, y, w, h, r, fill, extra)


def moving(cls, delay, inner):
    return '<g class="a-%s" style="animation-delay:%ss">%s</g>' % (cls, delay, inner)


# 24x24 line icons
ICON = {
    "headset": '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/><path d="M19 20c0 1.5-2 2.5-6 2.5"/>',
    "chat": '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 21l1.7-5A8 8 0 1 1 21 12Z"/><path d="M9 12h.01M13 12h.01M17 12h.01"/>',
    "mail": '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    "doc": '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
    "people": '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.6 2.7-5.6 6-5.6s6 2 6 5.6"/><circle cx="17" cy="9" r="2.4"/><path d="M16.5 14.5c2.7.2 4.5 2 4.5 4.8"/>',
    "shield": '<path d="M12 3 4.5 6v6c0 4.6 3.2 7.8 7.5 9 4.3-1.2 7.5-4.4 7.5-9V6z"/><path d="m8.8 12 2.3 2.3 4.2-4.4"/>',
    "clock": '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
    "bolt": '<path d="M13 2 5 13h6l-1 9 8-11h-6z"/>',
}


def icon(name, x, y, size=24, stroke="#1368E8"):
    return ('<g transform="translate(%s %s) scale(%.3f)" fill="none" stroke="%s" stroke-width="1.9" '
            'stroke-linecap="round" stroke-linejoin="round">%s</g>') % (x, y, size / 24, stroke, ICON[name])


def frame(p, badge_icon, badge, line1, line2, copy, features, scene, label):
    """Shared layout: badge, headline, copy and features on the left, scene on the right."""
    defs = ('<defs>'
            '<linearGradient id="%(p)sbg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".55" stop-color="#EAF1FF"/><stop offset="1" stop-color="#D9E4FF"/></linearGradient>'
            '<linearGradient id="%(p)sbrand" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6D28D9"/><stop offset=".5" stop-color="#1368E8"/><stop offset="1" stop-color="#00B4FF"/></linearGradient>'
            '<linearGradient id="%(p)sblue" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3D9BFF"/><stop offset="1" stop-color="#1148C9"/></linearGradient>'
            '<radialGradient id="%(p)sglow"><stop offset="0" stop-color="#4FB6FF" stop-opacity=".55"/><stop offset="1" stop-color="#4FB6FF" stop-opacity="0"/></radialGradient>'
            '</defs>') % {"p": p}
    out = [box(0, 0, 900, 600, 0, "url(#%sbg)" % p)]
    for cx, cy, r, d in ((620, 120, 170, 0), (820, 420, 190, -4), (120, 560, 160, -7)):
        out.append(moving("drift", d, '<circle cx="%s" cy="%s" r="%s" fill="url(#%sglow)"/>' % (cx, cy, r, p)))
    # badge
    out.append(box(38, 56, 40 + len(badge) * 9 + 40, 46, 23, "#fff", ' stroke="#C9D8FF"'))
    out.append('<circle cx="61" cy="79" r="23" fill="url(#%sblue)"/>' % p)
    out.append(icon(badge_icon, 49, 67, 24, "#fff"))
    out.append(text(96, 85, badge, 16, "#101A33", 700, family=HEAD, length=len(badge) * 8.6))
    # headline and copy
    out.append(text(38, 166, line1, 40, "#101A33", 700, family=HEAD, length=min(350, int(len(line1) * 20.5))))
    out.append('<text x="38" y="214" font-family="%s" font-size="40" font-weight="700" fill="url(#%sbrand)" textLength="%d" lengthAdjust="spacingAndGlyphs">%s</text>' % (HEAD, p, min(350, int(len(line2) * 20.5)), line2))
    for i, s in enumerate(copy):
        out.append(text(40, 254 + i * 23, s, 14.5, length=min(360, len(s) * 7)))
    # feature grid
    for i, (ic, a, b) in enumerate(features):
        x, y = 40 + (i % 2) * 180, 352 + (i // 2) * 100
        out.append(moving("rise", .25 + i * .15,
                          box(x, y, 46, 46, 14, "#fff", ' stroke="#D8E3FF"') + icon(ic, x + 11, y + 11)
                          + text(x, y + 66, a, 12.5, "#101A33", 600) + text(x, y + 82, b, 12.5, "#101A33", 600)))
    # platform under the scene
    out.append('<ellipse cx="662" cy="516" rx="214" ry="44" fill="#fff" opacity=".85"/>')
    out.append('<ellipse class="a-ring" cx="662" cy="516" rx="214" ry="44" fill="none" stroke="url(#%sbrand)" stroke-width="3" stroke-dasharray="90 40"/>' % p)
    out.append('<ellipse cx="662" cy="516" rx="170" ry="31" fill="url(#%sglow)"/>' % p)
    out.append(scene)
    return ('<svg class="art" viewBox="0 0 900 600" role="img" aria-label="%s" xmlns="http://www.w3.org/2000/svg">%s%s</svg>'
            % (label, defs, "".join(out)))


def person(x, y, scale, shirt, hair="#2B2118", skin="#E8B08A", extra="", delay=0):
    """Head-and-torso figure; (x, y) is the middle of its base."""
    body = ('<path d="M-46 0v-52c0-27 20-42 46-42s46 15 46 42V0z" fill="%s"/>'
            '<path d="M-13-95h26v14c0 7-6 11-13 11s-13-4-13-11z" fill="%s"/>'
            '<circle cy="-122" r="31" fill="%s"/>'
            '<path d="M-31-124c-2-26 15-37 31-37 20 0 34 13 31 36-8-4-14-11-17-19-9 11-26 18-45 20z" fill="%s"/>'
            '<circle cx="-11" cy="-118" r="3" fill="#2B2118"/><circle cx="11" cy="-118" r="3" fill="#2B2118"/>'
            '<path d="M-9-106q9 8 18 0" fill="none" stroke="#8A4B35" stroke-width="2.4" stroke-linecap="round"/>') % (shirt, skin, skin, hair)
    return '<g transform="translate(%s %s) scale(%s)">%s</g>' % (x, y, scale, moving("breathe", delay, body + extra))


def bubble(x, y, w, h, icon_name, title, sub, delay):
    return moving("float", delay,
                  box(x, y, w, h, 16, "#fff", ' stroke="#D8E3FF" opacity=".97"')
                  + box(x + 12, y + h / 2 - 17, 34, 34, 11, "#EAF1FF") + icon(icon_name, x + 18, y + h / 2 - 11, 22)
                  + text(x + 56, y + h / 2 - 3, title, 13, "#101A33", 700, length=min(w - 68, len(title) * 7.3))
                  + text(x + 56, y + h / 2 + 15, sub, 11.5, length=min(w - 68, len(sub) * 5.9)))


HEADSET = ('<path d="M-35-122a35 37 0 0 1 70 0" fill="none" stroke="#101A33" stroke-width="7" stroke-linecap="round"/>'
           '<rect x="-42" y="-130" width="13" height="26" rx="6" fill="#101A33"/><rect x="29" y="-130" width="13" height="26" rx="6" fill="#101A33"/>'
           '<path d="M34-106q-2 19-24 20" fill="none" stroke="#101A33" stroke-width="4" stroke-linecap="round"/><rect x="2" y="-91" width="14" height="10" rx="5" fill="#101A33"/>')


def bpo():
    s = []
    # sound waves around the agent
    for i, r in enumerate((66, 90, 114)):
        s.append('<circle class="a-wave" style="animation-delay:%ss" cx="662" cy="262" r="%s" fill="none" stroke="#1368E8" stroke-width="2.5"/>' % (i * .7, r))
    s.append(person(662, 440, 1.55, "url(#bposblue)", extra=HEADSET))
    # desk, laptop and mug
    s.append(box(486, 436, 352, 20, 10, "#1B2A55"))
    s.append(box(510, 456, 14, 62, 6, "#33477F") + box(800, 456, 14, 62, 6, "#33477F"))
    s.append(box(594, 366, 138, 74, 10, "#22325F"))
    s.append('<circle class="a-blink" cx="663" cy="403" r="11" fill="#4FB6FF"/>')
    s.append(box(574, 434, 178, 10, 5, "#C9D6F5"))
    s.append(box(770, 408, 28, 28, 6, "#FF8A3D") + '<path d="M798 414h6a7 7 0 0 1 0 14h-6" fill="none" stroke="#FF8A3D" stroke-width="4"/>')
    s.append('<path class="a-steam" d="M778 402q-7-10 0-18t0-18M790 402q-7-10 0-18t0-18" fill="none" stroke="#9AAAD4" stroke-width="3" stroke-linecap="round"/>')
    # live dashboard: equaliser bars
    bars = "".join('<rect class="a-bar" style="animation-delay:%ss" x="%s" y="150" width="9" height="44" rx="4" fill="url(#bposbrand)"/>' % (-i * .23, 758 + i * 15) for i in range(6))
    s.append(moving("float", -2, box(744, 104, 118, 104, 16, "#fff", ' stroke="#D8E3FF"') + text(758, 128, "Live calls", 12, "#101A33", 700) + bars))
    s.append(bubble(430, 150, 170, 62, "headset", "Voice support", "Inbound + outbound", 0))
    s.append(bubble(420, 292, 154, 62, "chat", "Chat support", "Customer queries", -1.5))
    s.append(bubble(736, 252, 148, 62, "mail", "Email desk", "Follow-ups", -3))
    # message travelling to the agent
    s.append('<circle class="a-ping" r="6" fill="#00B4FF"><animateMotion dur="3.2s" repeatCount="indefinite" path="M505 222Q540 290 614 270"/></circle>')
    return frame("bpos", "headset", "BPO & Customer Support", "Your Customers.", "Our Dedicated Team.",
                 ["Aapka process, hamari trained team:", "voice, chat, email aur back-office", "support ek hi jagah se."],
                 [("headset", "Voice &", "Call Support"), ("chat", "Chat &", "Email Support"),
                  ("doc", "Back-Office", "Operations"), ("people", "Process-Based", "Hiring & Training")],
                 "".join(s), "BPO and customer support: a support agent with a headset handling voice, chat and email queries")


def manpower():
    s = []
    # security guard: cap and badge
    guard = ('<path d="M-33-141c2-20 16-27 33-27s31 7 33 27z" fill="#14213F"/><rect x="-36" y="-145" width="72" height="9" rx="4" fill="#14213F"/>'
             '<circle cy="-155" r="6" fill="#FFC83D"/><path d="M14-64l13 4v9c0 8-6 13-13 16-7-3-13-8-13-16v-9z" fill="#FFC83D"/>')
    # technician: hard hat and reflective bands
    tech = ('<path d="M-35-137c1-24 16-35 35-35s34 11 35 35z" fill="#FFB020"/><rect x="-41" y="-141" width="82" height="9" rx="4" fill="#E8930C"/>'
            '<path d="M-44-44h88M-45-26h90" stroke="#FFF3B0" stroke-width="8"/>')
    office = '<path d="M-15-93l15 20 15-20z" fill="#fff"/><path d="M-5-76h10l4 34-9 12-9-12z" fill="#1368E8"/>'
    house = ('<path d="M-22-78h44l6 78h-56z" fill="#EAFBF1"/><rect x="-14" y="-52" width="28" height="18" rx="5" fill="#BFE9CF"/>'
             '<path d="M-33-134c4-22 18-30 33-30s29 8 33 30q-33-13-66 0z" fill="#16A34A"/>')
    # back row
    s.append(person(566, 420, .98, "#22325F", extra=guard, delay=-1))
    s.append(person(758, 420, .98, "#FF8A3D", skin="#D59A72", extra=tech, delay=-2.2))
    s.append(person(662, 404, 1.02, "#33477F", skin="#F0BE98", extra=office, delay=-.6))
    # front row
    s.append(person(612, 512, 1.08, "url(#mpblue)", hair="#3A241A", extra=HEADSET, delay=-1.8))
    s.append(person(724, 512, 1.08, "#16A34A", skin="#DDA47E", extra=house, delay=-3))
    # verified tick
    s.append(moving("pop", 0, '<circle cx="662" cy="170" r="30" fill="#16A34A"/><path class="a-draw" d="m647 171 11 11 21-22" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'))
    s.append(bubble(424, 150, 178, 62, "shield", "Verified staff", "Background checked", 0))
    s.append(bubble(730, 176, 154, 62, "doc", "PF / ESI", "Compliance", -1.5))
    s.append(bubble(398, 516, 176, 62, "clock", "Flexible basis", "Daily to long-term", -3))
    return frame("mp", "people", "Manpower Supply Service", "Right People.", "Ready To Work.",
                 ["Skilled aur unskilled staff, hiring se", "lekar payroll aur compliance tak", "ki zimmedari hamari team ki."],
                 [("people", "Skilled &", "Unskilled Staff"), ("headset", "Calling &", "BPO Staff"),
                  ("shield", "Security &", "Housekeeping"), ("bolt", "Bulk & Short-", "Notice Hiring")],
                 "".join(s), "Manpower supply: security guard, technician, office, calling and housekeeping staff")


ART = {"bpo": bpo(), "manpower": manpower()}

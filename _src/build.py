#!/usr/bin/env python3
"""Builds the website from _src/.

Edit _src/site.html (content), _src/enhance.css or _src/enhance.js, then run:

    python3 _src/build.py

Every .html file, assets/ and the sitemap are generated. Do not edit them by hand.
"""
import datetime
import hashlib
import html
import json
import re
from pathlib import Path

from art import ART
from projects import PROJECTS as DETAILS

SRC = Path(__file__).resolve().parent
OUT = SRC.parent
SITE = "https://cloudbrotherstech.in"
BRAND = "CLOUDBROTHERSTECH"

# Fill these in (digits with country code, e.g. "919876543210") and rebuild:
# call / WhatsApp buttons then appear on every page and in the schema.
PHONE = ""
WHATSAPP = ""

LOGO = "https://res.cloudinary.com/jzprzalx/image/upload/%sv1790326525/ChatGPT_Image_Sep_25_2026_02_23_13_PM.png"
OG_IMAGE = LOGO % "f_jpg,q_auto,w_1200,h_630,c_pad,b_rgb:101A33/"
FAVICON = LOGO % "f_png,q_auto,w_96,h_96,c_pad/"
TOUCH_ICON = LOGO % "f_png,q_auto,w_180,h_180,c_pad,b_rgb:101A33/"
MAP_URL = "https://www.google.com/maps/search/?api=1&query=Sadar+Bazar+Near+Khatu+Shyam+Temple+Jhansi+284001"

# key: (url, schema name, <title>, meta description, [(question, answer)])
SERVICES = {
    "svc-doorstep": ("/services/door-to-door-it-services/", "Door-to-Door IT Services",
        "Door to Door IT Services in Jhansi",
        "Door-to-door IT service in Jhansi: computer and laptop, Wi-Fi, CCTV, printer and software work at your home, shop or office. Request a visit.",
        [("Door-to-door service kahan milti hai?", "Jhansi aur aas-paas ke ilakon mein. Doosre sheher ke liye form mein apna sheher likhiye, team bata degi."),
         ("Ghar ke ek computer ke liye bhi aayenge?", "Haan, ghar, shop aur office, chhota ya bada kaam, request bhej sakte hain."),
         ("Visit ka charge kitna hai?", "Charge kaam aur jagah par depend karta hai. Request bhejiye, team callback par visit se pehle bata degi.")]),
    "svc-amc": ("/services/it-service-maintenance-amc/", "IT Service & Maintenance (AMC)",
        "Computer & IT AMC Service in Jhansi",
        "IT service and maintenance in Jhansi: one-time repair or annual maintenance (AMC) for computers, printers, network, servers and CCTV.",
        [("AMC kya hota hai?", "Annual Maintenance Contract: saal bhar aapke computers, network aur dusre IT devices ki dekhbhaal ek hi team karti hai."),
         ("Sirf ek baar ki repair bhi ho sakti hai?", "Haan, AMC zaroori nahi. Ek kharaabi ke liye bhi request bhej sakte hain."),
         ("AMC ka charge kitna hai?", "Devices ki ginti aur kaam par depend karta hai. Request bhejiye, team baat karke quote degi.")]),
    "svc-cloud": ("/services/cloud-server-setup/", "Cloud Server Supply & Setup",
        "Cloud Server Setup in Jhansi & Pan-India",
        "Cloud server sourcing, configuration, migration and 24×7 monitoring with 99.99% uptime SLA. Jhansi-based team serving businesses across India.",
        [("Cloud server setup mein kya-kya included hai?", "Workload ke hisaab se sizing, server sourcing, poori configuration, migration aur go-live ke baad 24×7 monitoring."),
         ("Cloud server ka quote kitne time mein milta hai?", "Quote turnaround same-day hai. Is page par form bhariye, team aapko callback karegi.")]),
    "svc-virtual": ("/services/vps-virtual-servers/", "VPS, Dedicated & Shared Virtual Servers",
        "VPS, Dedicated & Shared Servers in India",
        "VPS, dedicated and shared virtual servers with quick scaling, isolated resources and 24×7 monitoring for Indian businesses.",
        [("VPS, dedicated aur shared mein se kaunsa lena chahiye?", "Chhote se medium workload ke liye VPS, high-traffic ya performance-critical application ke liye dedicated, aur halke kaam ke liye shared plan."),
         ("Traffic badhne par server scale ho sakta hai?", "Haan, resources minutes mein scale up ya down hote hain, aur 24×7 monitoring saath rehti hai.")]),
    "svc-automation": ("/services/ai-business-automation/", "AI & Business Automation",
        "AI Automation, Billing & Google Sheets Apps",
        "Custom billing, inventory and CRM apps, WhatsApp automation, Google Sheets and Looker Studio dashboards. See our real projects.",
        [("Kis tarah ka kaam automate ho sakta hai?", "Billing, inventory, sales aur logistics reports, attendance aur payroll, WhatsApp messaging, aur Google Sheets ya Looker Studio dashboards."),
         ("Banaya gaya system kiska hota hai?", "Ownership 100% aapki rehti hai, koi third-party lock-in nahi.")]),
    "svc-webapp": ("/services/website-app-development-digital-marketing/", "Website, App Development & Digital Marketing",
        "Website & App Development Company in Jhansi",
        "SEO-ready websites, Android & iOS apps, digital marketing and social media management. Jhansi-based team, pan-India delivery.",
        [("Kya aap website ke saath marketing bhi karte hain?", "Haan. Design aur development ke saath search, social aur paid campaigns aur social media management bhi hum hi sambhalte hain."),
         ("Mobile app kis platform ke liye banti hai?", "Android aur iOS dono ke liye.")]),
    "svc-wedding": ("/services/wedding-planning-invitations/", "Wedding Planning, Invitations, Decoration & Catering",
        "Wedding Planner, Invitation Cards & Videos, Jhansi",
        "Wedding planning, digital and printed invitation cards, WhatsApp invitation videos, photo & video editing, decoration and catering by one team.",
        [("WhatsApp invitation video banwa sakte hain?", "Haan. Custom WhatsApp invitation videos aur invitation cards aapki story aur style ke hisaab se bante hain. Designs Instagram par @weddinginvitations_56 par dekhiye."),
         ("Kya sirf invitation card bhi le sakte hain?", "Haan, aap apni zaroorat bataiye. Invitation, editing, decoration, catering ya poori planning, sab par baat ho sakti hai.")]),
    "svc-physical": ("/services/physical-rac-servers/", "Physical RAC Servers",
        "Physical RAC Server Supplier, 2-Year Warranty",
        "On-premise RAC servers sourced, rack-mounted and installed end-to-end with a 2-year hardware warranty. Dell, HP, Lenovo and more.",
        [("RAC server par warranty kitni hai?", "2 saal ki comprehensive hardware warranty."),
         ("Installation kaun karta hai?", "Sourcing, rack mounting, cabling aur install hamari team karti hai, zaroorat par onsite support ke saath.")]),
    "svc-security": ("/services/network-security/", "Network Security, Firewall & VPN",
        "Network Security, Firewall & VPN Setup",
        "Firewall, VPN and encryption configured by default, secure multi-branch networking and 24×7 threat monitoring for your business.",
        [("Kya alag-alag branches ko ek secure network se joda ja sakta hai?", "Haan, multiple branches aur remote staff ko encrypted VPN se ek network par laya jaata hai."),
         ("Setup ke baad monitoring hoti hai?", "Haan, 24×7 threat monitoring aur periodic security review.")]),
    "svc-cctv": ("/services/cctv-camera-installation/", "CCTV Camera Installation",
        "CCTV Camera Installation in Jhansi",
        "CCTV site survey, camera mounting, cabling, NVR/DVR storage and mobile remote viewing for shops, offices, factories and warehouses.",
        [("Kya mobile se CCTV dekh sakte hain?", "Haan, mobile aur laptop dono par remote viewing setup karke dete hain."),
         ("Installation se pehle kya hota hai?", "Site survey aur camera placement planning, taaki blind spots cover ho jayein.")]),
    "svc-refurb": ("/services/refurbished-computers-servers/", "Refurbished Laptops, Desktops & Servers",
        "Refurbished Laptops, Desktops & Servers",
        "Tested and verified refurbished laptops, desktops and servers at up to 60% lower cost, with documentation handled for you.",
        [("Refurbished hardware tested hota hai?", "Haan, har device delivery se pehle quality-tested aur verified hota hai."),
         ("Kya poora setup ek saath upgrade karna zaroori hai?", "Nahi. Poora ya partial plan, jo aapke budget mein fit ho.")]),
    "svc-newsystem": ("/services/new-office-setup/", "New Office & Branch IT Setup",
        "New Office & Branch IT Setup Service",
        "Hardware, software, networking and security for a new office or branch, delivered on one timeline with post-setup support.",
        [("Naye office ke setup mein kya-kya aata hai?", "Systems, software, networking, firewall aur access control, sab ek hi timeline par."),
         ("Go-live ke baad support milta hai?", "Haan, post-setup support included hai.")]),
    "svc-bpo": ("/services/bpo-customer-support/", "BPO & Customer Support Outsourcing",
        "BPO & Customer Support Outsourcing in India",
        "Dedicated voice, chat, email and back-office teams hired and trained on your SOPs, with quality monitoring and reporting.",
        [("Kaunse process outsource kar sakte hain?", "Inbound/outbound calls, chat aur email support, data entry, order processing aur follow-ups."),
         ("Agents hamare process par train hote hain?", "Haan, aap SOPs aur quality standard batate hain, hum usi ke hisaab se hire aur train karte hain.")]),
    "svc-manpower": ("/services/manpower-supply/", "Manpower Supply Service",
        "Manpower Supply Agency in Jhansi & Pan-India",
        "Background-verified security guards, housekeeping, warehouse, calling and IT support staff. Payroll and compliance handled.",
        [("Kis tarah ka staff milta hai?", "Security guards, housekeeping, warehouse aur field staff, calling staff, technical aur non-technical staff, aur custom requirement bhi."),
         ("Payroll aur compliance kaun dekhta hai?", "Payroll, ESI/PF aur statutory compliance hamari team karti hai.")]),
}

# title fragment -> (filter, featured order on the home page)
PROJECTS = [
    ("SantaPDFTools", "web", 1), ("Sales Performance", "data", 4), ("Executive Performance", "data", None),
    ("P Food", "billing", 2), ("Stock &", "billing", None), ("MPS Billing", "billing", None),
    ("AI-Powered", "automation", None), ("Billing Management", "billing", None),
    ("WhatsApp Automation", "automation", 3), ("Smart Billing", "billing", None),
    ("Affiliate", "automation", None), ("Trading App", "web", None), ("Dynamic Web Forms", "web", 6),
    ("Excel Automation", "automation", None), ("SSC Prep", "web", 5),
]
FILTERS = [("all", "All"), ("billing", "Billing & Inventory"), ("automation", "Automation"),
           ("data", "Dashboards"), ("web", "Web & Apps")]


def esc(s):
    return html.escape(s, quote=True)


def text_of(fragment):
    return html.unescape(re.sub(r"<[^>]+>", "", fragment)).strip()


def block(s, start):
    """Returns the <div>…</div> element starting at index `start`."""
    depth = 0
    for m in re.finditer(r"<div\b|</div>", s[start:]):
        depth += 1 if m.group(0) != "</div>" else -1
        if depth == 0:
            return s[start:start + m.end()]
    raise ValueError("unbalanced div")


source = (SRC / "site.html").read_text(encoding="utf-8")
for name, svg in ART.items():
    source = source.replace("<!--ART:%s-->" % name, svg)
css = re.search(r"<style>(.*?)</style>", source, re.S).group(1) + (SRC / "enhance.css").read_text(encoding="utf-8")
body = source.split("<body>", 1)[1]
script_at = body.index("<script>")
js = body[script_at + 8:body.rindex("</script>")] + (SRC / "enhance.js").read_text(encoding="utf-8") + (SRC / "storm.js").read_text(encoding="utf-8")
markup = re.sub(r"<!-- =+[^>]*=+ -->\s*", "", body[:script_at])

starts = [(m.start(), m.group(1)) for m in re.finditer(r'<div id="page-([\w-]+)" class="page[^"]*">', markup)]
footer_at = markup.index('<footer class="ft">')
ends = [p for p, _ in starts[1:]] + [footer_at]
pages = {name: markup[a:b].strip() for (a, name), b in zip(starts, ends)}
shell_top = markup[:starts[0][0]]
shell_bottom = markup[footer_at:]
preloader = re.search(r'<div id="preloader">.*?class="boot-bar"><span></span></div>\s*</div>', shell_top, re.S).group(0)
shell_top = shell_top.replace(preloader, "")

(OUT / "assets").mkdir(exist_ok=True)
(OUT / "assets/site.css").write_text(css, encoding="utf-8")
(OUT / "assets/site.js").write_text(js, encoding="utf-8")
VERSION = hashlib.sha1((css + js).encode()).hexdigest()[:8]

# ---------- projects ----------
grid_at = pages["svc-automation"].index('<div class="work-grid')
grid = block(pages["svc-automation"], grid_at)
cards, featured = [], {}
for m in re.finditer(r'<div class="work-card ', grid):
    card = block(grid, m.start())
    title = text_of(re.search(r"<h3>(.*?)</h3>", card, re.S).group(1))
    found = [p for p in PROJECTS if p[0].lower() in title.lower()]
    category, order = (found[0][1], found[0][2]) if found else ("web", None)
    card = card.replace('<div class="work-card ', '<div data-cat="%s" class="work-card ' % category, 1)
    card = card.replace(' style="min-height:150px;"', "")
    detail = [p for p in DETAILS if p["match"].lower() in title.lower()]
    if len(detail) != 1:
        raise SystemExit("projects.py needs exactly one entry for: " + title)
    more = '<span class="work-more" aria-hidden="true">Poori detail →</span><a class="card-link" href="/projects/%s/" aria-label="%s — details"></a>' % (detail[0]["slug"], html.escape(detail[0]["name"]))
    card = card[:card.rindex("</div>")] + more + "</div>"
    cards.append(card)
    if order:
        featured[order] = card
chips = "".join('<button type="button" class="chip%s" data-filter="%s" aria-pressed="%s">%s</button>'
                % (" on" if k == "all" else "", k, "true" if k == "all" else "false", esc(v)) for k, v in FILTERS)
project_grid = '<div class="chips" role="group" aria-label="Filter projects">%s</div>\n<div class="work-grid projects-grid">%s</div>' % (chips, "\n".join(cards))
pages["svc-automation"] = pages["svc-automation"].replace(grid, project_grid)
featured_html = """<section id="featured">
    <div class="section-head center">
      <div class="eyebrow">OUR REAL PROJECTS</div>
      <h2>Yeh sab humne banaya hai.</h2>
      <p>Billing apps, WhatsApp automation, dashboards aur web platforms — asli projects, asli kaam.</p>
    </div>
    <div class="work-grid projects-grid featured-grid">%s</div>
    <p class="center-row"><a class="cta-btn" href="/projects/">Saare %d projects dekhiye →</a></p>
  </section>""" % ("\n".join(featured[k] for k in sorted(featured)), len(cards))


# ---------- shared blocks ----------
def quote_form(selected="", message=""):
    names = [v[1] for v in SERVICES.values()]
    options = "".join('<option%s>%s</option>' % (" selected" if n == selected else "", esc(n)) for n in names + ["Something else"])
    if not selected:
        options = '<option selected>Not sure yet</option>' + options
    return """<div class="quote-wrap">
    <div class="quote-copy">
      <div class="eyebrow">FREE QUOTE</div>
      <h2>Apni zaroorat bataiye, hum call karenge.</h2>
      <p>Chhota form bhariye. Hamari team aapse baat karke solution, timeline aur price batayegi.</p>
      <ul class="quote-points"><li>Free consultation</li><li>Door-to-door IT service (Jhansi aur aas-paas)</li><li>Jhansi se poore India mein service</li><li>Udyam registered business</li></ul>
      <p class="quote-mail">Email: <a href="mailto:support@cloudbrotherstech.in">support@cloudbrotherstech.in</a></p>
    </div>
    <form class="quote-form" novalidate>
      <label>Aapka naam<input name="name" autocomplete="name" required maxlength="60"></label>
      <label>Mobile number<input name="phone" type="tel" inputmode="numeric" autocomplete="tel" required maxlength="16" placeholder="10-digit number"></label>
      <label>Sheher<input name="city" autocomplete="address-level2" maxlength="60"></label>
      <label>Service<select name="service">%s</select></label>
      <label class="full">Aapko kya chahiye?<textarea name="message" rows="3" maxlength="600">%s</textarea></label>
      <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
      <button type="submit" class="cta-btn full">Request callback →</button>
      <p class="form-note full" role="status" aria-live="polite">Aapki details sirf callback ke liye use hongi. <a href="/privacy/">Privacy Policy</a></p>
    </form>
  </div>""" % (options, esc(message))


def faq_section(items):
    rows = "".join(
        '<div class="pv-item"><button class="pv-q" onclick="pvToggle(this)"><span>%s</span><span class="pv-icon">＋</span></button><div class="pv-a"><p>%s</p></div></div>'
        % (esc(q), esc(a)) for q, a in items)
    return """<section class="faq-block">
    <div class="section-head center"><div class="eyebrow">FAQ</div><h2>Aam sawaal.</h2></div>
    <div class="privacy-accordion" style="max-width:820px; margin:0 auto;">%s</div>
  </section>""" % rows


def related(key):
    keys = list(SERVICES)
    i = keys.index(key)
    links = "".join('<a class="rel-card" href="%s"><span>%s</span><b aria-hidden="true">→</b></a>'
                    % (SERVICES[k][0], esc(SERVICES[k][1])) for k in [keys[(i + n) % len(keys)] for n in (1, 2, 3)])
    return '<section><div class="section-head center"><div class="eyebrow">MORE SERVICES</div><h2>Yeh bhi dekhiye.</h2></div><div class="rel-grid">%s</div></section>' % links


def faq_schema(items):
    return {"@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in items]}


org = {
    "@type": "ProfessionalService", "@id": SITE + "/#org", "name": BRAND, "url": SITE + "/",
    "logo": LOGO % "f_png,q_auto,w_600/", "image": OG_IMAGE,
    "description": "IT infrastructure, CCTV, network security, business automation, web development, BPO, manpower and wedding services. Based in Jhansi, serving all India.",
    "email": "support@cloudbrotherstech.in",
    "founder": [
        {"@type": "Person", "name": "Sagar Singh", "jobTitle": "Founder & CEO",
         "image": "https://res.cloudinary.com/jzprzalx/image/upload/v1790227868/sagar.png",
         "sameAs": ["https://sagarsingh-portfolio.netlify.app/"]},
        {"@type": "Person", "name": "Aniket Srivastava", "jobTitle": "Managing Director",
         "image": "https://res.cloudinary.com/jzprzalx/image/upload/v1790227857/aniket.jpg"}],
    "foundingDate": "2023",
    "identifier": {"@type": "PropertyValue", "name": "Udyam Registration Number", "value": "UDYAM-UP-39-0075636"},
    "address": {"@type": "PostalAddress", "streetAddress": "Sadar Bazar, Near Khatu Shyam Temple",
                "addressLocality": "Jhansi", "addressRegion": "Uttar Pradesh", "postalCode": "284001", "addressCountry": "IN"},
    "areaServed": "IN", "hasMap": MAP_URL, "sameAs": ["https://santapdftools.com"],
    "openingHoursSpecification": {"@type": "OpeningHoursSpecification",
        "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], "opens": "00:00", "closes": "23:59"},
}
if PHONE:
    org["telephone"] = "+" + PHONE

contact_buttons = ""
if PHONE:
    contact_buttons += '<a class="fab fab-call" href="tel:+%s" aria-label="Call us">📞</a>' % PHONE
if WHATSAPP:
    contact_buttons += '<a class="fab fab-wa" href="https://wa.me/%s" target="_blank" rel="noopener" aria-label="WhatsApp us">💬</a>' % WHATSAPP


def render(path, title, desc, content, graph, crumbs=None, home=False, noindex=False):
    url = SITE + path
    nodes = [org, {"@type": "WebSite", "@id": SITE + "/#site", "url": SITE + "/", "name": BRAND, "publisher": {"@id": SITE + "/#org"}}]
    if crumbs:
        nodes.append({"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "name": n, "item": SITE + p} for i, (n, p) in enumerate(crumbs)]})
    ld = json.dumps({"@context": "https://schema.org", "@graph": nodes + graph}, ensure_ascii=False).replace("</", "<\\/")
    head = """<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="UTF-8">
<script>(function(d){var t='light';try{t=localStorage.getItem('cbt-theme')||t;if(sessionStorage.getItem('cbt-booted'))d.classList.add('booted');sessionStorage.setItem('cbt-booted','1')}catch(e){}d.setAttribute('data-theme',t);d.classList.add('js')})(document.documentElement)</script>
%(redirect)s<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>%(title)s</title>
<meta name="description" content="%(desc)s">
<meta name="robots" content="%(robots)s">
%(canonical)s<meta property="og:type" content="website">
<meta property="og:site_name" content="CLOUDBROTHERSTECH">
<meta property="og:locale" content="en_IN">
<meta property="og:title" content="%(title)s">
<meta property="og:description" content="%(desc)s">
<meta property="og:url" content="%(url)s">
<meta property="og:image" content="%(og)s">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#101A33">
<meta name="google-site-verification" content="SbJX7KgA2JON_mWrq-gyfDL3y9e9hoa5gz3t4Vr1bvs">
<link rel="icon" type="image/png" href="%(icon)s">
<link rel="apple-touch-icon" href="%(touch)s">
<link rel="preconnect" href="https://res.cloudinary.com">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/site.css?v=%(v)s">
<script type="application/ld+json">%(ld)s</script>
</head>
<body>
""" % {
        "title": esc(title), "desc": esc(desc), "url": url, "og": OG_IMAGE, "icon": FAVICON, "touch": TOUCH_ICON, "v": VERSION, "ld": ld,
        "robots": "noindex, follow" if noindex else "index, follow, max-image-preview:large",
        "canonical": "" if noindex else '<link rel="canonical" href="%s">\n' % url,
        # old bookmarks and search results used #/page addresses
        "redirect": "<script>(function(){var m=%s,k=location.hash.slice(2);if(location.hash.indexOf('#/')===0&&m[k])location.replace(m[k])})()</script>\n"
                    % json.dumps(dict({k: v[0] for k, v in SERVICES.items()}, about="/about/", privacy="/privacy/")) if home else "",
    }
    top = (preloader if home else "") + shell_top
    if not home:
        top = top.replace('<button id="page-back-btn"', '<button id="page-back-btn" class="show"')
        top = top.replace('class="mm-link" id="mm-back-link"', 'class="mm-link show" id="mm-back-link"')
    content = re.sub(r'class="page[^"]*"', 'class="page active"', content, count=1)
    doc = head + top + content + "\n" + shell_bottom + contact_buttons + '\n<script src="/assets/site.js?v=%s" defer></script>\n</body>\n</html>\n' % VERSION
    target = OUT / path.lstrip("/")
    if path.endswith("/"):
        target = target / "index.html"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(doc, encoding="utf-8")


def promote_h1(page):
    """The first big heading of a sub-page is that page's <h1>."""
    return re.sub(r'<h2 (style="font-size:clamp\(28px[^"]*")>(.*?)</h2>', r"<h1 \1>\2</h1>", page, count=1, flags=re.S)


def append_in_main(page, extra):
    i = page.rindex("</main>")
    return page[:i] + extra + "\n" + page[i:]


# ---------- home ----------
home = pages["home"]
faqs = [(text_of(q), text_of(a)) for q, a in re.findall(
    r'class="pv-q"[^>]*><span>(.*?)</span>.*?<div class="pv-a"><p>(.*?)</p>', home, re.S)]
home = home.replace("<!--FEATURED-->", featured_html).replace("<!--QUOTE_FORM-->", quote_form())
render("/", "CLOUDBROTHERSTECH — IT, CCTV & Automation Company, Jhansi",
       "CLOUDBROTHERSTECH, Jhansi: IT maintenance (AMC), door-to-door support, CCTV, cloud servers, billing software and websites. Founded by Sagar Singh.",
       home, [faq_schema(faqs)], home=True)

# ---------- services ----------
home_crumb = ("Home", "/")
for key, (path, name, title, desc, items) in SERVICES.items():
    page = promote_h1(pages[key])
    page = append_in_main(page, faq_section(items) + '<section id="quote">' + quote_form(name) + "</section>" + related(key))
    area = {"@type": "City", "name": "Jhansi"} if key in ("svc-doorstep", "svc-amc") else "IN"
    service = {"@type": "Service", "name": name, "serviceType": name, "description": desc, "url": SITE + path,
               "provider": {"@id": SITE + "/#org"}, "areaServed": area}
    render(path, title + " | " + BRAND, desc, page, [service, faq_schema(items)], crumbs=[home_crumb, (name, path)])

# ---------- projects, about, contact, privacy, 404 ----------
projects_page = """<div id="page-projects" class="page">
<main>
  <section class="page-intro">
    <div class="section-head center">
      <div class="eyebrow">PORTFOLIO</div>
      <h1>Real projects, real results.</h1>
      <p>Billing &amp; POS systems, WhatsApp automation, dashboards, web apps aur exam-prep platform — %d projects jo humne banaye hain.</p>
    </div>
    %s
  </section>
  <section id="quote">%s</section>
</main>
</div>""" % (len(cards), project_grid, quote_form("AI & Business Automation"))
render("/projects/", "Our Projects — Billing Apps, Automation & Dashboards | " + BRAND,
       "Real projects by CLOUDBROTHERSTECH: restaurant billing app, WhatsApp automation engine, GST billing CRM, Looker Studio dashboards, SantaPDFTools and more.",
       projects_page, [], crumbs=[home_crumb, ("Projects", "/projects/")])

def project_page(i, p):
    path = "/projects/%s/" % p["slug"]
    cards_ = lambda items: "".join('<div class="svc-inc-card"><h3>%s</h3><p>%s</p></div>' % (esc(h), esc(t)) for h, t in items)
    chips_ = lambda items: '<div class="svc-chip-row">%s</div>' % "".join('<span class="svc-chip">%s</span>' % esc(x) for x in items)
    head_ = lambda eyebrow, h2: '<div class="section-head"><div class="eyebrow">%s</div><h2>%s</h2></div>' % (eyebrow, h2)
    live = ""
    if p.get("live"):
        live = '<a class="cta-ghost" href="%s" target="_blank" rel="noopener">%s ↗</a>' % (esc(p["live"][0]), esc(p["live"][1]))
    image = re.search(r'<div class="work-media">.*?</div>', next(c for c in cards if p["slug"] + "/" in c), re.S)
    extra = ""
    if p.get("result"):
        extra += '<p class="proj-result"><b>Result:</b> %s</p>' % esc(p["result"])
    if p.get("note"):
        extra += '<p class="proj-note"><b>Dhyan dein:</b> %s</p>' % esc(p["note"])
    near = "".join('<a class="rel-card" href="/projects/%s/"><span>%s</span><b aria-hidden="true">→</b></a>' % (q["slug"], esc(q["name"]))
                   for q in [DETAILS[(i + n) % len(DETAILS)] for n in (1, 2, 3)])
    body_ = """<div id="page-project" class="page">
<main>
  <section class="page-intro">
    <div class="wrap proj-hero">
      <div class="svc-breadcrumb"><a href="/">Home</a> / <a href="/projects/">Projects</a> / %s</div>
      <div class="eyebrow">OUR PROJECT</div>
      <h1>%s</h1>
      <p class="proj-lead">%s</p>
      %s
      <div class="hero-ctas"><a class="cta-btn" href="#quote">Aisa system chahiye →</a>%s</div>
      %s
    </div>
  </section>
  <section>%s<p class="proj-text">%s</p>%s</section>
  <section>%s<div class="svc-inc-grid">%s</div></section>
  <section>%s<div class="svc-steps">%s</div></section>
  <section>%s%s<div class="proj-gap"></div>%s%s</section>
  %s
  <section id="quote">%s</section>
  <section>%s<div class="rel-grid">%s</div></section>
</main>
</div>""" % (
        esc(p["name"]), esc(p["h1"]), esc(p["intro"]), chips_(p["tech"][:4]), live,
        '<figure class="proj-shot">%s</figure>' % image.group(0) if image else "",
        head_("THE PROBLEM", "Ye kis pareshani ko hal karta hai."), esc(p["problem"]), extra,
        head_("FEATURES", "Isme kya-kya hai."), cards_(p["features"]),
        head_("HOW IT WORKS", "Kaise kaam karta hai."),
        "".join('<div class="svc-step"><h4>%s</h4><p>%s</p></div>' % (esc(h), esc(t)) for h, t in p["steps"]),
        head_("WHO IT IS FOR", "Kiske kaam ka hai."), chips_(p["audience"]),
        head_("TECHNOLOGY", "Kisse bana hai."), chips_(p["tech"]),
        faq_section(p["faq"]),
        quote_form(p["service"], "%s jaisa solution chahiye." % p["name"]),
        head_("MORE PROJECTS", "Aur projects."), near)
    work = {"@type": "CreativeWork", "name": p["name"], "headline": p["h1"], "description": p["desc"], "url": SITE + path,
            "creator": {"@id": SITE + "/#org"}, "keywords": ", ".join(p["tech"])}
    render(path, p["title"] + " | " + BRAND, p["desc"], body_, [work, faq_schema(p["faq"])],
           crumbs=[home_crumb, ("Projects", "/projects/"), (p["name"], path)])
    return path


project_urls = [project_page(i, p) for i, p in enumerate(DETAILS)]

render("/about/", "About Us — Sagar Singh, Aniket Srivastava & Team | " + BRAND,
       "Meet CLOUDBROTHERSTECH: Founder & CEO Sagar Singh, Managing Director Aniket Srivastava and our management and marketing team in Jhansi.",
       promote_h1(pages["about"]), [], crumbs=[home_crumb, ("About", "/about/")])

contact_page = """<div id="page-contact" class="page">
<main>
  <section class="page-intro">
    <div class="section-head center">
      <div class="eyebrow">CONTACT</div>
      <h1>Contact CLOUDBROTHERSTECH, Jhansi.</h1>
      <p>Sadar Bazar, Near Khatu Shyam Temple, Jhansi – 284001, Uttar Pradesh. Support 24×7.</p>
      <p><a href="/services/door-to-door-it-services/">🚪 <b>Door-to-door IT service:</b> engineer aapke ghar ya office aata hai →</a></p>
    </div>
    <p class="center-row"><a class="cta-btn" href="mailto:support@cloudbrotherstech.in">✉️ support@cloudbrotherstech.in</a>
    <a class="cta-ghost" href="%s" target="_blank" rel="noopener">📍 Open in Google Maps</a></p>
  </section>
  <section id="quote">%s</section>
</main>
</div>""" % (esc(MAP_URL), quote_form())
render("/contact/", "Contact Us — Free Quote | " + BRAND + ", Jhansi",
       "Contact CLOUDBROTHERSTECH in Sadar Bazar, Jhansi. Request a free quote for IT, CCTV, automation, website, staffing or wedding services.",
       contact_page, [], crumbs=[home_crumb, ("Contact", "/contact/")])

render("/privacy/", "Privacy Policy | " + BRAND, "How CLOUDBROTHERSTECH collects, uses and protects your information.",
       promote_h1(pages["privacy"]), [], crumbs=[home_crumb, ("Privacy Policy", "/privacy/")])

render("/404.html", "Page not found | " + BRAND, "This page does not exist.",
       """<div id="page-404" class="page"><main><section class="page-intro"><div class="section-head center">
<div class="eyebrow">404</div><h1>Yeh page nahi mila.</h1><p>Shayad link purana hai. Home se shuru kijiye.</p></div>
<p class="center-row"><a class="cta-btn" href="/">Go to home →</a> <a class="cta-ghost" href="/projects/">Our projects</a></p></section></main></div>""",
       [], noindex=True)

today = datetime.date.today().isoformat()
urls = ["/", "/projects/", "/about/", "/contact/"] + project_urls + [v[0] for v in SERVICES.values()] + ["/privacy/"]
(OUT / "cloudbrotherstech-in-sitemap.xml").write_text(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + "".join("  <url><loc>%s%s</loc><lastmod>%s</lastmod></url>\n" % (SITE, u, today) for u in urls)
    + "</urlset>\n", encoding="utf-8")
print("built %d pages, %d projects, version %s" % (len(urls) + 1, len(cards), VERSION))

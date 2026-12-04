#!/usr/bin/env python3
"""Studio 19 final preview layer. Legacy build contracts run before this layer;
public changes are intentionally separate from stable internal IDs and print assets."""
from pathlib import Path
import os, re, json, hashlib
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "preview-build"
assert os.getenv("CONTEXT") != "production" and os.getenv("BRANCH") != "main"
assert OUT.is_dir()
PRODUCTS = {"fotobox":"Fotobox","fotospiegel":"Foto-Spiegel","fotowohnwagen":"Foto-Wohnwagen"}
FORMS = ["kontakt", *PRODUCTS]
# The published imprint lists this mobile number. Its WhatsApp availability is
# a business acceptance gate, not a verified account or a delivered message.
WA = "https://wa.me/4915159834919?text=" + quote("Hallo FOTOPOLIS, ich interessiere mich für ein unverbindliches Angebot.")
MAIL = "mailto:kontakt@fotopolis-mieten.de?subject=FOTOPOLIS%20Eventanfrage"
NAMES = (("FOTOPOLIS MIRROR","FOTO-SPIEGEL"),("FOTOPOLIS CAMPER","FOTO-WOHNWAGEN"),
         ("FOTOPOLIS BOX","FOTOBOX"),("Foto Mirror","Foto-Spiegel"),
         ("Fotomirror","Foto-Spiegel"),("Fotospiegel","Foto-Spiegel"),("Fotowohnwagen","Foto-Wohnwagen"))
def labels(s):
    for old,new in NAMES:
        s=s.replace(old,new)
    return s
def public_labels(html):
    # Transform user-visible text and accessible labels only; preserve href,
    # value, name, data-product and legacy query/API identifiers.
    parts=re.split(r"(<[^>]+>)", html)
    for i,part in enumerate(parts):
        if i%2==0:
            parts[i]=labels(part)
        else:
            parts[i]=re.sub(r'((?:alt|aria-label|title|data-display-product|content)=")([^"]*)(")',
                lambda m:m[1]+labels(m[2])+m[3],part)
    return "".join(parts)

def remove(pattern, s, count=0):
    return re.subn(pattern,"",s,count=count,flags=re.S|re.I)

def channels():
    return ('<section class="fp19-channels" aria-label="Kontaktmöglichkeiten">'
        '<h2>Dein direkter Kontakt</h2><p>Nutze das Online-Formular für eine zentral erfasste Anfrage '
        'oder kontaktiere uns direkt. WhatsApp und E-Mail öffnen einen externen Dienst; '
        'Nachrichten werden erst durch dich versendet und nicht automatisch im Anfragepostfach erfasst.</p>'
        '<div class="fp19-actions"><a class="button gold" href="'+WA+'" target="_blank" rel="noopener noreferrer" '
        'data-fp19-whatsapp>WhatsApp öffnen</a>'
        '<a class="button fp19-secondary" href="'+MAIL+'">E-Mail schreiben</a></div>'
        '<small>WhatsApp-Kontakt in dieser Testversion noch nicht fachlich bestätigt. '
        'Bitte keine echten Kundendaten in der Vorschau verwenden.</small></section>')

def scope(name):
    return ('<section class="fp19-scope" aria-labelledby="fp19-scope-title"><div class="inner">'
        '<span class="kicker">LEISTUNGSUMFANG</span><h2 id="fp19-scope-title">Was gehört zu deinem '+name+'-Angebot?</h2>'
        '<p>Die genaue Ausstattung und der Preis werden vor der Buchung schriftlich abgestimmt. '
        'Die folgenden Punkte sind keine Zusage, dass sie enthalten oder verfügbar sind.</p>'
        '<dl class="fp19-scope-grid">'
        '<div><dt>Ausdrucke</dt><dd>Druckformat und Druckkontingent individuell bestätigen lassen.</dd></div>'
        '<div><dt>Fotozubehör</dt><dd>Art, Umfang und Bereitstellung im Angebot klären.</dd></div>'
        '<div><dt>Fotoalbum / Gästebuch</dt><dd>Verfügbarkeit und eventuelle Zusatzkosten erfragen.</dd></div>'
        '<div><dt>Spiele &amp; Extras</dt><dd>Verfügbarkeit und Umfang individuell abstimmen.</dd></div>'
        '</dl><a class="button gold" href="#terminanfrage">Leistungen anfragen</a></div></section>')

before={}
after={}
for path in sorted(OUT.rglob("index.html")):
    rel=path.relative_to(OUT)
    if "admin" in rel.parts: continue
    page=path.read_text(encoding="utf-8")
    if 'class="site-header studio-header"' not in page: continue
    before[str(rel)]=hashlib.sha256(page.encode()).hexdigest()
    slug=rel.parts[0] if len(rel.parts)>1 else ""
    if slug=="designvorlagen":
        # The catalogue source and authenticated editor are not deleted.
        continue
    page=public_labels(page)
    page=page.replace("Drei Charaktere. <em>Ein Gefühl.</em>","Unsere drei Pakete")
    page=page.replace("DIE FOTOPOLIS ERLEBNISWELTEN","FOTOPOLIS / UNSERE ANGEBOTE")
    page=page.replace("Jedes anders. Alle dafür gemacht, Erinnerungen unvergesslich zu machen.",
        "Drei unterschiedliche Fotoerlebnisse für deine Veranstaltung. Entdecke das passende Angebot.")
    # No public template entry points in navigation, cards or page sections.
    page,_=remove(r'<section\b[^>]*class="fpv2-preview-section[^"]*"[^>]*>.*?</section>',page)
    page,_=remove(r'<a\b[^>]*href="/designvorlagen/[^"]*"[^>]*>.*?</a>',page)
    page=page.replace('<strong>Fotoerlebnisse</strong>','<strong>Unsere Pakete</strong>')
    if slug in FORMS:
        picker=r'<div class="studio9-design-field" data-studio9-design-picker>.*?</div></div></div>'
        page,n=re.subn(picker,'<input type="hidden" name="vorlage" value="">',page,count=1,flags=re.S)
        assert n==1, f"Design picker not found: {slug}"
        page,_=remove(r'<script\b[^>]*src="/(?:studio9-design|studio12-contact-transfer)\.js"[^>]*></script>',page)
        marker='name="fp_request_key" value="">'
        assert page.count(marker)==1, slug
        page=page.replace(marker,marker+'<input type="hidden" name="fp_request_source" value="'+("website" if slug=="kontakt" else "product")+'">',1)
        # Keep the existing form name and consent unchanged. Direct links never submit.
        if slug=="kontakt":
            page=page.replace('<span>Individuelles Fotolayout</span>','<span>Gestaltungswünsche besprechen</span>')
            page=page.replace('</main>', '<div class="inner">'+channels()+'</div></main>',1)
        else:
            page=page.replace('</main>',scope(PRODUCTS[slug])+'<div class="inner">'+channels()+'</div></main>',1)
            if slug=="fotobox":
                page=page.replace("Fotografie, die Menschen zusammenbringt.","Gemeinsam kreativ. Gemeinsam Erinnerungen schaffen.")
                page=page.replace("Die klassische Fotobox sorgt für spontane Bilder zwischen Tanzfläche, Empfang und Lieblingsmenschen. Gäste werden selbst kreativ – und nehmen Erinnerungen aus dem Event mit.",
                    "Ob Hochzeit, Geburtstag oder Firmenfeier: Die Fotobox ist ein Treffpunkt für deine Gäste. Gemeinsam entstehen spontane Aufnahmen und persönliche Erinnerungen. Wir stimmen Druckoptionen, Zubehör und Gestaltung vorab mit dir ab.")
    if slug=="datenschutz":
        page=page.replace('</main>','<section class="inner fp19-channels"><h2>Kontakt über externe Dienste</h2>'
            '<p>Bei freiwilliger Kontaktaufnahme über WhatsApp öffnest du den externen Dienst. '
            'Es gelten auch dessen Datenschutzinformationen. Nutze alternativ das Webformular oder E-Mail.</p></section></main>',1)
    page=page.replace("</head>",'<link rel="stylesheet" href="/studio19-customer.css"></head>',1)
    assert 'data-studio9-design-picker' not in page
    assert 'href="/designvorlagen/' not in page
    path.write_text(page,encoding="utf-8")
    after[str(rel)]=hashlib.sha256(page.encode()).hexdigest()

# Retain a blank form field for existing Netlify and backend contract; disable
# the old query parameter, summary labels and design-session transfer.
contact=OUT/"contact-flow.js"
js=contact.read_text(encoding="utf-8")
js,n=re.subn(r'  const selectedDesignRaw = .*?  const currentDesign=\(\)=>designField\?\.value\|\|"";',
             '  const currentDesign=()=>"";',js,count=1,flags=re.S)
assert n==1
js=js.replace('    "DESIGNVORLAGE", currentDesign() || "noch offen",\n','')
js=js.replace('      "Designvorlage: " + (currentDesign() || "keine Vorauswahl"),\n','')
js=js.replace('      "Fotoerlebnis: " + d.product,','      "Fotoerlebnis: " + displayProduct(d.product),')
js=js.replace('    "FOTOERLEBNIS", d.product || "noch offen",','    "FOTOERLEBNIS", displayProduct(d.product) || "noch offen",')
js=js.replace('  const currentDesign=()=>"";', '  const displayProduct=p=>({Fotospiegel:"Foto-Spiegel",Fotowohnwagen:"Foto-Wohnwagen"}[p]||p);')
contact.write_text(js,encoding="utf-8")
product=OUT/"product-enquiry-v6.js"
js=product.read_text(encoding="utf-8").replace('design:field("vorlage")?.value||""','design:""')
js=js.replace('    "FOTODESIGN: "+(d.design||"Noch offen"),\n','').replace('    if(d.design)params.set("vorlage",d.design);\n','')
assert 'payload.append("fp_request_key",studio14KeyField.value);' in js
js=js.replace('payload.append("fp_request_key",studio14KeyField.value);','payload.append("fp_request_key",studio14KeyField.value);\n    payload.append("fp_request_source","product");',1)
product.write_text(js,encoding="utf-8")

# A new cache key invalidates the former public chooser on installed previews.
sw=OUT/"service-worker.js"
worker=sw.read_text(encoding="utf-8")
worker,n=re.subn(r"const CACHE\s*=\s*['\"][^'\"]+['\"]", "const CACHE='fotopolis-studio19-customer-r1'",worker,count=1)
assert n==1
worker=worker.replace("'/studio9-design.js',","").replace("'/studio12-contact-transfer.js',","")
worker=worker.replace("'/styles.css',","'/styles.css', '/studio19-customer.css',",1)
sw.write_text(worker,encoding="utf-8")

(OUT/"studio19-customer.css").write_text("""
.fp19-channels,.fp19-scope { margin-block:clamp(24px,5vw,64px); padding:clamp(20px,4vw,36px); border:1px solid #DDD5CB; border-radius:16px; background:#FFFCF8; color:#181512; }
.fp19-scope { border-radius:0; }
.fp19-channels h2,.fp19-scope h2 { margin:0 0 12px; }
.fp19-actions { display:flex; flex-wrap:wrap; gap:12px; margin-block:20px; }
.fp19-actions .button { min-height:44px; }
.fp19-secondary { color:#181512!important; border:1px solid #AA7A00; background:transparent!important; }
.fp19-scope-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr)); gap:14px; margin-block:24px; }
.fp19-scope-grid div { padding:16px; border:1px solid #DDD5CB; border-radius:10px; }
.fp19-scope-grid dt { font-weight:700; margin-bottom:6px; }
.fp19-scope-grid dd { margin:0; line-height:1.55; }
.fp19-channels small { display:block; line-height:1.5; color:#6D655C; }
.fp19-actions a:focus-visible { outline:3px solid #AA7A00; outline-offset:3px; }
""",encoding="utf-8")

# Final-output gates, not just checks of intermediate legacy HTML.
home=(OUT/"index.html").read_text(encoding="utf-8")
assert home.count("Unsere drei Pakete")==1 and "design-teaser-title" not in home
assert all(name in home for name in PRODUCTS.values())
assert home.count('class="v4-product-card"')==3
for slug in FORMS:
    html=(OUT/slug/"index.html").read_text(encoding="utf-8")
    assert html.count('name="fp_request_key"')==1 and html.count('name="fp_request_source"')==1
    assert html.count('name="vorlage"')==1 and 'name="vorlage" value=""' in html
    assert 'name="datenschutz_ok"' in html and 'data-fp19-whatsapp' in html
    assert 'data-studio9-design-picker' not in html
    assert 'studio12-contact-transfer.js' not in html
    assert 'href="/designvorlagen/' not in html
    assert 'kontakt@fotopolis-mieten.de' in html
    if slug in PRODUCTS: assert 'fp19-scope-title' in html
assert (OUT/"admin/designstudio/index.html").is_file()
assert (ROOT/"private-design-assets/catalogue.json").is_file()
(OUT/"studio19-release.json").write_text(json.dumps({
    "release":"Studio 19.0","status":"PARTIAL / NO-GO","checks":"final output static contracts only",
    "before_sha256":before,"after_sha256":after,
    "whatsapp_account_verified":False,"authenticated_e2e":False
},indent=2)+"\n",encoding="utf-8")
print("STUDIO 19 FINAL STATIC QA PASS:",len(after),"public pages; 4 form contracts; internal editor retained")

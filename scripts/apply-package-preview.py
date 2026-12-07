"""Publish price catalogue at the actual premium navigation route and legacy alias."""
from pathlib import Path
import shutil, re, json
root=Path(__file__).resolve().parents[1]
out=root/'preview-build'
src=root/'site'
(out/'assets').mkdir(exist_ok=True)
for name in ['packages.json','packages.js','packages.css']:
    shutil.copyfile(src/'assets'/name,out/'assets'/name)
# The catalogue is added after the CI 2.1 pipeline. Enforce the central palette.
ci_path='/assets/brand/v2-1/fotopolis-ci-2.1.css'
ci=(out/ci_path.lstrip('/')).read_text(encoding='utf-8')
package_css=(out/'assets/packages.css').read_text(encoding='utf-8')
assert not re.search(r'#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\s*\(', package_css), 'Hard-coded catalogue colours: use CI 2.1 tokens'
definitions=set(re.findall(r'(--fp-[\w-]+)\s*:', ci+package_css))
references=set(re.findall(r'var\((--fp-[\w-]+)', package_css))
assert references <= definitions, f'Unknown CI 2.1 tokens: {references-definitions}'
assert all(token in references for token in ('--fp-logo-yellow','--fp-ivory','--fp-obsidian','--fp-espresso','--fp-font-display','--fp-font-body','--fp-radius-card','--fp-radius-button'))
source=(src/'leistungen/index.html').read_text(encoding='utf-8')
section=re.search(r'<section class="section fp-price-page".*?</script>',source,re.S).group()
section=section.replace('<div class="container">','<div class="inner">',1)
# Styles load with the existing premium theme; the deferred script runs after markup.
section, assets=section.split('<link rel="stylesheet"',1)
assets='<link rel="stylesheet"'+assets
target=out/'pakete/index.html'
assert target.exists(), 'Actual navigation route /pakete/ missing'
page=target.read_text(encoding='utf-8')
main=re.search(r'<main\b[^>]*>',page).group()
page,n=re.subn(r'<main\b[^>]*>.*?</main>',lambda m:main+section+'</main>',page,count=1,flags=re.S)
assert n==1
page=page.replace('<script defer src="/package-planner.js"></script>','')
assert '</head>' in page
page=page.replace('</head>',assets+'</head>',1)
target.write_text(page,encoding='utf-8')
alias=out/'leistungen/index.html'
alias.parent.mkdir(exist_ok=True)
alias.write_text(page,encoding='utf-8')
for slug in ['', 'fotobox','fotospiegel','fotowohnwagen']:
    path=out/slug/'index.html'
    html=path.read_text(encoding='utf-8')
    html=html.replace('</main>','<section class="inner fp19-channels"><h2>Pakete und Preise</h2><a class="button gold" href="/pakete/">Pakete vergleichen und Angebot konfigurieren</a></section></main>',1)
    path.write_text(html,encoding='utf-8')
# Invalidate stale installed-app content; existing network-first strategy stays intact.
sw=out/'service-worker.js'
worker=sw.read_text(encoding='utf-8')
worker,n=re.subn(r"const CACHE\s*=\s*['\"][^'\"]+['\"]","const CACHE='fotopolis-package-prices-r4-ci21'",worker,count=1)
assert n==1
sw.write_text(worker,encoding='utf-8')
d=json.loads((out/'assets/packages.json').read_text(encoding='utf-8'))
for path in (target,alias):
    result=path.read_text(encoding='utf-8')
    assert ci_path in result and '/assets/packages.css?v=4-ci21' in result
    assert result.index(ci_path) < result.index('/assets/packages.css?v=4-ci21')
    assert result.count('class="fp-price-card')==9
    assert all(f'{price} €' in result for p in d['products'] for price in p['prices'])
    assert all(name in result and f'{price} €' in result for name,price in d['extras'])
    assert all(name in result and f'{price} €' in result for name,price in d['events'])
    assert all(f'id="{anchor}"' in result for anchor in ['pakete-vergleich','leistungsumfang','paketfinder','price-form'])
    assert result.count('class="fp-event-card"')==4
    assert result.count('data-product=')==9
    assert all(f'id="{i}"' in result for i in ['quote-package','breakdown','total','quote-email'])
    # Verify the actual image URLs after Studio 18's approved CI21 renaming.
    for image in re.findall(r'<img\b[^>]+src="(/assets/images/[^"]+)"', section):
        assert (out/image.lstrip('/')).is_file(), f"Missing branded package image: {image}"
    assert 'data-package-planner' not in result and 'Preis &amp; Verfügbarkeit: auf Anfrage' not in result
assert 'href="/pakete/' in (out/'index.html').read_text(encoding='utf-8')
print('PACKAGE PREVIEW OUTPUT QA PASS: /pakete/ and /leistungen/ — 9 packages, 20 extras, 4 events')

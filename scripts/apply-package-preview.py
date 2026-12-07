from pathlib import Path
import shutil,re
root=Path(__file__).resolve().parents[1]
out=root/'preview-build'
src=root/'site'
(out/'assets').mkdir(exist_ok=True)
for name in ['packages.json','packages.js','packages.css']:
    shutil.copyfile(src/'assets'/name,out/'assets'/name)
source=(src/'leistungen/index.html').read_text()
section=re.search(r'<section class="section"><div class="container"><p class="eyebrow">Preisübersicht.*?</section><link.*?</script>',source,re.S).group()
section=section.replace('<div class="container">','<div class="inner">',1)
target=out/'leistungen/index.html'
target.parent.mkdir(exist_ok=True)
if target.exists():
    page=target.read_text()
else:
    page=(out/'index.html').read_text()
page=re.sub(r'<main\b[^>]*>.*?</main>',lambda m:'<main id="main">'+section+'</main>',page,count=1,flags=re.S)
target.write_text(page)
for slug in ['', 'fotobox','fotospiegel','fotowohnwagen']:
    path=out/slug/'index.html'
    html=path.read_text()
    html=html.replace('</main>','<section class="inner fp19-channels"><h2>Pakete und Preise</h2><a class="button gold" href="/leistungen/">Pakete vergleichen und Angebot konfigurieren</a></section></main>',1)
    path.write_text(html)
assert 'id="price-form"' in target.read_text()
print('PACKAGE PREVIEW OUTPUT QA PASS')

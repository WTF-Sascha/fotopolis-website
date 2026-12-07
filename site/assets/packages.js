'use strict';
(async () => {
  const $ = id => document.getElementById(id);
  const euro = n => new Intl.NumberFormat('de-DE', {style:'currency', currency:'EUR'}).format(n);
  const form = $('price-form');
  try {
    const response = await fetch('/assets/packages.json?v=2', {cache:'no-cache'});
    if (!response.ok) throw Error('catalog');
    const d = await response.json();
    d.products.forEach((p,i) => $('product').add(new Option(p.name,i)));
    d.tiers.forEach((t,i) => $('tier').add(new Option(t,i)));
    $('tier').value = 1;
    const exclusive = [[4,5,6,17],[3,8],[9,10],[11,12],[18,19]];
    function render() {
      const j = +$('tier').value;
      const old = new Set([...$('extras').querySelectorAll('input:checked')].map(c => +c.value));
      $('extras').replaceChildren();
      d.extras.forEach(([name,price],i) => {
        if ((i===2 && j>0) || (i===3 && j===2) || ([4,5,6].includes(i) && j===0) ||
            (i===7 && j===0) || (i===9 && j>0) || (i===10 && j===2) || (i===17 && j!==2)) return;
        const l = document.createElement('label'), c = document.createElement('input');
        c.type='checkbox'; c.value=i; c.checked=old.has(i);
        l.append(c,document.createTextNode(name+' · '+(d.fromExtras.includes(i)?'ab ':'')+euro(price)));
        $('extras').append(l);
      });
      calc();
    }
    function calc() {
      const p=+$('product').value, j=+$('tier').value;
      const distance=$('distance').valueAsNumber, hours=$('hours').valueAsNumber, days=$('days').valueAsNumber;
      if (!form.checkValidity() || ![distance,hours,days].every(Number.isFinite)) {
        $('total').textContent='Bitte gültige Werte eingeben'; $('breakdown').textContent='';
        $('quote-email').removeAttribute('href'); return null;
      }
      const ids=[...$('extras').querySelectorAll('input:checked')].map(c=>+c.value);
      const selected=ids.map(i=>d.extras[i]);
      const base=d.products[p].prices[j]*100, extra=selected.reduce((s,x)=>s+x[1]*100,0);
      const travel=Math.max(0,distance-d.includedKm)*d.products[p].travelCents;
      const staff=hours*d.attendance*100, duration=days*d.products[p].extraDay*100;
      const total=base+extra+travel+staff+duration, prefix=ids.some(i=>d.fromExtras.includes(i))?'ab ':'';
      $('total').textContent=prefix+euro(total/100);
      $('breakdown').textContent='Paket '+euro(base/100)+' · Extras '+euro(extra/100)+' · Anfahrt '+euro(travel/100)+' · Betreuung '+euro(staff/100)+' · Zusatztage '+euro(duration/100);
      const quote=[d.products[p].name+' '+d.tiers[j],...selected.map(([name,price],i)=>name+' ('+(d.fromExtras.includes(ids[i])?'ab ':'')+euro(price)+')'),
        'Entfernung: '+distance+' km','Zusätzliche Eventtage: '+days,'Betreuung: '+hours+' Std.',
        'Wunschtermin: '+($('event-date').value||'offen'),'Veranstaltungsort: '+($('event-location').value||'offen'),
        'Unverbindlicher Richtpreis: '+prefix+euro(total/100)].join('\n');
      $('quote-email').href='mailto:kontakt@fotopolis-mieten.de?subject='+encodeURIComponent('FOTOPOLIS Paket-Anfrage')+'&body='+encodeURIComponent(quote);
      return quote;
    }
    $('product').addEventListener('change',render); $('tier').addEventListener('change',render);
    $('extras').addEventListener('change',e=>{
      const c=e.target;
      if(c.matches('input:checked')) {
        const group=exclusive.find(g=>g.includes(+c.value));
        if (+c.value===15 || [13,14].includes(+c.value)) for (const other of $('extras').querySelectorAll('input:checked')) if (other!==c && (+c.value===15 ? [13,14].includes(+other.value) : +other.value===15)) other.checked=false;
        if(group) for(const other of $('extras').querySelectorAll('input:checked')) if(other!==c && group.includes(+other.value)) other.checked=false;
      }
      calc();
    });
    form.addEventListener('input',calc);
    form.addEventListener('submit',async e=>{
      e.preventDefault(); const quote=calc(); if(!quote)return;
      try {await navigator.clipboard.writeText(quote); $('copy-status').textContent='Konfiguration kopiert.';}
      catch { $('copy-status').textContent='Kopieren nicht verfügbar. Nutze die E-Mail-Vorlage oder übernimm den Preis manuell.';}
    });
    document.querySelectorAll('#package-grid button[data-product]').forEach(b=>{
      b.disabled=false; b.addEventListener('click',()=>{
        $('product').value=b.dataset.product; $('tier').value=b.dataset.tier; render();
        $('paketfinder').scrollIntoView({block:'start'}); $('product').focus({preventScroll:true});
      });
    });
    form.hidden=false; $('price-load-status').hidden=true; render();
  } catch {
    $('price-load-status').textContent='Preisrechner derzeit nicht verfügbar. Alle Preise sind oben sichtbar.';
    form.hidden=true;
  }
})();

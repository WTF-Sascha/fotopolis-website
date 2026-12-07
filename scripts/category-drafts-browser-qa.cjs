const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});
 try{
 const page=await browser.newPage();
 const rows=[];
 const assets=['one','two'].map((id,i)=>({id,filename:id+'.jpg',alt_text:'Motiv '+i,state:'privat'}));
 let conflict=false,snapshot=null;
 await page.route('http://localhost/**',async route=>{
 const req=route.request(),path=new URL(req.url()).pathname;
 if(path==='/')return route.fulfill({contentType:'text/html',body:'<section id="cms"></section>'});
 let data={},status=200;
 if(path.endsWith('/media'))data={rows:assets};
 if(path.endsWith('/category-drafts')){
 if(req.method()==='POST'){
 const b=req.postDataJSON();if(b.action){
 const item=rows.find(row=>row.id===b.id);
 item.preview_version=b.action==='publish'?item.version:null;
 snapshot=b.action==='publish'?{id:item.id,body:item.body,alt_text:'Motiv'}:null;
 data={item};
 }else if(conflict){status=409;data={error:'Versionskonflikt'};}else{
 const item={id:b.id,category:b.category,body:b.body,media_id:b.mediaId,version:b.version+1};
 const i=rows.findIndex(x=>x.id===item.id);
 if(i===-1)rows.push(item);else rows[i]=item;
 data={item};}
 }else data={rows};
 }
 await route.fulfill({status,json:data});
 });
 await page.goto('http://localhost/');
 const js=readFileSync('concepts/premium-v2/admin/dashboard/command-center-app.js','utf8');
 await page.addScriptTag({content:js.replace('export function setupCommandCenter','function setupCommandCenter')+';setupCommandCenter({getToken:async()=>"test",role:"owner"})'});
 const section=page.locator('section.cc-live');
 for(const [i,category] of ['fotobox','fotospiegel','fotowohnwagen'].entries()){
 await section.getByLabel('Kategorie',{exact:true}).selectOption(category);
 if(i!==1)await section.getByLabel('Text',{exact:true}).fill('Text '+category);
 if(i!==2)await section.getByLabel('Bild aus der Mediathek').selectOption('one');
 await section.getByText('Kategorieentwurf speichern').click();
 await section.getByText('Entwurf gespeichert · Revision 1').waitFor();
 assert.equal(rows.length,i+1);
 }
 await section.getByLabel('Kategorie',{exact:true}).selectOption('fotobox');
 await section.getByLabel('Eintrag',{exact:true}).selectOption(rows[0].id);
 await section.getByLabel('Bild aus der Mediathek').selectOption('two');
 await section.getByLabel('Text',{exact:true}).fill('Bearbeitet');
 await section.getByText('Kategorieentwurf speichern').click();
 await section.getByText('Entwurf gespeichert · Revision 2').waitFor();
 await section.getByText('Einträge und Medien neu laden').click();
 assert.equal(await section.getByLabel('Bild aus der Mediathek').inputValue(),'two');
 assert.equal(await section.getByLabel('Text',{exact:true}).inputValue(),'Bearbeitet');
 await section.getByText('Für Vorschau freigeben').click();
 await section.getByText('Für die Produktvorschau freigegeben.').waitFor();
 const product=await browser.newPage();
 await product.route('https://deploy-preview-1--fotopolis-preview.netlify.app/**',route=>{
   const url=new URL(route.request().url());
   if(url.pathname==='/fotobox/')return route.fulfill({contentType:'text/html',body:'<main></main>'});
   return route.fulfill({json:{rows:snapshot&&url.searchParams.get('category')==='fotobox'?[snapshot]:[]}});
 });
 await product.addInitScript({path:'concepts/premium-v2/product-enquiry-v6.js'});
 await product.goto('https://deploy-preview-1--fotopolis-preview.netlify.app/fotobox/');
 await product.getByText('Bearbeitet').waitFor();
 assert.equal(await product.getByAltText('Motiv').count(),1);
 await section.getByText('Freigabe zurücknehmen').click();
 await section.getByText('Aus der Produktvorschau entfernt.').waitFor();
 await Promise.all([product.waitForResponse(r=>r.url().includes('category-preview')),product.reload()]);
 assert.equal(await product.getByText('Bearbeitet').count(),0);
 conflict=true;
 await section.getByLabel('Text',{exact:true}).fill('Eigene Änderung');
 await section.getByText('Kategorieentwurf speichern').click();
 await section.getByText('Versionskonflikt (HTTP 409)').waitFor();
 assert.equal(await section.getByLabel('Text',{exact:true}).inputValue(),'Eigene Änderung');
 console.log('Chromium OK: three categories, mixed/image-only/text-only drafts, edit and replace image, reload, revision conflict.');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});

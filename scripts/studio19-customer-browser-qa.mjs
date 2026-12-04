#!/usr/bin/env node
// Real Chromium, isolated local build only. All writes are intercepted or aborted.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import {chromium} from "playwright";
import {normalizeVerifiedForm} from "../netlify/functions/fotopolis-studio14-form-events.mjs";
const phase=process.argv[2]||"after";
assert.ok(["before","after"].includes(phase));
const base=process.env.SITE_BASE_URL||"http://127.0.0.1:8765";
assert.ok(/^http:\/\/127\.0\.0\.1:\d+$/.test(base),"QA must be local");
const output="studio19-qa/"+phase;
await fs.mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true});
const routes=["/","/fotobox/","/fotospiegel/","/fotowohnwagen/","/kontakt/","/admin/login/"];
const findings=[];
const id="c5c09d1e-c2eb-40eb-8bb9-fb68b9f58df1";
const synthetic={"form-name":"fotopolis-studio9-anfrage",fp_request_key:id,fp_request_source:"product",
  name:"Synthetic QA",email:"test@invalid.example",produkt:"Fotospiegel",datum:"2027-01-20",ort:"QA",
  details:"Nur Test",anlass:"Hochzeit",tageszeit:"Abend",gaeste:"100",kontaktweg:"E-Mail",
  wunsch:["Zubehör","Album"],datenschutz_ok:"Ja",website:""};
const mapped=normalizeVerifiedForm(synthetic);
assert.ok(mapped);assert.equal(mapped.key,id);assert.equal(mapped.source,"product");assert.equal(mapped.product,"Fotospiegel");
for(const v of ["Nur Test","Hochzeit","Abend","100","E-Mail","Zubehör, Album"])assert.ok(mapped.notes.includes(v));
assert.equal(normalizeVerifiedForm({...synthetic,datenschutz_ok:"Nein"}),null);
assert.equal(normalizeVerifiedForm({...synthetic,fp_request_key:"invalid"}),null);
try{
 for(const width of [320,390,768,1024,1440]){
   const context=await browser.newContext({viewport:{width,height:1000},serviceWorkers:"block"});
   await context.route("**/*",route=>{
     const req=route.request(),url=new URL(req.url());
     if(url.origin!==base||req.method()!=="GET")return route.abort();
     if(url.pathname.startsWith("/api/"))return route.fulfill({status:503,contentType:"application/json",body:"{}"});
     return route.continue();
   });
   for(const path of routes){
     const page=await context.newPage();
     const errors=[];page.on("pageerror",error=>errors.push(error.message));
     await page.goto(base+path,{waitUntil:"domcontentloaded"});
     await page.locator("body").waitFor();
     await page.evaluate(async()=>{await document.fonts.ready;for(const img of document.images)img.loading="eager";});
     await page.waitForTimeout(300);
     const state=await page.evaluate(()=>({
       width:innerWidth,scroll:document.documentElement.scrollWidth,
       broken:[...document.images].filter(x=>x.complete&&x.naturalWidth===0&&x.getAttribute("src")).map(x=>x.getAttribute("src")),
       h1:document.querySelector("h1")?.textContent?.trim()||""
     }));
     if(phase==="after"&&!path.startsWith("/admin/")){
       assert.ok(state.scroll<=width+2,path+" horizontal overflow "+state.scroll+"/"+width);
       assert.equal(await page.locator('[data-studio9-design-picker]').count(),0);
       assert.equal(await page.locator('a[href^="/designvorlagen/"]').count(),0);
       assert.equal(state.broken.length,0,path+" broken images "+state.broken.join(","));
       assert.deepEqual(errors,[],path+" page exceptions");
       if(path==="/"){
         assert.equal(await page.getByRole("heading",{name:"Unsere drei Pakete",exact:true}).count(),1);
         assert.equal(await page.locator(".v4-product-card").count(),3);
         assert.equal(await page.locator("#design-teaser-title").count(),0);
       }else{
         assert.equal(await page.locator("[data-fp19-whatsapp]").count(),1);
         assert.equal(await page.locator('input[name="fp_request_source"]').count(),1);
         assert.equal(await page.locator('input[name="vorlage"]').inputValue(),"");
       }
     }
     await page.screenshot({path:output+"/"+(path==="/"?"home":path.replaceAll("/","_"))+"-"+width+".png",fullPage:true,animations:"disabled"});
     findings.push({path,width,...state,errors});
     await page.close();
   }
   await context.close();
 }
 if(phase==="after"){
   const ctx=await browser.newContext({viewport:{width:390,height:900},serviceWorkers:"block"});
   let submitted=[];
   await ctx.route("**/*",route=>{
     const r=route.request(),u=new URL(r.url());
     if(u.origin!==base)return route.abort();
     if(r.method()==="POST"&&u.pathname==="/kontakt/"){
       const data=new URLSearchParams(r.postData()||"");submitted.push(Object.fromEntries(data));
       return route.fulfill({status:200,body:"test stub"});
     }
     if(u.pathname.startsWith("/api/"))return route.fulfill({status:503,contentType:"application/json",body:"{}"});
     if(r.method()!=="GET")return route.abort();
     return route.continue();
   });
   const page=await ctx.newPage();
   await page.goto(base+"/fotospiegel/?vorlage=FP-023",{waitUntil:"domcontentloaded"});
   await page.locator('[name="datum"]').fill("2027-01-20");
   await page.locator("[data-product-next]").click();
   await page.locator('[name="name"]').fill("Synthetic QA");
   await page.locator('[name="email"]').fill("test@invalid.example");
   await page.locator('[name="datenschutz_ok"]').check();
   await page.locator("[data-studio9-product-submit]").click();
   await page.waitForFunction(()=>document.querySelector("[data-product-request-status]")?.textContent.includes("übermittelt"));
   assert.equal(submitted.length,1);
   assert.equal(submitted[0].produkt,"Fotospiegel");assert.equal(submitted[0].fp_request_source,"product");
   assert.equal(submitted[0].vorlage,"");assert.match(submitted[0].fp_request_key,/^[a-f0-9-]{36}$/i);
   await ctx.close();
 }
}finally{
 await fs.writeFile(output+"/findings.json",JSON.stringify(findings,null,2));
 await browser.close();
}
console.log("Studio 19 "+phase+" local browser checks passed; no actual submissions or external messages.");

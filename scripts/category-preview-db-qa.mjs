import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {randomUUID} from "node:crypto";
import {PGlite} from "@electric-sql/pglite";

test("saved revisions, scoped preview images, withdrawal and archives",async t=>{
  const db=new PGlite();
  t.after(()=>db.close());
  await db.exec(`CREATE SCHEMA fotopolis_studio13;
    CREATE TABLE fotopolis_studio13.media_assets(id uuid PRIMARY KEY,state text,image_data bytea,mime_type text,alt_text text);
    CREATE TABLE fotopolis_studio13.audit_events(user_id uuid,action text,target_type text,target_id text);`);
  for(const name of ["studio19-2-category-drafts","studio19-3-category-preview"]){
    await db.exec(await readFile("migrations/"+name+".sql","utf8"));
  }
  const owner=randomUUID(),id=randomUUID(),mediaId=randomUUID();
  await db.query("INSERT INTO fotopolis_studio13.media_assets VALUES ($1,'privat','demo','image/png','Fotobox')",[mediaId]);
  t.mock.module("@neondatabase/serverless",{namedExports:{neon:()=>async(parts,...args)=>{
    const sql=parts.reduce((out,part,i)=>out+(i?"$"+i:"")+part,"");
    return (await db.query(sql,args)).rows;
  }}});
  t.mock.module("../netlify/functions/fotopolis-admin-session.mjs",{namedExports:{
    devDatabaseConnection:()=>"test",validDevDeploy:()=>true,samePreviewOrigin:()=>true,
    authorizeAdmin:()=>({userId:owner,role:"owner"}),response:(body,status)=>Response.json(body,{status})
  }});
  const admin=(await import("../netlify/functions/fotopolis-studio13-admin.mjs")).default;
  const gateway=(await import("../netlify/functions/fotopolis-studio13-public.mjs")).default;
  const context={deploy:{context:"deploy-preview"}};
  const base="https://deploy-preview-1--fotopolis-preview.netlify.app/api/fotopolis/studio13/";
  const save=data=>admin(new Request(base+"admin/category-drafts",{method:"POST",
    headers:{"content-type":"application/json"},body:JSON.stringify({id,...data})}),context);
  const read=(query,ctx=context)=>gateway(new Request(base+"category-preview?category="+query),ctx);
  const rows=async()=> (await (await read("fotobox")).json()).rows;
  const draft={category:"fotobox",version:0,body:"Erster Text",mediaId};
  assert.equal((await save(draft)).status,201);
  assert.deepEqual(await rows(),[]);
  const release={action:"publish",version:1,previewVersion:null};
  assert.equal((await save(release)).status,200);
  assert.equal((await save({...draft,version:1,body:"Neuer Text"})).status,200);
  assert.equal((await rows())[0].body,"Erster Text");
  assert.equal((await save(release)).status,409);
  assert.equal((await read("fotospiegel&image="+id)).status,404);
  assert.equal(await (await read("fotobox&image="+id)).text(),"demo");
  assert.equal((await read("fotobox",{deploy:{context:"production"}})).status,404);
  assert.equal((await save({...release,version:2,previewVersion:1})).status,200);
  assert.equal((await rows())[0].body,"Neuer Text");
  await db.query("UPDATE fotopolis_studio13.media_assets SET state='archiviert' WHERE id=$1",[mediaId]);
  assert.equal((await read("fotobox&image="+id)).status,404);
  assert.equal((await rows())[0].alt_text,null);
  assert.equal((await save({action:"withdraw",version:2,previewVersion:2})).status,200);
  assert.deepEqual(await rows(),[]);
});

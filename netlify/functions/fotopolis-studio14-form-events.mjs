// Studio 14 secure verified-Form intake for the isolated FOTOPOLIS preview.
// Netlify verifies the platform event's JWS before invoking formSubmitted.
// No HTTP endpoint, notification emails, production bookings or PII logging.
import {neon} from "@neondatabase/serverless";
import {validateEnquiry} from "./fotopolis-studio13-public.mjs";

const formName="fotopolis-studio9-anfrage";
const acceptedConsent=new Set(["ja","on","true","1"]);

// Existing notes column carries supplementary enquiry fields without a schema migration.
export function studio19Notes(data){
 const clean=(v,n)=>typeof v==="string"?v.trim().slice(0,n):"";
 const wishes=(Array.isArray(data.wunsch)?data.wunsch:[data.wunsch])
   .map(v=>clean(v,100)).filter(Boolean).join(", ").slice(0,320);
 const detail=clean(data.details||data.notiz,800);
 const lines=[["Anlass",clean(data.anlass,80)],["Tageszeit",clean(data.tageszeit,40)],
   ["Gäste",clean(data.gaeste,10)],["Kontaktweg",clean(data.kontaktweg,80)],
   ["Extras",wishes]].filter(([,v])=>v).map(([k,v])=>k+": "+v);
 return [detail,...lines].filter(Boolean).join("\n").slice(0,1500);
}
export function normalizeVerifiedForm(data){
 if(!data||typeof data!=="object"||Array.isArray(data))return null;
 const declared=data["form-name"]||data.form_name||"";
 if(declared&&declared!==formName)return null;
 // The key is generated before posting to Netlify Forms and shared with
 // the browser fallback. Never fabricate a replacement key.
 if(typeof data.fp_request_key!=="string"||typeof data.name!=="string"||
    typeof data.email!=="string")return null;
 if(typeof data.datenschutz_ok!=="string"||
    !acceptedConsent.has(data.datenschutz_ok.trim().toLowerCase()))return null;
 const payload={
   requestKey:data.fp_request_key,
   source:data.fp_request_source==="product"?"product":"website",
   fullName:data.name,
   email:data.email,
   phone:data.telefon||"",
   product:data.produkt||"Noch offen",
   eventDate:data.datum||null,
   eventLocation:data.ort||"",
   templateId:data.vorlage||null,
   notes:studio19Notes(data),
   consentConfirmed:true,
   website:data.website||""
 };
 return validateEnquiry(payload);
}

export async function formSubmitted(event){
 const submission=normalizeVerifiedForm(event?.data);
 // Silently ignore unrelated forms, honeypot spam, and invalid payloads.
 if(!submission||submission.honeypot)return;
 const connection=Netlify.env.get("FOTOPOLIS_STUDIO13_DEV_DB_URL");
 if(!connection)throw new Error("FOTOPOLIS verified-form intake: DEV database unavailable");
 const sql=neon(connection);
 // Idempotency: a browser-side mirror, a retried event, or a delayed delivery
 // must never create two inbox items. The unique request_key is shared.
 // Only the initial insert creates the audit entry.
 const saved=await sql`
   WITH inserted AS (
     INSERT INTO fotopolis_studio13.inquiries
       (request_key,source,full_name,email,phone,product,event_date,
        event_location,template_id,notes,consent_confirmed)
     VALUES (${submission.key}::uuid,${submission.source},${submission.name},
        ${submission.email},${submission.phone},${submission.product},
        ${submission.date}::date,${submission.location},${submission.template},
        ${submission.notes},true)
     ON CONFLICT(request_key) DO NOTHING RETURNING id
   ), history AS (
     INSERT INTO fotopolis_studio13.inquiry_history(inquiry_id,action)
     SELECT id,'eingegangen' FROM inserted
     RETURNING inquiry_id
   ) SELECT id FROM inserted`;
 // Do not log customer data; a count alone is enough for server audit.
 console.info("FOTOPOLIS verified form intake:",saved.length?"stored":"already-synced");
}

// Netlify's event API invokes this only for a platform-verified form
// submission; it has no publicly addressable unauthenticated fetch handler.
export default {formSubmitted};

// Presentation acceptance QA against the exact generated Deploy Preview files.
// No network access, user accounts or write operations.
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
const base="preview-build/";
const publicRoutes=["","fotobox/","fotospiegel/","fotowohnwagen/",
 "pakete/","galerie/","anlaesse/","ueber-uns/","faq/","kontakt/","impressum/","datenschutz/"];
const protectedRoutes=["admin/","admin/login/","admin/dashboard/"];
const forbidden=/STUDIO DEVELOPMENT|STUDIO REVIEW|WEBSITE DEVELOPMENT|INTERNES STUDIO-REVIEW|ENTWICKLUNGSVORSCHAU|DESIGN-PREVIEW|DEVELOPMENT ·|INTERNE ENTWICKLUNGSPREVIEW|Geschützter Entwicklungsbereich|keine Produktivseite|Preview · keine Live-Buchbarkeit/i;
let checks=0;
for(const route of [...publicRoutes,...protectedRoutes]){
 const target=base+route+"index.html";
 assert.ok(existsSync(target),"Missing presentation route: "+target);
 const html=readFileSync(target,"utf8");
 assert.ok(html.includes('name="robots" content="noindex'),"Unreviewed site unexpectedly indexable: "+route);
 assert.doesNotMatch(html,forbidden,"Prototype label on "+route);
 assert.ok(html.includes("FOTOPOLIS"),"Brand disappeared from "+route);
 if(publicRoutes.includes(route))assert.doesNotMatch(html,/LEG-(?:060|073|046)\.webp/i,"Unapproved person images in "+route);
 checks+=4;
}
const home=readFileSync(base+"index.html","utf8");
const gallery=readFileSync(base+"galerie/index.html","utf8");
const admin=readFileSync(base+"admin/index.html","utf8");
const login=readFileSync(base+"admin/login/index.html","utf8");
const dashboard=readFileSync(base+"admin/dashboard/index.html","utf8");
const contact=readFileSync(base+"kontakt/index.html","utf8");
const legal=readFileSync(base+"impressum/index.html","utf8");
const privacy=readFileSync(base+"datenschutz/index.html","utf8");
assert.match(home,/Drei Charaktere/);checks++;
assert.match(home,/class="v45-home"/);checks++;
assert.doesNotMatch(home,/data-advisor-occasion|id="studio-berater"|class="home-trust"/);checks++;
assert.match(gallery,/FOTOERLEBNIS/);checks++;
assert.equal((gallery.match(/class="curated-item"/g)||[]).length,3);checks++;
assert.equal((gallery.match(/data-v4-gallery-filter=/g)||[]).length,4,"Every product filter must exist");checks++;
assert.ok(!existsSync(base+"assets/images/LEG-060.webp"),"Unapproved photo should not be published");checks++;
assert.ok(!existsSync(base+"admin/admin.js"),"Retired browser-only admin prototype must not ship");checks++;
assert.match(admin,/href="\/admin\/login\/"/);checks++;
assert.match(admin,/href="\/admin\/dashboard\/"/);checks++;
assert.match(admin,/href="\/admin\/designstudio\/"/);checks++;
assert.doesNotMatch(admin,/http-equiv=["']refresh["']/i,"Admin portal must not silently redirect");checks++;
assert.match(login,/id="auth-form"/);checks++;
assert.doesNotMatch(login,/Neon-Authentifizierungsdienst|STUDIO DEVELOPMENT/,"Branded login must not expose backend-provider or prototype language");checks++;
assert.match(dashboard,/id="dashboard-app" hidden/);checks++;
assert.match(dashboard,/data-reservations-manager/);checks++;
assert.ok(dashboard.indexOf('id="account"')<dashboard.indexOf('id="setup-assistant"'),"Onboarding must not interrupt primary dashboard");checks++;
assert.doesNotMatch(dashboard,/STUDIO\s+4\.\d|ENTWICKLUNGSBEREICH/i,"Visible build number or prototype copy in dashboard");checks++;
assert.match(contact,/name="fotopolis-studio9-anfrage"/);checks++;
assert.match(contact,/Anfrage sicher absenden/);checks++;
assert.match(contact,/data-netlify="true"/);checks++;
assert.match(contact,/name="vorlage"/);checks++;
assert.match(contact,/DEINE ANFRAGE/);checks++;
assert.doesNotMatch(contact,/DEINE VORSCHAU/);checks++;
assert.match(legal,/Anna Maria Elisabeth Förster und Max Petter GbR/);checks++;
assert.match(legal,/Sperlingsweg 4/);checks++;
assert.doesNotMatch(legal,/Angaben in Vorbereitung|bisherige Website/i);checks++;
assert.match(privacy,/Verantwortliche Stelle/);checks++;
assert.match(privacy,/Kontaktaufnahme und Eventanfragen/);checks++;
assert.doesNotMatch(privacy,/Angaben in Vorbereitung|bisherige Website/i);checks++;
// Approved Studio 17 welcome-only hero; product imagery belongs to its own card.
const hero=home.split('<section class="v4-hero v45-hero fp17-welcome-hero"',2)[1]?.split("</section>",1)[0]||"";
assert.ok(hero,"Approved welcome hero missing");checks++;
assert.match(hero,/WILLKOMMEN BEI FOTOPOLIS/i,"Welcome copy missing");checks++;
assert.match(hero,/id="hero-title"/,"Accessible hero heading missing");checks++;
assert.match(hero,/fp17-welcome-atmosphere/,"Approved welcome atmosphere missing");checks++;
assert.doesNotMatch(hero,/<a\b|href=|fotospiegel|mirror|fotobox-event/i,"Product promotion must not appear in welcome hero");checks++;
const mirrorCard=home.match(/<a\b[^>]*class="v4-product-card"[^>]*id="fotospiegel"[^>]*>[\s\S]*?<\/a>/i)?.[0]||"";
assert.match(mirrorCard,/<img\b[^>]*fotospiegel-hero-lossless\.webp/i,"Approved mirror image missing from product card");checks++;
assert.ok(existsSync(base+"assets/images/fotospiegel-hero-lossless.webp"),"Approved mirror asset missing");checks++;
// Public pages use the APPROVED gold brand; protected admin retains its
// independently reviewed legacy logo until a separate admin UI release.
const goldLogo="/assets/fotopolis-goldmark.webp";
const adminLogo="/assets/fotopolis-logo-original.png";
assert.ok(home.includes(goldLogo), "Public premium site must use approved Goldmark");
assert.ok(dashboard.includes(adminLogo)&&login.includes(adminLogo),
          "Protected admin source must remain unchanged by public rebranding");
checks++;
console.log("PRESENTATION RELEASE GATE PASS – "+checks+" checks, clean routes and no unapproved person photos. Live launch remains blocked independently.");

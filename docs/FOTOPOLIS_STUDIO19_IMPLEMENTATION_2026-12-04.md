# FOTOPOLIS Studio 19.0 — Customer Experience & Content Refinement
Revision 1.0 · 04.12.2026 · DEV ONLY · PARTIAL / NO-GO

## Baseline and boundary
- Studio 18.6, PR #27, commit 3ec50127a4a3952ee158a32124da10c517c88bb8.
- Separate feature branch feature/studio-19-customer-experience; existing Netlify site fotopolis-preview, non-production password protection configured. No merge, production domain or main changes.
- Neon project Fotopolis in aws-eu-central-1, existing development branch br-super-leaf-b9jj8n9p. Verified schema read-only: inquiries have unique request_key, source/product/status checks and notes; CMS only permits the four existing keys. No schema or customer data changed, no paid resources created.
- Previous PR reports passed smoke Chromium tests for its own commit; not evidence for Studio 19. Previous verified Netlify Ready preview was Studio 18.2/18.3 PR #25; latest Studio 18.6 had unresolved authenticated E2E and deployment gates.

## Implementation and traceability
| Phase | Change / evidence | Status |
| --- | --- | --- |
| 00 Baseline / audit | GitHub, Netlify, Neon metadata and development schema inspected. Actual protected baseline browser rendering not independently reproduced. | PARTIAL |
| 01 Content architecture | Public label normalization for Fotobox, Foto-Spiegel, Foto-Wohnwagen; preserve stable slugs, API values, constraints. | IMPLEMENTED / QA PENDING |
| 02 Landingpage | Heading Unsere drei Pakete; public design teaser and links removed; unchanged welcome-only hero and 3 product cards; footer group renamed. | IMPLEMENTED / QA PENDING |
| 03 Authentic imagery | Existing approved product photos and CI 2.1 screen-logo retouch pipeline retained, including source checksum gates. No new retouch performed and no invented images. | PARTIAL / VISUAL REVIEW OPEN |
| 04 Product experience | Fotobox story revised; product scope shows print format/quantity, accessories, album/guestbook, games/extras as items to confirm. No new price, quota, technical promises. | IMPLEMENTED / BUSINESS APPROVAL OPEN |
| 05 Inquiry engine | Direct WhatsApp and E-mail links; no automated external sending, and explicit distinction from saved web enquiries. Four form routes disable design selection and legacy preselection, keep empty technical field for compatibility, shared UUID and source. Server-verified form event and fallback mirror retain event/extra/contact metadata in existing notes. | IMPLEMENTED / REAL E2E OPEN |
| 06 Management | Admin product display mapping, search over loaded CRM records, richer metadata, source reference. Existing CMS/permissions retained. Independent editable structured product configuration not implemented. | PARTIAL |
| 07 UI/UX | New responsive contact and product-scope components using CI 2.1 palette, focus state and touch target; new service-worker cache key. | IMPLEMENTED / VISUAL QA OPEN |
| 08 Quality | Final artifact assertions integrated into Netlify command, JS syntax checks; separate Chromium workflow captures 5 widths on 6 routes before/after, synthetic intercepted form submission, pure server mapping, prior regression suite. | TESTS IMPLEMENTED / RESULTS PENDING |
| 09 Release candidate | Draft review branch and documentation; no release approval, deploy readiness requires actual Netlify/CI results. | NO-GO |

## Before/after (code-level, not a visual acceptance)
- Before: Drei Charaktere. Ein Gefühl. / after: Unsere drei Pakete.
- Before: Foto Mirror, Fotospiegel, Fotowohnwagen / after: consistent human-visible names, stable machine identifiers.
- Before: public design collection teaser, links, input picker and URL preselection / after: remove public entry points, redirect design collection to contact, preserve authenticated editor and private originals.
- Before: generic product experience and individually discussed service scope / after: specific transparent questions on all product pages; unresolved quantities stay unresolved.
- Before: web form plus mail fallback / after: separate direct channels and web form; no claim WhatsApp messages automatically reach CRM.
- Before: event-specific metadata not uniformly included in Neon notes and source race / after: same shared UUID, source, additional event/extra/contact data in existing notes (no new columns).
- Before: product/status/date filter / after: additional text search over already loaded records (not server-wide search).

## QA evidence and release gates
The workflow is designed to upload actual screenshots and findings in its artifact. Do not equate scripted checks with successful execution or visual review. Before/after screenshots use the same build with and without the customer layer. No real form submission, messages or customer data are used by the local browser test. The browser POST is stubbed; authenticated login/RBAC and genuine Netlify-to-Neon event delivery still require a protected preview and test credentials. Legacy gates run on intermediate output, Studio 19 gates on final output. No full WCAG/physical print/performance sign-off.

Open business dependencies: exact per-product print counts, accessories, albums, games, inclusions, pricing and any new product photos or retouch instructions; verify WhatsApp account on the mobile number in the existing imprint (candidate only, no test sent). Privacy/legal review of external messaging and real DEV inquiry retention required before release. Product CMS extension needs a separately tested data model; current CMS constraint prevents simply adding keys.

Rollback: keep Studio 18.6 branch unchanged. Revert Studio 19 commits on its feature branch or discard draft; no production rollback needed. Existing auth and data remain unmodified. Any future DEV auth origin addition must be exact and isolated, not wildcard.

Release readiness: NO-GO until final build, CI, screenshot review, authenticated staging E2E, reconciliation test, business content and explicit release approval.

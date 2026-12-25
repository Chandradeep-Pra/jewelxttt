# Ranasaria Jewellers backend requirements

The first milestone is to let a staff member edit a design in **Admin**, save it privately, publish it, and see that same design in the **storefront and showroom** from a different device. The current site supports browsing and enquiries. Cart, checkout, payments, orders, shipping and live inventory are outside the current UI.

This checklist describes the backend work implied by the existing screens. The priorities, API paths and publishing workflow are proposals. The paths below use a proposed `/api/v1` prefix.

## Admin UI status

The separate app in `apps/admin` includes the staff-facing screens for this checklist. Run it with `npm --prefix apps/admin run dev`. The admin build goes to `apps/admin/dist` and the public storefront build goes to `dist/client`.

1. Open **Web Preview** to edit the homepage, or use **Products**, **Categories**, **Media library** and **3D showroom** to prepare the catalogue.
2. Choose **Save draft**, then **Publish** to review validation messages. **Publish locally** creates a version in this browser. **View published shop** opens that snapshot. Restoring a version creates a draft for review.
3. Use sample details in the published preview. **Save test enquiry** creates a local enquiry and customer record. Test spins use the displayed preview code and produce a receipt in **Spin & rewards → Claims**.
4. The profile menu switches demo roles through **Sign out**. A manager can publish locally. An editor can save drafts.

The checkboxes below track production work. The admin uses IndexedDB for versions and drafts, and browser storage for sample records. It imports the earlier browser draft on first use. No live staff authentication, cross-device database, deployment, SMS delivery or remote try-on rendering is connected. The published preview uses its own catalogue view and shares homepage, showroom, pricing and reward components with the public site.

## Starting point before the admin UI update

| Area | What works today | What is missing |
| --- | --- | --- |
| Storefront | React reads five designs, six category tiles, four banners and three featured collections from bundled files. Search, filters and sorting run locally. | A shared published catalogue and homepage |
| Admin | A separate app under `apps/admin` has Web Preview, Products and Categories. Save draft writes `rajwada.admin.catalogue.v1` to local storage and checks a revision. | Staff sign-in, shared drafts and a way to publish |
| Showroom | Four stations and eight wall racks use local Three.js assets. Each station has one sample product and three placeholder shapes. | Stable links between displays and published products |
| Rates and film | The browser requests gold and silver references from Gold-API.com and a film rendition from Wikimedia Commons. | Shared rate caching and configurable media if managed by the shop |
| Customer actions | Profile and wishlist live in React state. Enquiry copies text. Try-on previews a local photo. Reward verification is simulated. | Durable accounts, real contact channels, verification and claim records as those features go live |
| Hosting | `worker/index.js` serves assets and handles app navigation fallback. | An application API, database and private services |

## P0 — Publish the shop catalogue

### 1. Staff access and shared drafts

- [ ] Add staff sign-in, session restore and sign-out. Check permissions on the server for reading drafts, editing, uploading and publishing. Keep customer sessions separate.
- [ ] Load the latest draft across all three admin modules. Keep unsaved edits in the browser until **Save draft**. Save categories, filter definitions, products and homepage changes together with the expected revision.
- [ ] Return the new revision and save time. Reject an outdated save with a conflict, preserve the editor's work and offer to reload. Return validation errors with the section, record ID and field so the UI can open the right editor.
- [ ] Add **Publish** as a separate staff action. Validate all references and assets, then switch the public site to one complete revision. Keep the previous revision available for rollback and record who saved, published or rolled back each change.
- [ ] Seed from `src/data/catalogue.js`, `src/data/homepage.js` and the admin defaults. If existing browser drafts matter, provide a reviewed import for versions 1 and 2. Never publish a local draft automatically.

| Proposed API | UI use |
| --- | --- |
| `POST /admin/session`, `GET /admin/session`, `DELETE /admin/session` | Sign in, restore access and sign out |
| `GET /admin/draft`, `PUT /admin/draft` | Load and save the shared workspace with revision checking |
| `POST /admin/publications`, `GET /admin/publications` | Publish a specific revision or restore an earlier one and view history |

### 2. Categories, filters and products

| Admin screen | Backend checklist |
| --- | --- |
| Categories | Create and rename root and nested categories. Store stable ID, parent ID, name and order. Support tree, path and search views. Reject cycles, missing parents and duplicate trimmed names among siblings, ignoring case. |
| Category filters | Store reusable groups and values with IDs. Support creating or reusing groups, adding values and selecting multiple values per category. Keep category choices separate from values assigned to individual products. |
| Products | Support active and archived lists with counts, name/reference search, create, edit, duplicate, archive, restore and preview. Allocate a unique numeric ID and permanent `RJ-001` style reference on the server. A duplicate gets its own ID. |
| Product editor | Store name, category ID, description, cover asset, metal, purity, weight in grams, approximate/verified status, dimensions, sizes or variants, gems and stones, archive status and featured order. Product names are required. A draft may have no category or weight. A supplied weight must be positive. |
| Product preview and publication | Validate the public category and image. Keep unknown weights and unsupported metals unpriced. Preserve optional specifications even where the storefront still shows enquiry copy. Flag references to archived designs before publishing. |

**Integration decisions to resolve**

- [ ] Map admin metal and purity fields to the display label used by search, cards and pricing. Keep the numeric purity separately. Never interpret an unsupported metal such as platinum as silver or gold.
- [ ] Add product-level occasion and filter assignments. The storefront currently uses Wedding, Celebrations and Everyday with hardcoded product IDs. Admin offers Bridal, Everyday and Festive. Agree on a mapping before migrating. A category's allowed filters alone cannot identify matching products.
- [ ] Preserve the existing curated views. All Jewellery includes all public designs, Gold filters by metal, Bridal currently combines Necklaces and Bangles, and Silver is a category. Decide whether parent results include subcategories. Test nested designs such as Earrings → Jhumkas.

### 3. Web Preview and homepage content

- [ ] Serve the published homepage through `GET /home`. Keep the same-origin admin preview on the current draft, including unsaved edits. Desktop and phone preview share the same data.
- [ ] Store these seven editable sections in the order shown in Web Preview.

| Section | Fields and behaviour |
| --- | --- |
| Banners | Ordered ID, name, headline lines, supporting copy, image, alt text, button label and destination. Validate active product ID, category ID or supported catalogue view. |
| Categories | Heading, ordered category IDs, tile images and visibility |
| Featured collections | Heading, ordered tiles, titles, covers and destinations |
| Rates and try-on | Both utility button labels |
| Enquiry | Button label, with the shop contact configured separately |
| Brand story | Headline lines, story lines, button label and destination |
| Footer | Shop name, subtitle, tagline, enquiry label and note |

- [ ] Convert name-based story and collection links to stable IDs. Make storefront buttons resolve the same destination as preview, including direct product links. Renaming a category must preserve its links.
- [ ] Add a media library through `GET /admin/media` and `POST /admin/media`. The banner editor accepts JPEG, PNG and WebP up to 12 MB and currently shrinks images to a 1,600 px longest edge. Validate the actual file, generate display sizes and return an asset ID, URL, dimensions and alt text. Store files outside the draft JSON. Product covers, tiles and collections currently select preset assets.
- [ ] Keep the film below the banners. The current editor has no film controls. If the shop needs to change it, add stream URL, poster, fallback source and attribution fields. Keep playback, viewport autoplay and tap-to-pause in the browser.

### 4. Storefront and showroom reads

| Proposed API | UI requirements |
| --- | --- |
| `GET /navigation` | Desktop menu and mobile drill-down need category paths, imagery, editorial copy, design links and available price, metal and occasion choices within each category. Show empty price bands as disabled. |
| `GET /products` | Accept category or collection, search, filters, sort and page. Return cards, total matches, counts per filter value and a stable next page. Support featured order, name A–Z and weight low to high. |
| `GET /products/{reference}` | Resolve links such as `#design/RJ-002` after refresh. Return identity, category, description, specifications, cover and zoom image, pricing inputs and available 3D assets. Give missing or archived designs an unavailable state. |
| `GET /showroom` | Return station IDs, ordered product references, display name, image, sample estimate and a model key or asset URL. Map rack and counter selections to a station or design. Reuse catalogue data for the floating pill and product card. |

- [ ] Match every search word as a case-insensitive word prefix across name, category and metal. Suggestions and submitted results must agree. Blank search shows available designs. Punctuation alone returns no matches.
- [ ] Apply category, search and wishlist scope first. Match any selected value within a filter group and require every selected group. Compute each option count with the other groups still applied. Show the draft result count before applying changes.
- [ ] Use sample estimates for budget filters. Presets split at ₹25,000, ₹50,000 and ₹1,00,000, with each boundary in the higher band. Custom bounds are inclusive, nonnegative and allow two decimals. Reject reversed ranges.
- [ ] Preserve the demo mappings below until individual rack pieces have models. Keep placeholders out of product results and enquiries. A missing model should leave a usable photo or catalogue link.

| Station | Current 3D sample |
| --- | --- |
| Rings | RJ-003 · Gulabi Ring |
| Bangles | RJ-004 · Ranasaria Bangles |
| Necklaces | RJ-002 · Royal Polki Necklace |
| Earrings | RJ-001 · Heritage Jhumkas |

The current showroom uses procedural models. The separate necklace study at `/3d-model-design` and `/3d-model-desgin` uses a downloadable GLB. Serve static assets with versioned URLs. Camera travel, hovering, seating, rotation, carousel movement and zoom need no API calls.

## P1 — Support real customer interactions

### 5. Metal rates, calculator and price breakup

- [ ] Provide `GET /rates` with independent gold and silver results, source, currency, full-precision reference per gram, provider timestamp and freshness. Cache the upstream XAU/INR and XAG/INR requests for 60 seconds. Preserve the 8-second request timeout and independent failure handling.
- [ ] Validate symbol, INR, positive finite price and timestamp. Reject timestamps over a minute ahead. Divide the troy-ounce price by 31.1035. Show source and India time. After a failed refresh or more than five minutes of age, label a retained rate **Last known**. Without a previous value, show **Unavailable**.
- [ ] Preserve the two pricing rules below. For a stored quote or enquiry estimate, recompute from trusted inputs and save the rate timestamp and calculation version. A preview calculator can keep running locally.

| UI surface | Pricing rule |
| --- | --- |
| Cards, showroom, menu and filters | Label sample estimates. Current sample rates are ₹9,000/g gold and ₹110/g silver. Use the same rounded estimate for display and filtering. |
| Rate strip and details | Display gold at 22/24 of the reference and silver at the original reference. Keep the original values for calculations. |
| Product heading, sticky enquiry, breakup and calculator | Use one fresh estimate. Apply gold 24K, 22K or 18K divided by 24, or silver 999 or 925 divided by 1,000, exactly once. Accept 0.1–1,000 g with up to three decimals. |

Current illustrative charges are 12% making on metal and 3% tax on the subtotal. Keep live components in paise and show the rounding adjustment to whole rupees. Exclude stones and extra wastage. Suppress stale or missing totals and pause the calculator quote action. Keep product enquiries available without a price.

### 6. Enquiries, profile and wishlist

- [ ] **Enquire on WhatsApp** needs a configured shop number and editable message. Include the selected design reference, name and metal when available. Carry calculator inputs into a calculator enquiry. Allow a general enquiry without silently choosing the first design. Keep Copy enquiry as a fallback.
- [ ] A direct WhatsApp link needs only shop configuration. If the shop wants leads saved, add an explicit submission, contact fields and `POST /enquiries` with source, optional product reference, message and optional estimate. Return an enquiry ID and prevent duplicate submissions. Opening WhatsApp alone cannot confirm message delivery.
- [ ] **Sign in** currently accepts only a name. Choose an identity method before enabling durable accounts. A phone OTP flow could reuse verification infrastructure with a separate sign-in purpose. Add session restore, profile display name and logout.
- [ ] **Wishlist** needs `GET /me/wishlist` and idempotent `PUT` and `DELETE /me/wishlist/{reference}`. Preserve guest favourites on sign-in by merging unique references. Keep header count, hearts, filtered results and empty state consistent. Revert optimistic changes after a failed save.

### 7. Spin wheel and reward claims

Replace the preview adapter in `src/services/rewardService.js`. Preserve the sequence in `src/useRewardCampaign.js` so visitors spin before entering contact details.

| Action | Server responsibility |
| --- | --- |
| `GET /rewards/campaign` | Return campaign ID, enabled state, invitation delay and displayable rewards with ID, label lines, title and tone. Only enabled, positive-weight rewards qualify. Hide the wheel if none qualify. Adapt the UI's current weight check if real odds stay private. |
| `POST /rewards/spins` | Check eligibility, select the weighted result on the server and persist the award. Bind the idempotency key to the campaign and visitor. Return the same award ID and reward ID on retry. |
| `POST /rewards/otp` | Bind the challenge to the award and normalized Indian mobile number. Send a six-digit SMS. Return challenge ID, resend time and expiry. Support changing the number and invalidating previous challenges. |
| `POST /rewards/otp/verify` | Limit attempts, reject wrong or expired codes and issue a short-lived, single-use verification token tied to the phone and award. |
| `POST /rewards/claims` | Validate the name, phone, verification token and stored award. Claim once in a transaction. Return the same receipt on an authorized retry. Show real confirmation only after a successful response. |

- [ ] Preserve the current 30-second resend delay and five-minute code lifetime unless the shop changes them. Validate names up to 80 characters and Indian mobile numbers with ten digits starting at 6–9 after normalization.
- [ ] Remove the demo code and preview-only confirmation from the live flow. Restore anonymous award state after reopening without saving names, phone numbers, OTPs or verification tokens in browser storage.
- [ ] Confirm campaign dates, repeat-spin limits, per-phone eligibility, expiry and how shop staff honour a claim. The current admin has no campaign editor or claim lookup.

## P2 — Optional extensions requiring new UI

- [ ] **Virtual try-on** currently keeps the selected photo in the browser with a 10 MB limit. Keep it local until rendering is approved. For remote rendering, add explicit consent, product selection, a private upload, job status, result expiry, retry and deletion. Keep customer photos separate from public catalogue media.
- [ ] Add admin screens for campaign management, claim lookup or redemption, enquiry follow-up, showroom assignments and film selection only where staff need direct control. The initial release can use configuration for fixed mappings.

## Shared setup and acceptance checks

- [ ] Route API traffic separately from the static app fallback. Use distinct development, staging and production settings. Keep SMS and provider credentials on the server. Return structured errors with a code, message, invalid fields and retry timing where relevant.
- [ ] Use durable storage for catalogue revisions, media metadata, staff access and audit history. Add customers, wishlist entries, campaigns, awards, expiring challenges, claims and optional enquiries as enabled. Enforce unique references and a single claim per award. Back up records and test restoration.
- [ ] Restrict draft and customer data to authorized users. Limit OTP, spin and submission traffic. Redact contact details and tokens from logs. Define retention for leads, verification records and photos. Monitor rate freshness, publication failures and SMS delivery failures.
- [ ] Verify a draft stays private, a competing save is rejected, and publishing updates homepage links, search, product details and showroom cards together on another device. Test archive, restore and rollback.
- [ ] Verify a single metal outage, exact budget boundaries, a missing image or model, an empty catalogue, a repeated spin, an expired code and a claim retry after a lost response.
- [ ] Run `node --test tests/*.test.mjs` for existing behaviour. The search fixture in `tests/catalogue-search.test.mjs` still expects “Rajwada Bangles” for RJ-004. Align it with “Ranasaria Bangles” before using the suite as a release gate. Add API integration tests for the new persistence and permission checks.

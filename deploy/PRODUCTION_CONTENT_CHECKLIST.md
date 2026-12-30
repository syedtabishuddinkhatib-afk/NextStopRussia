# Production Content Audit & Replacement Checklist

> **Zero Fabricated Data Policy:** No real company addresses, phone numbers, university partnerships, product registrations, therapeutic claims, guide credentials, or customer testimonials were invented.
> **Non-Destructive Policy:** Demonstration records remain intact until **you** replace, unpublish, or delete them inside `/admin`.

---

## Legend
- **REAL / STRUCTURAL** — Valid configuration/category structure supplied by the project requirements.
- **DEMO / PLACEHOLDER** — Must be replaced, unpublished, or deleted before public launch.
- **MISSING / UNVERIFIED** — Real verified business data has not been supplied yet.
- **LEGAL REVIEW** — Requires qualified legal counsel sign-off before public launch.

---

## Global Company Identity, Contact & About Us
| Item | Location | Status | Action Before Launch |
| :--- | :--- | :--- | :--- |
| Public Brand Name / Short Name / Logos / Favicon / Colors | `/admin/branding` | **DEMO / PLACEHOLDER** | Confirm exact brand name, upload primary/light/dark/mobile logos, favicon, and OG image. |
| Legal Company Name (`[Replace with Registered Legal Entity Name]`) | `/admin/branding` | **MISSING / UNVERIFIED** | Enter exact registered legal entity name (India/Russia as applicable). |
| Primary Email (`[placeholder: configure-email@yourdomain.com]`) | `/admin/settings` | **DEMO / PLACEHOLDER** | Replace with monitored real business email. |
| Phone & WhatsApp (`[placeholder: configure office phone]`) | `/admin/settings` | **DEMO / PLACEHOLDER** | Replace with verified phone/WhatsApp number. |
| India & Russia Office Addresses | `/admin/settings` | **DEMO / PLACEHOLDER** | Replace with real physical addresses or remove unused office field. |
| Business Hours & Map URL | `/admin/settings` | **DEMO / PLACEHOLDER** | Replace with confirmed operating hours and map link. |
| Social Media Links (LinkedIn, Instagram, YouTube, Telegram, Facebook, X) | `/admin/settings` | **MISSING / UNVERIFIED** | Populate verified official accounts only; leave unused blank. |
| About Us Overview & Milestones | `/admin/pages` (`about`) | **DEMO / PLACEHOLDER** | Replace placeholder history, mission, vision, and milestones with verified facts. |
| Leadership / Team Profile (`[Placeholder] Add Leadership Profile`) | `/admin/team` | **DEMO / PLACEHOLDER** | Replace with verified team members & photos, or hide/delete. |
| Partners & Brands (`demo-partner-placeholder`) | `/admin/partners` | **DEMO / PLACEHOLDER** | Replace with verified partners, manufacturers, or institutions (never fabricate partnerships). |
| Testimonials (`0` records) | `/admin/testimonials` | **MISSING / UNVERIFIED** | Add **only** genuine, consented customer testimonials (keep empty if none yet). |
| News Announcement (`welcome-to-the-dynamic-platform`) | `/admin/news` | **DEMO / PLACEHOLDER** | Replace with real launch announcement or unpublish/delete. |
| Footer Disclaimer & Copyright | `/admin/settings` | **LEGAL REVIEW** | Remove "demonstration content" wording once real content is live. |

---

## Vertical 1: Study in Russia (Education Consultancy)
| Record / Slug | Current Status | Action Required |
| :--- | :--- | :--- |
| `businessVertical`: `study-in-russia` | **REAL / STRUCTURAL** | Verify wording & cover photo in `/admin/verticals`. |
| `university`: `demo-moscow-university-profile` | **DEMO / PLACEHOLDER** | Replace with verified Russian universities, logos, and admission requirements (or delete). |
| `university`: `demo-spb-university-profile` | **DEMO / PLACEHOLDER** | Replace with verified university profile or delete. |
| `course`: `demo-engineering-programme` | **DEMO / PLACEHOLDER** | Replace with verified degree details, duration, and intake (no fabricated fees/guarantees). |
| `course`: `demo-medicine-programme` | **DEMO / PLACEHOLDER** | Replace with verified programme details or delete. |
| FAQs (`education`, 2 items) | **REAL / STRUCTURAL** | Review answers against actual admission/visa support process. |

## Vertical 2: Travel & Tourism + Local Guide & Travel Assistance
| Record / Slug | Current Status | Action Required |
| :--- | :--- | :--- |
| `businessVertical`: `travel-in-russia` | **REAL / STRUCTURAL** | Verify wording & cover image in `/admin/verticals`. |
| `destination`: `moscow`, `saint-petersburg` | **REAL / STRUCTURAL** | Add verified destination guides and licensed photography. |
| `travelPackage`: `demo-moscow-highlights-package` | **DEMO / PLACEHOLDER** | Replace with real itineraries, inclusions/exclusions, photos, pricing or "Request a Quote". |
| `travelPackage`: `demo-saint-petersburg-cultural` | **DEMO / PLACEHOLDER** | Replace or unpublish/delete. |
| `travelPackage`: `demo-moscow-spb-combined` | **DEMO / PLACEHOLDER** | Replace or unpublish/delete. |
| `guideService` (5 items), `guideLanguage` (`en`, `hi`, `ru`), `guideDuration` (7 items) | **REAL / STRUCTURAL** | Confirm offered services, pricing visibility (`showPricePublicly`), and durations. |
| `guideProfile`: `[Demo] Moscow Guide Pool`, `[Demo] Saint Petersburg Guide Pool` | **DEMO / PLACEHOLDER** | **Critical:** Only keep guide languages active that verified guides can actually deliver! |
| FAQs (`travel` 1 item, `guide` 4 items) | **REAL / STRUCTURAL** | Review policy wording & WhatsApp/contact instructions. |

## Vertical 3: Workforce Solutions (India → Russia)
| Record / Slug | Current Status | Action Required |
| :--- | :--- | :--- |
| `businessVertical`: `workforce-solutions` | **REAL / STRUCTURAL** | Verify wording & cover image. |
| `workerCategory` (10 construction categories) | **REAL / STRUCTURAL** | Review skill/experience descriptions, photos, and indicative availability; add/remove trades as needed. |
| FAQ (`workforce`, 2 items) | **REAL / STRUCTURAL** | Confirm non-guarantee disclaimer aligns with recruitment compliance. |

## Vertical 4: Pharmaceutical Business (Consultancy & Products)
| Record / Slug | Current Status | Action Required |
| :--- | :--- | :--- |
| `businessVertical`: `pharmaceutical-business` | **REAL / STRUCTURAL** | Verify clear separation between consultancy services and own product portfolio. |
| `product` (`pharma`): `demo-pharmaceutical-product` | **DEMO / PLACEHOLDER** | Replace with **verified, approved** product records (composition, manufacturer, packaging, regulatory docs) or delete. No therapeutic claims or online ordering. |
| FAQ (`pharma`, 1 item) | **LEGAL REVIEW** | Confirm B2B-only / non-prescription wording. |

## Vertical 5: Herbals(Ayurvedic)
| Record / Slug | Current Status | Action Required |
| :--- | :--- | :--- |
| `businessVertical`: `ayurvedic-products` (`Herbals(Ayurvedic)`) | **REAL / STRUCTURAL** | Verify brand display consistency across EN/RU/HI translations. |
| `product` (`ayurvedic`): `demo-ayurvedic-product` | **DEMO / PLACEHOLDER** | Replace with verified sourcing, manufacturer, packaging, and documentation. Do **not** publish unverified health claims. |
| FAQ (`ayurvedic`, 1 item) | **LEGAL REVIEW** | Confirm disclaimer wording for Russia/India import rules. |

## Vertical 6: Veterinary Medicines
| Record / Slug | Current Status | Action Required |
| :--- | :--- | :--- |
| `businessVertical`: `veterinary-medicines` | **REAL / STRUCTURAL** | Verify clear separation from human pharmaceutical portfolio. |
| `product` (`veterinary`): `demo-veterinary-product` | **DEMO / PLACEHOLDER** | Replace with verified veterinary specs, manufacturer, packaging, and technical docs. Do **not** add unverified dosage/claims. |
| FAQ (`veterinary`, 1 item) | **LEGAL REVIEW** | Confirm non-interchangeability notice. |

## Legal Pages & Translations
| Item | Status | Action Required |
| :--- | :--- | :--- |
| `privacy-policy`, `terms-and-conditions`, `cookies-policy` | **LEGAL REVIEW** | Draft placeholders only — replace with counsel-approved policies before launch. |
| RU & HI Translations | **MISSING / UNVERIFIED** | Human-review all Russian and Hindi translations (especially legal, medical, pharma, veterinary, and workforce pages). |

---

## Safe Replacement / Removal Procedure
1. **Take a verified encrypted backup first** (`./deploy/backup.sh ./backups`).
2. Inside `/admin`, edit each `[Demo]` / `[Placeholder]` record with verified data — **or** change its status to `draft` / `inactive` first (reversible!).
3. Review the public website in English, Russian, and Hindi to confirm no `[Demo]`, `[Placeholder]`, or `[placeholder:...]` strings remain.
4. Only delete demo entries after confirming no pages or menus link to their slug.
5. Note: Running `prisma/seed.cjs` uses idempotent `upsert`/guards; **do not re-run `seed.cjs` after deleting demo content** unless you intend to recreate missing seed records.

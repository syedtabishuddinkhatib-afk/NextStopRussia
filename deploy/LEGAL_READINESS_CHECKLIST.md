# Privacy, Legal & Compliance Readiness Checklist (India & Russia)

> **Draft Notice:** All legal pages currently seeded in the database (`privacy-policy`, `terms-and-conditions`, `cookies-policy`) are **editable drafts awaiting qualified legal review**. Do **not** launch commercially relying on draft placeholders, and do **not** claim regulatory approvals or certifications that have not been verified.

---

## 1. Current Platform Controls (Technical Foundation)
| Control | Status in Codebase |
| :--- | :--- |
| Explicit privacy consent checkbox (`privacyConsent`) required on all enquiry forms | **Implemented** |
| Sensitive document warning (do **not** collect passports/medical records via contact forms) | **Implemented** (text notice + 5 MB itinerary attachment scope) |
| Customer itinerary attachments stored outside `/public` & gated behind `MANAGE_ENQUIRIES` auth | **Implemented** |
| Editable Privacy Policy, Terms & Conditions, Cookies Policy via `/admin/pages` | **Implemented** (draft content pending counsel) |
| Configurable `retentionDays` setting in `/admin/settings` (`privacy.retentionDays`, default `730`) | **Stored in Settings** *(automated deletion cron **not** implemented — periodic manual purge required)* |
| PII-redacted application mail logs (`EMAIL_MODE=log`) | **Implemented** |
| Encrypted backups (`AES-256-GCM`) with restricted directory permissions | **Implemented** |

---

## 2. Required Company-Specific Legal Details (To Supply Before Launch)
- [ ] Full registered legal entity name(s) (India and/or Russia entities) and registration numbers (e.g., CIN / LLPIN / OGRN / INN — **only verified numbers**).
- [ ] Registered office address(es) and official legal/privacy contact email (e.g., Grievance Officer / DPO email).
- [ ] Governing law, jurisdiction, and dispute-resolution clause for Terms & Conditions.
- [ ] Confirmed list of countries served and applicable cross-border business entities receiving enquiry data.
- [ ] Clear confirmation of whether enquiries from Russian citizens trigger **cross-border transfer / local storage obligations** (see Section 3).
- [ ] Accurate Cookies Policy listing strictly necessary session cookie (`cms_session`), language cookie, and any future analytics/marketing cookies (plus cookie consent banner if non-essential trackers are added later).

---

## 3. International Regulatory Areas Requiring Qualified Legal Counsel

> This list highlights questions to ask qualified lawyers in **India** and **Russia** — it is **not** legal advice.

### India
- **Digital Personal Data Protection Act, 2023 (DPDP Act) & Rules:** Confirm privacy notice wording, lawful consent mechanism, Grievance Officer details, data-subject access/erasure request workflow, and data-retention timelines.
- **Sector-specific advertising & trade rules:** Verify public statements for pharmaceutical supply, Herbals(Ayurvedic), and veterinary medicines (avoid unapproved claims, prescription-drug advertising, or online-sale representations).
- **Manpower recruitment rules:** Confirm compliance with applicable emigration/recruitment licensing requirements if recruiting Indian workers for overseas employment (e.g., MEA / eMigrate applicability — verify with counsel).

### Russia
- **Federal Law No. 152-FZ (Personal Data):** **Critical question for counsel:** If the website collects personal data of citizens of the Russian Federation (e.g., Russian employers submitting manpower forms, Russian users contacting the site), review primary-database localization requirements in Russia and Roskomnadzor notification obligations before accepting Russian-citizen submissions on non-Russia hosting (e.g., AWS Mumbai `ap-south-1`).
- **Pharmaceutical / Herbal / Veterinary regulation:** Confirm all product catalogue entries comply with Russian marketing, registration, and advertising restrictions (B2B informational portfolio only; no unapproved claims).
- **Travel / Guide services:** Verify licensing, accreditation, or tax obligations for local guide services and tour packages operated in Russia.

### General
- [ ] Review all **three languages (EN, RU, HI)** of legal pages with qualified translators/counsel (do not auto-translate and publish legally binding text without human approval).
- [ ] Establish a documented manual process to handle **data access, correction, and deletion requests** inside `/admin/enquiries` and delete expired enquiry attachments past `retentionDays`.
- [ ] Confirm **Data Processing Agreements (DPAs)** with your chosen SMTP/email provider and hosting provider before enabling live customer traffic.

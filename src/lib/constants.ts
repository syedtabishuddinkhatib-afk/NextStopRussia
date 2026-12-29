export const SUPPORTED_LANGUAGES = [
  { code: "en", label: "English", nativeLabel: "English" },
  { code: "ru", label: "Russian", nativeLabel: "Русский" },
  { code: "hi", label: "Hindi", nativeLabel: "हिन्दी" },
] as const;

export type LanguageCode = (typeof SUPPORTED_LANGUAGES)[number]["code"];

export const ENQUIRY_STATUSES = [
  { value: "new", label: "New", badgeClass: "bg-blue-50 text-blue-700 border-blue-200" },
  { value: "in_progress", label: "In Progress", badgeClass: "bg-amber-50 text-amber-700 border-amber-200" },
  { value: "contacted", label: "Contacted", badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  { value: "follow_up", label: "Follow-up Required", badgeClass: "bg-orange-50 text-orange-700 border-orange-200" },
  { value: "converted", label: "Converted", badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { value: "closed", label: "Closed", badgeClass: "bg-slate-100 text-slate-700 border-slate-200" },
  { value: "spam", label: "Spam", badgeClass: "bg-red-50 text-red-700 border-red-200" },
] as const;

export function getEnquiryStatusMeta(status: string) {
  return (
    ENQUIRY_STATUSES.find((s) => s.value === status) ?? {
      value: status,
      label: status,
      badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
    }
  );
}

export interface EnquiryFieldDef {
  name: string;
  label: string;
  type: "text" | "number" | "date" | "select" | "textarea";
  required?: boolean;
  placeholder?: string;
  options?: string[];
}

export interface EnquiryCategoryDef {
  value: string;
  label: string;
  description: string;
  extraFields: EnquiryFieldDef[];
}

export const ENQUIRY_CATEGORIES: EnquiryCategoryDef[] = [
  {
    value: "education",
    label: "Education / Study in Russia",
    description: "University admissions, course information, visa & pre-departure guidance.",
    extraFields: [
      { name: "preferredCourse", label: "Preferred Course / Programme", type: "text", placeholder: "e.g., Medicine, Engineering, Economics" },
      { name: "preferredUniversity", label: "Preferred University (if known)", type: "text", placeholder: "Optional" },
      { name: "intendedIntake", label: "Intended Intake", type: "text", placeholder: "e.g., September 2027" },
    ],
  },
  {
    value: "tourism",
    label: "Russia Tourism / Custom Trip",
    description: "Moscow, Saint Petersburg, combined tours, and customised itineraries.",
    extraFields: [
      { name: "preferredTravelDates", label: "Preferred Travel Dates", type: "text", placeholder: "e.g., June 2027 (flexible)" },
      { name: "travellers", label: "Number of Travellers", type: "number", placeholder: "e.g., 4" },
      { name: "preferredDestinations", label: "Preferred Destinations", type: "text", placeholder: "Moscow, Saint Petersburg, or other" },
      { name: "duration", label: "Trip Duration", type: "text", placeholder: "e.g., 7 days / 6 nights" },
      { name: "budgetRange", label: "Budget Range (Optional)", type: "text", placeholder: "Optional" },
    ],
  },
  {
    value: "guide_assistance",
    label: "Local Guide & Travel Assistance",
    description: "Private or group local guide services for package guests and travellers already in Russia.",
    extraFields: [
      { name: "bookingType", label: "Service Context", type: "select", options: ["Already booked a travel package", "Already in Russia (independent)", "Planning a future Russia trip"] },
      { name: "city", label: "City", type: "text", placeholder: "e.g., Moscow, Saint Petersburg" },
      { name: "preferredDate", label: "Preferred Date", type: "text", placeholder: "e.g., Tomorrow / 15 June 2027" },
      { name: "preferredDuration", label: "Duration", type: "text", placeholder: "e.g., 4-hour / Full-day" },
      { name: "preferredLanguages", label: "Preferred Guide Language(s)", type: "text", placeholder: "e.g., English, Hindi" },
      { name: "serviceType", label: "Guide Service Type", type: "text", placeholder: "e.g., City Sightseeing Guide" },
      { name: "travellers", label: "Number of Travellers", type: "number", placeholder: "e.g., 2" },
    ],
  },
  {
    value: "workforce_employer",
    label: "Workforce / Manpower (Employer)",
    description: "For Russian businesses seeking contractual workers from India.",
    extraFields: [
      { name: "workerCategory", label: "Type of Workers Required", type: "text", placeholder: "e.g., Tile installers, Plasterers" },
      { name: "workerCount", label: "Number of Workers Required", type: "number", placeholder: "e.g., 25" },
      { name: "experienceRequired", label: "Required Skills & Experience", type: "text", placeholder: "e.g., 3+ years commercial finishing" },
      { name: "workLocation", label: "Work Location (City / Region)", type: "text", placeholder: "e.g., Moscow Oblast" },
      { name: "joiningPeriod", label: "Expected Joining Period", type: "text", placeholder: "e.g., Q2 2027" },
    ],
  },
  {
    value: "workforce_worker",
    label: "Workforce Opportunity (Worker)",
    description: "For Indian workers registering interest in contractual opportunities.",
    extraFields: [
      { name: "trade", label: "Primary Trade / Skill", type: "text", placeholder: "e.g., Painter, Concrete finisher" },
      { name: "yearsExperience", label: "Years of Experience", type: "text", placeholder: "e.g., 5 years" },
      { name: "availability", label: "Current Availability", type: "text", placeholder: "e.g., Within 30 days" },
    ],
  },
  {
    value: "pharma_consultancy",
    label: "Pharmaceutical Consultancy",
    description: "Market entry strategy, regulatory coordination, and product launch in Russia.",
    extraFields: [
      { name: "consultancyService", label: "Required Service", type: "select", options: ["Market Entry Strategy", "Market Research", "Regulatory Coordination", "Product Launch Assistance", "Distribution & Commercial Coordination", "Portfolio Representation", "Other"] },
      { name: "therapeuticArea", label: "Product / Therapeutic Category", type: "text", placeholder: "Optional" },
    ],
  },
  {
    value: "pharma_supply",
    label: "Pharmaceutical Product Supply",
    description: "Trade and distribution enquiries regarding our pharmaceutical portfolio.",
    extraFields: [
      { name: "productOfInterest", label: "Product of Interest", type: "text", placeholder: "Product name or category" },
      { name: "supplyType", label: "Enquiry Type", type: "select", options: ["Distribution Partnership", "Product Supply Quotation", "Documentation Request", "Portfolio Overview"] },
      { name: "estimatedRequirement", label: "Estimated Requirement (Optional)", type: "text", placeholder: "Optional" },
    ],
  },
  {
    value: "ayurvedic",
    label: "Herbals(Ayurvedic)",
    description: "International supply, sourcing, and distribution of Indian Herbals(Ayurvedic) products.",
    extraFields: [
      { name: "productOfInterest", label: "Product / Category of Interest", type: "text", placeholder: "Product name or category" },
      { name: "supplyType", label: "Enquiry Type", type: "select", options: ["Distribution Partnership", "Import / Supply Enquiry", "Documentation Request", "General Product Query"] },
      { name: "estimatedRequirement", label: "Estimated Requirement (Optional)", type: "text", placeholder: "Optional" },
    ],
  },
  {
    value: "veterinary",
    label: "Veterinary Medicines",
    description: "Veterinary medicine supply and international distribution enquiries.",
    extraFields: [
      { name: "productOfInterest", label: "Veterinary Product of Interest", type: "text", placeholder: "Product name or category" },
      { name: "supplyType", label: "Enquiry Type", type: "select", options: ["Distribution Partnership", "Supply Enquiry", "Technical Documentation", "General Query"] },
      { name: "estimatedRequirement", label: "Estimated Requirement (Optional)", type: "text", placeholder: "Optional" },
    ],
  },
  {
    value: "partnership",
    label: "Business Partnerships",
    description: "Strategic cross-border alliances, institutional collaborations, and joint ventures.",
    extraFields: [
      { name: "partnershipArea", label: "Area of Collaboration", type: "text", placeholder: "e.g., Healthcare, Education, Logistics" },
    ],
  },
  {
    value: "general",
    label: "General Enquiry",
    description: "Any other corporate, press, or general enquiry.",
    extraFields: [],
  },
];

export function getEnquiryCategoryLabel(value: string): string {
  return ENQUIRY_CATEGORIES.find((c) => c.value === value)?.label ?? value;
}

export const SECTION_TYPES = [
  { value: "hero", label: "Hero Banner", description: "Full-width headline, supporting text, image, and CTAs" },
  { value: "about_intro", label: "About Introduction", description: "Company overview with optional image and Read More button" },
  { value: "service_cards", label: "Business Verticals Grid", description: "Displays visible business vertical cards from the database" },
  { value: "featured_universities", label: "Featured Universities", description: "Automatically pulls featured universities" },
  { value: "featured_packages", label: "Featured Travel Packages", description: "Automatically pulls featured travel packages" },
  { value: "featured_products", label: "Featured Products", description: "Pulls featured pharmaceutical, Herbals(Ayurvedic), and veterinary products" },
  { value: "why_choose", label: "Why Choose Us", description: "Editable value pillars grid (no invented statistics)" },
  { value: "text_image", label: "Two-Column Text & Image", description: "Flexible split section with image left or right" },
  { value: "rich_text", label: "Rich Text Content", description: "Clean formatted text block" },
  { value: "image_gallery", label: "Image Gallery", description: "Multi-image responsive gallery grid" },
  { value: "stats", label: "Highlights / Key Points", description: "Editable key figures or highlights (verified items only)" },
  { value: "team_grid", label: "Team / Leadership Grid", description: "Pulls visible team profiles from Team Management" },
  { value: "partners_showcase", label: "Companies, Brands & Partners", description: "Pulls visible featured partners, brands, and companies you work with" },
  { value: "milestones", label: "Milestones Timeline", description: "Editable chronological business milestones" },
  { value: "documents", label: "Documents / Downloads", description: "List of approved downloadable company documents" },
  { value: "testimonials", label: "Testimonials", description: "Pulls published testimonials from the database" },
  { value: "faq_accordion", label: "FAQ Accordion", description: "Pulls published FAQs filtered by category" },
  { value: "enquiry_gateways", label: "International Enquiry Gateways", description: "Quick entry cards linking to vertical-specific enquiry forms" },
  { value: "cta", label: "Call-to-Action Band", description: "High-impact action strip with primary and secondary buttons" },
  { value: "contact_summary", label: "Contact Summary", description: "Displays dynamic office, phone, email, and hours from Settings" },
] as const;

export const PRODUCT_DOMAIN_META = {
  pharma: {
    label: "Pharmaceutical Products",
    basePath: "/pharmaceutical-business/products",
    enquiryCategory: "pharma_supply",
    disclaimer:
      "Product information shown here is for professional business and trade enquiries only. This website does not sell medicines online or provide medical advice or prescriptions. Only verified, administrator-approved information is published.",
  },
  ayurvedic: {
    label: "Herbals(Ayurvedic)",
    basePath: "/ayurvedic-products",
    enquiryCategory: "ayurvedic",
    disclaimer:
      "Information presented on this page is intended for international trade, sourcing, and distribution enquiries. No medical claims or unverified certifications are implied.",
  },
  veterinary: {
    label: "Veterinary Medicines",
    basePath: "/veterinary-medicines",
    enquiryCategory: "veterinary",
    disclaimer:
      "This catalogue contains veterinary pharmaceutical products kept strictly separate from human pharmaceuticals. Information is intended for qualified business and distribution enquiries only. Do not assume human and veterinary products are interchangeable.",
  },
} as const;

export type ProductDomain = keyof typeof PRODUCT_DOMAIN_META;

export const PARTNER_TYPES = [
  { value: "partner", label: "Partner" },
  { value: "company", label: "Company" },
  { value: "brand", label: "Brand" },
  { value: "institution", label: "Institution" },
  { value: "manufacturer", label: "Manufacturer" },
] as const;

export const PARTNER_VERTICALS = [
  { value: "all", label: "All / Multi-Vertical" },
  { value: "education", label: "Study in Russia" },
  { value: "travel", label: "Travel & Tourism" },
  { value: "workforce", label: "Workforce Solutions" },
  { value: "pharma", label: "Pharmaceutical" },
  { value: "ayurvedic", label: "Herbals(Ayurvedic)" },
  { value: "veterinary", label: "Veterinary" },
] as const;

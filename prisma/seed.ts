import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/security";
import { ALL_PERMISSIONS, PERMISSIONS } from "../src/lib/permissions";
import { DEFAULT_SITE_SETTINGS } from "../src/lib/data";

const prisma = new PrismaClient();

async function main() {
  const initialBrand = process.env.INITIAL_BRAND_NAME || "NextStopRussia";
  const adminEmail = (process.env.INITIAL_ADMIN_EMAIL || "admin@example.com").toLowerCase();
  const adminName = process.env.INITIAL_ADMIN_NAME || "Super Administrator";
  const adminPassword = process.env.INITIAL_ADMIN_PASSWORD || "ChangeMe!2026";

  console.log(`Seeding database with initial brand "${initialBrand}"...`);

  // 1. Roles
  const superAdminRole = await prisma.role.upsert({
    where: { slug: "super_admin" },
    update: {},
    create: {
      slug: "super_admin",
      name: "Super Admin",
      description: "Full access to all content, branding, enquiries, settings, users, and audit logs.",
      permissionsJson: JSON.stringify(ALL_PERMISSIONS),
      isSystem: true,
    },
  });

  await prisma.role.upsert({
    where: { slug: "content_manager" },
    update: {},
    create: {
      slug: "content_manager",
      name: "Content Manager",
      description: "Manages pages, media, news, universities, packages, workforce categories, and product catalogues.",
      permissionsJson: JSON.stringify([
        PERMISSIONS.VIEW_DASHBOARD,
        PERMISSIONS.MANAGE_PAGES,
        PERMISSIONS.MANAGE_CATALOGS,
        PERMISSIONS.MANAGE_MEDIA,
        PERMISSIONS.MANAGE_BLOG,
        PERMISSIONS.MANAGE_NAVIGATION,
      ]),
      isSystem: true,
    },
  });

  await prisma.role.upsert({
    where: { slug: "enquiry_manager" },
    update: {},
    create: {
      slug: "enquiry_manager",
      name: "Enquiry Manager",
      description: "Views, assigns, annotates, updates statuses, and exports incoming enquiries.",
      permissionsJson: JSON.stringify([
        PERMISSIONS.VIEW_DASHBOARD,
        PERMISSIONS.MANAGE_ENQUIRIES,
      ]),
      isSystem: true,
    },
  });

  // 2. Initial Super Admin (mustChangePassword = true on first login)
  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existingAdmin) {
    await prisma.user.create({
      data: {
        email: adminEmail,
        name: adminName,
        passwordHash: hashPassword(adminPassword),
        roleId: superAdminRole.id,
        isActive: true,
        mustChangePassword: true,
      },
    });
    console.log(`Created initial Super Admin: ${adminEmail} (password change forced on first login)`);
  }

  // 3. Dynamic White-Label Branding
  await prisma.brandingSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      publicBrandName: initialBrand,
      legalCompanyName: `${initialBrand} [Replace with Registered Legal Entity Name]`,
      shortBrandName: "NSR",
      tagline: "Connecting India and Russia Through Opportunities, Expertise and Global Partnerships.",
      companyDescription:
        "An international corporate platform operating across higher education guidance, customised travel in Russia, contractual workforce coordination, pharmaceutical market entry and supply, Herbals(Ayurvedic) exports, and veterinary medicines.",
      primaryColor: "#0F2744",
      secondaryColor: "#1E3A5F",
      accentColor: "#B45309",
      headingFont: "Plus Jakarta Sans",
      bodyFont: "Inter",
      defaultSeoSiteName: initialBrand,
      translationsJson: JSON.stringify({
        ru: {
          publicBrandName: initialBrand,
          tagline: "Соединяем Индию и Россию через возможности, экспертизу и международное партнёрство.",
        },
        hi: {
          publicBrandName: initialBrand,
          tagline: "अवसरों, विशेषज्ञता और वैश्विक साझेदारी के माध्यम से भारत और रूस को जोड़ना।",
        },
      }),
    },
  });

  // 4. Site Settings (editable placeholders — no fabricated addresses/numbers)
  const settingsEntries: Array<{ key: string; group: string; value: unknown }> = [
    {
      key: "contact",
      group: "contact",
      value: {
        email: "[placeholder: configure-email@yourdomain.com]",
        secondaryEmail: "",
        phone: "[placeholder: configure office phone]",
        whatsapp: "",
        indiaOffice: "[placeholder: configure India office address in Admin Settings]",
        russiaOffice: "[placeholder: configure Russia office address in Admin Settings]",
        businessHours: "Monday – Friday, 09:30 – 18:30 (configurable in Admin Settings)",
        mapUrl: "",
      },
    },
    {
      key: "social",
      group: "social",
      value: DEFAULT_SITE_SETTINGS.social,
    },
    {
      key: "footer",
      group: "footer",
      value: {
        aboutSummary:
          "Connecting India, Russia, and international markets across education, travel, workforce solutions, pharmaceuticals, Herbals(Ayurvedic), and veterinary medicines.",
        copyrightText: "All rights reserved.",
        disclaimerNote:
          "Website demonstration content can be edited or removed directly from the Admin Panel. Information published on product, education, and workforce pages is for informational and enquiry purposes only.",
      },
    },
    {
      key: "seo",
      group: "seo",
      value: {
        canonicalDomain: process.env.APP_URL || "http://localhost:3000",
        defaultTitle: "Connecting India and Russia Across Six Business Verticals",
        defaultDescription:
          "Explore higher education in Russia, customised Moscow and Saint Petersburg tourism, contractual construction manpower, pharmaceutical market entry and supply, Herbals(Ayurvedic), and veterinary medicines.",
        robotsIndex: true,
      },
    },
    {
      key: "emailRouting",
      group: "email",
      value: DEFAULT_SITE_SETTINGS.emailRouting,
    },
    {
      key: "privacy",
      group: "privacy",
      value: DEFAULT_SITE_SETTINGS.privacy,
    },
  ];

  for (const s of settingsEntries) {
    await prisma.siteSetting.upsert({
      where: { key: s.key },
      update: {},
      create: { key: s.key, group: s.group, valueJson: JSON.stringify(s.value) },
    });
  }

  // 5. Six Business Verticals
  const verticals = [
    {
      slug: "study-in-russia",
      name: "Study in Russia",
      shortDescription:
        "Guidance and application coordination for international students, especially from India, pursuing higher education at Russian universities.",
      description:
        "We support prospective students through programme selection, admission documentation, application coordination, visa guidance, accommodation assistance, and pre-departure orientation.",
      icon: "GraduationCap",
      accentColor: "#1D4ED8",
      routePath: "/study-in-russia",
      enquiryCategory: "education",
      sortOrder: 1,
    },
    {
      slug: "travel-in-russia",
      name: "Travel & Tourism",
      shortDescription:
        "Curated and customised travel packages covering Moscow, Saint Petersburg, and other Russian destinations for international travellers.",
      description:
        "From classic Moscow and Saint Petersburg itineraries to bespoke multi-city Russia trips, our tourism desk coordinates travel requirements based on your dates, group size, and preferences.",
      icon: "Plane",
      accentColor: "#0F766E",
      routePath: "/travel-in-russia",
      enquiryCategory: "tourism",
      sortOrder: 2,
    },
    {
      slug: "workforce-solutions",
      name: "Workforce Solutions",
      shortDescription:
        "Contractual workforce sourcing and recruitment coordination from India for Russian businesses, focused on the construction sector.",
      description:
        "We connect Russian employers with skilled construction trade categories from India through structured screening, responsible recruitment coordination, and clear employer/worker enquiry pathways.",
      icon: "HardHat",
      accentColor: "#B45309",
      routePath: "/workforce-solutions",
      enquiryCategory: "workforce_employer",
      sortOrder: 3,
    },
    {
      slug: "pharmaceutical-business",
      name: "Pharmaceutical Business",
      shortDescription:
        "Market entry consultancy for Indian pharma companies entering Russia alongside our own registered pharmaceutical product portfolio.",
      description:
        "We clearly separate strategic market-entry consultancy services from our own pharmaceutical product supply catalogue, supporting professional trade and business enquiries.",
      icon: "FlaskConical",
      accentColor: "#0F2744",
      routePath: "/pharmaceutical-business",
      enquiryCategory: "pharma_consultancy",
      sortOrder: 4,
    },
    {
      slug: "ayurvedic-products",
      name: "Herbals(Ayurvedic)",
      shortDescription:
        "Sourcing and international supply of Indian Herbals(Ayurvedic) products tailored for business partnerships and distribution in Russia.",
      description:
        "Our Herbals(Ayurvedic) product line supports B2B sourcing, packaging review, documentation coordination, and international distribution enquiries between India and Russia.",
      icon: "Leaf",
      accentColor: "#15803D",
      routePath: "/ayurvedic-products",
      enquiryCategory: "ayurvedic",
      sortOrder: 5,
    },
    {
      slug: "veterinary-medicines",
      name: "Veterinary Medicines",
      shortDescription:
        "Dedicated veterinary medicine portfolio sourced from India for Russian distribution and commercial trade enquiries.",
      description:
        "Maintained strictly separate from our human pharmaceutical catalogue, our veterinary section supports qualified distribution and technical documentation enquiries.",
      icon: "Stethoscope",
      accentColor: "#6D28D9",
      routePath: "/veterinary-medicines",
      enquiryCategory: "veterinary",
      sortOrder: 6,
    },
  ];

  for (const v of verticals) {
    await prisma.businessVertical.upsert({
      where: { slug: v.slug },
      update: {},
      create: { ...v, isVisible: true, isFeatured: true },
    });
  }

  // 6. Navigation Items (header + footer)
  const navCount = await prisma.navigationItem.count();
  if (navCount === 0) {
    await prisma.navigationItem.create({
      data: { location: "header", label: "Home", url: "/", sortOrder: 1 },
    });
    await prisma.navigationItem.create({
      data: { location: "header", label: "About Us", url: "/about", sortOrder: 2 },
    });
    await prisma.navigationItem.create({
      data: { location: "header", label: "Study in Russia", url: "/study-in-russia", sortOrder: 3 },
    });
    await prisma.navigationItem.create({
      data: { location: "header", label: "Travel in Russia", url: "/travel-in-russia", sortOrder: 4 },
    });
    await prisma.navigationItem.create({
      data: { location: "header", label: "Workforce Solutions", url: "/workforce-solutions", sortOrder: 5 },
    });
    const pharmaNav = await prisma.navigationItem.create({
      data: { location: "header", label: "Pharmaceutical Business", url: "/pharmaceutical-business", sortOrder: 6 },
    });
    await prisma.navigationItem.createMany({
      data: [
        { location: "header", label: "Consultancy & Market Entry", url: "/pharmaceutical-business/consultancy", parentId: pharmaNav.id, sortOrder: 1 },
        { location: "header", label: "Our Pharmaceutical Products", url: "/pharmaceutical-business/products", parentId: pharmaNav.id, sortOrder: 2 },
      ],
    });
    await prisma.navigationItem.createMany({
      data: [
        { location: "header", label: "Herbals(Ayurvedic)", url: "/ayurvedic-products", sortOrder: 7 },
        { location: "header", label: "Veterinary Medicines", url: "/veterinary-medicines", sortOrder: 8 },
        { location: "header", label: "Contact Us", url: "/contact", sortOrder: 9 },
        // Footer columns
        { location: "footer_business", label: "Study in Russia", url: "/study-in-russia", sortOrder: 1 },
        { location: "footer_business", label: "Travel & Tourism", url: "/travel-in-russia", sortOrder: 2 },
        { location: "footer_business", label: "Workforce Solutions", url: "/workforce-solutions", sortOrder: 3 },
        { location: "footer_business", label: "Pharmaceutical Business", url: "/pharmaceutical-business", sortOrder: 4 },
        { location: "footer_business", label: "Herbals(Ayurvedic)", url: "/ayurvedic-products", sortOrder: 5 },
        { location: "footer_business", label: "Veterinary Medicines", url: "/veterinary-medicines", sortOrder: 6 },
        { location: "footer_company", label: "About Us", url: "/about", sortOrder: 1 },
        { location: "footer_company", label: "News & Announcements", url: "/news", sortOrder: 2 },
        { location: "footer_company", label: "Contact & Enquiries", url: "/contact", sortOrder: 3 },
        { location: "footer_legal", label: "Privacy Policy", url: "/privacy-policy", sortOrder: 1 },
        { location: "footer_legal", label: "Terms & Conditions", url: "/terms-and-conditions", sortOrder: 2 },
        { location: "footer_legal", label: "Cookies Policy", url: "/cookies-policy", sortOrder: 3 },
      ],
    });
  }

  // 7. CMS Pages: Home, About Us, Legal drafts
  const homePage = await prisma.page.findUnique({ where: { slug: "home" } });
  if (!homePage) {
    const page = await prisma.page.create({
      data: {
        slug: "home",
        title: "Home",
        subtitle: "Connecting India, Russia, and International Markets",
        status: "published",
        isSystem: true,
        isHomepage: true,
        publishedAt: new Date(),
        seoTitle: "International Education, Travel, Workforce & Healthcare Solutions",
        seoDescription:
          "Connecting India and Russia through higher education guidance, tourism packages, contractual construction workforce, pharmaceuticals, Herbals(Ayurvedic), and veterinary medicines.",
      },
    });
    await prisma.pageSection.createMany({
      data: [
        {
          pageId: page.id,
          sectionType: "hero",
          title: "Connecting India and Russia Through Opportunities, Expertise and Global Partnerships.",
          subtitle:
            "An international multi-vertical business platform supporting education, customised travel, contractual construction manpower, pharmaceutical market entry and supply, Herbals(Ayurvedic), and veterinary medicines.",
          ctaLabel: "Explore Our Services",
          ctaUrl: "#business-verticals",
          secondaryCtaLabel: "Contact Our Team",
          secondaryCtaUrl: "/contact",
          contentJson: JSON.stringify({
            eyebrow: "India · Russia · International Markets",
            highlights: [
              "Six dedicated business verticals under one corporate platform",
              "Separate specialist pathways for students, travellers, employers, and trade partners",
              "Dynamic, verified information managed directly by our team",
            ],
          }),
          sortOrder: 1,
        },
        {
          pageId: page.id,
          sectionType: "about_intro",
          title: "Built for Cross-Border Clarity and Long-Term Partnerships",
          subtitle: "About Our Organisation",
          bodyHtml:
            "<p>We operate across six focused verticals bridging India, Russia, and international markets. Whether supporting a student preparing for Russian higher education, planning a bespoke Moscow and Saint Petersburg itinerary, coordinating construction manpower requirements, or facilitating pharmaceutical, Herbals(Ayurvedic), and veterinary trade, our approach emphasizes transparency, verified documentation, and responsive communication.</p><p>All descriptions, listings, and contact details across this website are dynamically maintained by our team.</p>",
          ctaLabel: "Read More About Us",
          ctaUrl: "/about",
          sortOrder: 2,
        },
        {
          pageId: page.id,
          sectionType: "service_cards",
          title: "Our Business Verticals",
          subtitle: "Dedicated teams and structured enquiry pathways across six interconnected sectors.",
          sortOrder: 3,
        },
        {
          pageId: page.id,
          sectionType: "featured_universities",
          title: "Featured Universities",
          subtitle: "Selected demonstration listings managed from the Admin Panel. Replace or expand with verified institutional profiles anytime.",
          ctaLabel: "Browse University Directory",
          ctaUrl: "/study-in-russia/universities",
          sortOrder: 4,
        },
        {
          pageId: page.id,
          sectionType: "featured_packages",
          title: "Featured Russia Tour Packages",
          subtitle: "Explore curated Moscow, Saint Petersburg, and combined itineraries — or request a fully customised Russia trip.",
          ctaLabel: "View All Packages",
          ctaUrl: "/travel-in-russia/packages",
          sortOrder: 5,
        },
        {
          pageId: page.id,
          sectionType: "featured_products",
          title: "Featured Trade Products",
          subtitle: "Selected entries from our Pharmaceutical, Herbals(Ayurvedic), and Veterinary portfolios for business enquiries only.",
          sortOrder: 6,
        },
        {
          pageId: page.id,
          sectionType: "why_choose",
          title: "Why Work With Us",
          subtitle: "A structured, transparent approach to cross-border coordination.",
          contentJson: JSON.stringify({
            items: [
              { title: "Multi-Vertical Coordination", description: "Six dedicated business divisions sharing disciplined international operations and communication standards." },
              { title: "Verified Information Only", description: "We publish only administrator-reviewed profiles, documentation notes, and service details — without inflated claims." },
              { title: "Tailored Enquiry Routing", description: "Every enquiry form captures vertical-specific requirements and routes directly to the relevant specialist desk." },
              { title: "Built for Long-Term Relationships", description: "Designed to serve students, travellers, employers, manufacturers, and distributors with clear next steps." },
            ],
          }),
          sortOrder: 7,
        },
        {
          pageId: page.id,
          sectionType: "enquiry_gateways",
          title: "International Business Enquiries",
          subtitle: "Select the pathway that matches your requirement to reach the appropriate team.",
          sortOrder: 8,
        },
        {
          pageId: page.id,
          sectionType: "contact_summary",
          title: "Connect With Our Team",
          subtitle: "Reach out with your requirements using the office details configured in our system.",
          ctaLabel: "Open Enquiry Form",
          ctaUrl: "/contact",
          sortOrder: 9,
        },
      ],
    });
  }

  const aboutPage = await prisma.page.findUnique({ where: { slug: "about" } });
  if (!aboutPage) {
    const page = await prisma.page.create({
      data: {
        slug: "about",
        title: "About Us",
        subtitle: "Connecting India, Russia, and international markets through disciplined cross-border coordination.",
        status: "published",
        isSystem: true,
        publishedAt: new Date(),
        seoTitle: "About Us",
        seoDescription: "Learn about our mission, vision, values, business philosophy, presence, and leadership team.",
      },
    });
    await prisma.pageSection.createMany({
      data: [
        {
          pageId: page.id,
          sectionType: "rich_text",
          title: "Company Introduction & Background",
          subtitle: "Editable Demonstration Overview",
          bodyHtml:
            "<p>This About Us page is 100% dynamically managed from the Admin Panel. Replace this demonstration overview with your verified company history, registered background, and operational scope without editing source code.</p><p>Our organisation operates across six complementary verticals linking India, Russia, and international partners: higher education consultancy, travel and tourism, contractual workforce coordination, pharmaceutical market entry and supply, Herbals(Ayurvedic), and veterinary medicines.</p>",
          sortOrder: 1,
        },
        {
          pageId: page.id,
          sectionType: "why_choose",
          title: "Mission, Vision & Values",
          subtitle: "Foundational principles editable inside the Page Builder.",
          contentJson: JSON.stringify({
            items: [
              { title: "Our Mission", description: "Provide reliable, transparent cross-border guidance and supply coordination connecting India, Russia, and global partners." },
              { title: "Our Vision", description: "Build a respected, multi-vertical international business platform known for accuracy, integrity, and dependable execution." },
              { title: "Core Values", description: "Clarity in communication, responsible sourcing and recruitment, verified documentation, and respect for local regulations." },
              { title: "Business Philosophy", description: "Keep each vertical specialized while offering unified corporate governance and responsive partner support." },
            ],
          }),
          sortOrder: 2,
        },
        {
          pageId: page.id,
          sectionType: "milestones",
          title: "Business Milestones",
          subtitle: "Add verified corporate milestones through the Admin Panel (placeholder timeline shown).",
          contentJson: JSON.stringify({
            items: [
              { year: "Stage 1", title: "Foundation", description: "[Placeholder: Add verified company founding milestone in Admin Panel.]" },
              { year: "Stage 2", title: "Multi-Vertical Expansion", description: "[Placeholder: Add verified expansion details across education, travel, workforce, and healthcare.]" },
              { year: "Stage 3", title: "Digital Platform Launch", description: "Launch of a fully dynamic CMS enabling live management of all catalogues, packages, and enquiries." },
            ],
          }),
          sortOrder: 3,
        },
        {
          pageId: page.id,
          sectionType: "team_grid",
          title: "Leadership & Team",
          subtitle: "Manage leadership and specialist profiles from Team Management in the Admin Panel.",
          sortOrder: 4,
        },
        {
          pageId: page.id,
          sectionType: "documents",
          title: "Corporate Documents",
          subtitle: "Publish approved brochures, corporate profiles, or compliance notices here.",
          contentJson: JSON.stringify({
            items: [
              { title: "Corporate Profile (Upload PDF in Media Library & link here)", url: "/contact", note: "Pending upload" },
            ],
          }),
          sortOrder: 5,
        },
        {
          pageId: page.id,
          sectionType: "cta",
          title: "Ready to Discuss a Partnership or Enquiry?",
          subtitle: "Our specialist desks handle education, tourism, manpower, pharmaceutical, Herbals(Ayurvedic), and veterinary enquiries separately.",
          ctaLabel: "Contact Our Team",
          ctaUrl: "/contact",
          sortOrder: 6,
        },
      ],
    });
  }

  // Legal draft pages clearly marked for legal review
  const legalPages = [
    {
      slug: "privacy-policy",
      title: "Privacy Policy",
      body: "<h2>Draft Notice — Pending Legal Review</h2><p>This Privacy Policy is an editable placeholder created during platform setup. Before public launch, have qualified legal counsel review and replace this text via the Admin Panel (Website Pages).</p><h3>Information We Collect</h3><p>When you submit an enquiry form, we collect the contact details and vertical-specific information you voluntarily provide, along with explicit privacy consent. Do not submit passport scans or sensitive medical documents through general enquiry forms.</p><h3>How We Use Information</h3><p>Enquiry data is stored securely to respond to your request, coordinate internally, and maintain administrative audit logs. Data retention settings can be managed by the Super Admin.</p>",
    },
    {
      slug: "terms-and-conditions",
      title: "Terms & Conditions",
      body: "<h2>Draft Notice — Pending Legal Review</h2><p>These Terms and Conditions are editable draft text provided as a starting structure. Please replace with counsel-approved legal terms in the Admin Panel prior to commercial launch.</p><h3>Informational Purpose</h3><p>Listings across education, travel, workforce, pharmaceutical, Herbals(Ayurvedic), and veterinary sections are provided for informational and business enquiry purposes only and do not constitute binding offers, admission guarantees, employment guarantees, or medical advice.</p>",
    },
    {
      slug: "cookies-policy",
      title: "Cookies Policy",
      body: "<h2>Draft Notice — Pending Legal Review</h2><p>This Cookies Policy is an editable placeholder. This platform uses strictly necessary session cookies for authenticated Admin Panel access and optional language preference cookies. Update this policy in the Admin Panel if analytics or third-party scripts are added later.</p>",
    },
  ];

  for (const lp of legalPages) {
    const exists = await prisma.page.findUnique({ where: { slug: lp.slug } });
    if (!exists) {
      const p = await prisma.page.create({
        data: {
          slug: lp.slug,
          title: lp.title,
          subtitle: "Draft template — review with legal counsel before publication",
          status: "published",
          isSystem: true,
          publishedAt: new Date(),
        },
      });
      await prisma.pageSection.create({
        data: {
          pageId: p.id,
          sectionType: "rich_text",
          title: lp.title,
          bodyHtml: lp.body,
          sortOrder: 1,
        },
      });
    }
  }

  // 8. Sample Demonstration Universities & Courses (clearly marked)
  const demoUniv = await prisma.university.upsert({
    where: { slug: "demo-moscow-university-profile" },
    update: {},
    create: {
      slug: "demo-moscow-university-profile",
      name: "[Demo] Moscow Higher Education Profile",
      city: "Moscow",
      country: "Russia",
      shortDescription: "Demonstration university record — replace with verified institutional details, photos, and official partnerships in the Admin Panel.",
      description:
        "This sample record illustrates how university profile pages render across the public website. Administrators can edit all admission details, upload logos and campus photographs, and attach multiple degree courses without modifying code.",
      admissionRequirements: "Replace with verified academic transcript, language, and entrance requirements supplied by the institution.",
      applicationProcess: "1. Enquiry & profile review\n2. Document verification\n3. Application submission\n4. Offer letter coordination (subject to university decision)\n5. Visa guidance & pre-departure briefing",
      eligibility: "Specify verified eligibility criteria directly in the Admin Panel.",
      documentationGuide: "Academic certificates, passport validity requirements, photographs, and officially translated documents as requested by the admitting institution.",
      visaGuide: "Official invitation and student visa guidance coordinated strictly in accordance with embassy requirements.",
      accommodationGuide: "Dormitory or private student housing information can be added here once verified.",
      preDepartureGuide: "Orientation notes covering travel planning, climate readiness, and initial arrival steps.",
      supportServices: "Dedicated student enquiry desk for application documentation and pre-departure coordination.",
      status: "published",
      isFeatured: true,
      sortOrder: 1,
    },
  });

  await prisma.course.upsert({
    where: { universityId_slug: { universityId: demoUniv.id, slug: "demo-engineering-programme" } },
    update: {},
    create: {
      universityId: demoUniv.id,
      slug: "demo-engineering-programme",
      name: "[Demo] Undergraduate Engineering Programme",
      degreeLevel: "Bachelor",
      fieldOfStudy: "Engineering & Technology",
      duration: "Replace with verified duration",
      languageOfInstruction: "English / Russian (confirm per intake)",
      intakeInfo: "Configure intake schedule in Admin Panel",
      description: "Sample course entry demonstrating how multiple degree programmes attach dynamically under each university.",
      requirements: "Update with verified course-specific entry requirements.",
      status: "published",
      isFeatured: true,
      sortOrder: 1,
    },
  });

  const demoUniv2 = await prisma.university.upsert({
    where: { slug: "demo-spb-university-profile" },
    update: {},
    create: {
      slug: "demo-spb-university-profile",
      name: "[Demo] Saint Petersburg University Profile",
      city: "Saint Petersburg",
      country: "Russia",
      shortDescription: "Demonstration university record for Saint Petersburg. Edit or delete anytime from University Management.",
      description: "Sample record illustrating multi-city filtering inside the University Directory.",
      status: "published",
      isFeatured: true,
      sortOrder: 2,
    },
  });

  await prisma.course.upsert({
    where: { universityId_slug: { universityId: demoUniv2.id, slug: "demo-medicine-programme" } },
    update: {},
    create: {
      universityId: demoUniv2.id,
      slug: "demo-medicine-programme",
      name: "[Demo] General Medicine Programme",
      degreeLevel: "Specialist",
      fieldOfStudy: "Medicine & Healthcare",
      duration: "Replace with verified duration",
      languageOfInstruction: "Confirm in Admin Panel",
      intakeInfo: "Confirm in Admin Panel",
      description: "Demonstration course entry. Do not publish unverified fees, rankings, or accreditation claims.",
      status: "published",
      isFeatured: true,
      sortOrder: 1,
    },
  });

  // 9. Travel Destinations & Packages
  const moscowDest = await prisma.destination.upsert({
    where: { slug: "moscow" },
    update: {},
    create: {
      slug: "moscow",
      name: "Moscow",
      region: "Central Russia",
      shortDescription: "Russia's historic capital combining landmark architecture, museums, river cruises, business districts, and modern hospitality.",
      description: "Moscow serves as a flagship destination for cultural, family, educational, and corporate travel. Custom itineraries can blend iconic historic sites, museums, theatre performances, and surrounding day trips.",
      bestSeason: "May–September for mild weather; December–February for winter city charm",
      highlightsJson: JSON.stringify([
        "Historic city centre & architectural landmarks",
        "Major art galleries and cultural institutions",
        "Metro architecture & guided walking routes",
        "Seasonal river cruises & culinary experiences",
      ]),
      sortOrder: 1,
      isVisible: true,
    },
  });

  const spbDest = await prisma.destination.upsert({
    where: { slug: "saint-petersburg" },
    update: {},
    create: {
      slug: "saint-petersburg",
      name: "Saint Petersburg",
      region: "Northwestern Russia",
      shortDescription: "Celebrated for imperial palaces, scenic canals, world-class museums, and the summer White Nights season.",
      description: "Saint Petersburg offers refined cultural itineraries featuring grand museum collections, landscaped palace estates, canal cruises, and classical arts.",
      bestSeason: "May–July for White Nights; September for crisp autumn views",
      highlightsJson: JSON.stringify([
        "Palace estates & landscaped gardens",
        "Canal & river boat excursions",
        "Classic museums & historic boulevards",
        "Theatre, ballet & seasonal festivals",
      ]),
      sortOrder: 2,
      isVisible: true,
    },
  });

  const packagesData = [
    {
      slug: "demo-moscow-highlights-package",
      title: "[Demo] Moscow City Highlights",
      destinationId: moscowDest.id,
      packageType: "moscow",
      durationText: "4 Days / 3 Nights (Customisable)",
      shortDescription: "Flexible demonstration Moscow package covering key city sights, transfers, and guided exploration.",
      description: "This demonstration package shows how day-by-day itineraries, inclusions, exclusions, and optional activities are displayed. Replace or customise all details in the Admin Panel.",
      pricingMode: "quote",
      inclusionsJson: JSON.stringify(["Airport transfers (configurable)", "Hotel accommodation options", "Guided city orientation tour", "Dedicated travel coordination"]),
      exclusionsJson: JSON.stringify(["International airfare", "Visa & insurance fees", "Personal expenses & optional upgrades"]),
      optionalActivitiesJson: JSON.stringify(["Evening river cruise", "Cultural performance tickets", "Day trip outside Moscow"]),
      accommodationInfo: "Options tailored to traveller preference upon quotation.",
      transportInfo: "Private vehicle or metro-assisted guided movement depending on group size.",
      seasonalInfo: "Available year-round with seasonal itinerary adjustments.",
      itineraryJson: JSON.stringify([
        { day: 1, title: "Arrival & Orientation", description: "Arrival transfer, hotel check-in, and relaxed evening orientation walk." },
        { day: 2, title: "Historic Moscow", description: "Guided exploration of landmark squares, architecture, and cultural highlights." },
        { day: 3, title: "Museums & Modern Districts", description: "Selected museum visits and optional river cruise or cultural show." },
        { day: 4, title: "Departure", description: "Breakfast, leisure time, and transfer to the airport or railway station." },
      ]),
      status: "active",
      isFeatured: true,
      sortOrder: 1,
    },
    {
      slug: "demo-saint-petersburg-cultural",
      title: "[Demo] Saint Petersburg Heritage & Canals",
      destinationId: spbDest.id,
      packageType: "saint-petersburg",
      durationText: "4 Days / 3 Nights (Customisable)",
      shortDescription: "Demonstration cultural tour highlighting Saint Petersburg's palaces, museums, and canal routes.",
      description: "An editable sample itinerary designed to be customised for couples, families, or corporate delegations.",
      pricingMode: "quote",
      inclusionsJson: JSON.stringify(["Station/airport transfers", "Curated hotel options", "Guided sightseeing schedule"]),
      exclusionsJson: JSON.stringify(["International flights", "Travel insurance & visa charges", "Optional dining & private guides"]),
      optionalActivitiesJson: JSON.stringify(["Seasonal canal cruise", "Palace estate excursion", "Ballet or classical concert"]),
      accommodationInfo: "Central hotel options proposed during quotation.",
      transportInfo: "Private transfers and guided transport tailored to group size.",
      seasonalInfo: "Particularly popular during May–July White Nights season.",
      itineraryJson: JSON.stringify([
        { day: 1, title: "Arrival in Saint Petersburg", description: "Transfer, check-in, and evening stroll along central boulevards." },
        { day: 2, title: "Museums & Canal Cruise", description: "Curated museum visit followed by optional seasonal canal ride." },
        { day: 3, title: "Palace Estates Excursion", description: "Guided excursion to suburban heritage estates and gardens." },
        { day: 4, title: "Departure", description: "Morning at leisure and departure transfer." },
      ]),
      status: "active",
      isFeatured: true,
      sortOrder: 2,
    },
    {
      slug: "demo-moscow-spb-combined",
      title: "[Demo] Combined Moscow & Saint Petersburg Journey",
      destinationId: moscowDest.id,
      packageType: "combined",
      durationText: "7 Days / 6 Nights (Customisable)",
      shortDescription: "Demonstration dual-city Russia itinerary connecting Moscow and Saint Petersburg by high-speed rail.",
      description: "Our signature dual-city structure combining Russia's two premier destinations, fully adaptable to traveller dates and preferences.",
      pricingMode: "quote",
      inclusionsJson: JSON.stringify(["City transfers in both destinations", "High-speed rail coordination between cities", "Tailored sightseeing programme"]),
      exclusionsJson: JSON.stringify(["International airfare", "Visa fees & travel insurance", "Personal spending"]),
      optionalActivitiesJson: JSON.stringify(["Private photography session", "Extended palace tours", "Culinary experiences"]),
      itineraryJson: JSON.stringify([
        { day: 1, title: "Arrival in Moscow", description: "Airport transfer and hotel check-in." },
        { day: 2, title: "Moscow Landmarks", description: "Full-day guided introduction to the historic capital." },
        { day: 3, title: "Culture & Leisure", description: "Museums, markets, and optional evening river cruise." },
        { day: 4, title: "High-Speed Train to Saint Petersburg", description: "Intercity rail transfer and evening check-in." },
        { day: 5, title: "Saint Petersburg Highlights", description: "Historic centre, museums, and canal views." },
        { day: 6, title: "Palaces & Optional Performances", description: "Heritage estate visit and free evening." },
        { day: 7, title: "Departure", description: "Transfer to airport for onward flight." },
      ]),
      status: "active",
      isFeatured: true,
      sortOrder: 3,
    },
  ];

  for (const pkg of packagesData) {
    await prisma.travelPackage.upsert({
      where: { slug: pkg.slug },
      update: {},
      create: pkg,
    });
  }

  // 10. Workforce Categories (all requested construction categories)
  const workerCategories = [
    { slug: "concrete-floor-finishers", title: "Concrete Floor Finishers", skills: ["Surface levelling", "Power trowelling", "Slab finishing", "Curing & quality checks"] },
    { slug: "tile-installers", title: "Tile Installers", skills: ["Ceramic & porcelain tiling", "Surface preparation", "Precision cutting & grouting", "Wet-area waterproofing"] },
    { slug: "plasterers-skim-coat-finishers", title: "Plasterers & Skim-Coat Finishers", skills: ["Wall plastering", "Skim-coat smoothing", "Corner bead alignment", "Substrate preparation"] },
    { slug: "painters", title: "Painters", skills: ["Interior & exterior painting", "Surface priming", "Roller & spray application", "Protective masking"] },
    { slug: "wallpaper-installers", title: "Wallpaper Installers", skills: ["Wall preparation", "Pattern matching", "Vinyl & non-woven installation", "Seam finishing"] },
    { slug: "suspended-ceiling-installers", title: "Suspended Ceiling Installers", skills: ["Grid framing", "Laser levelling", "Mineral/acoustic panel fitting", "Perimeter trims"] },
    { slug: "stretch-ceiling-installers", title: "Stretch Ceiling Installers", skills: ["Profile mounting", "Heat-assisted membrane installation", "Lighting cutout preparation", "Edge finishing"] },
    { slug: "laminate-flooring-installers", title: "Laminate Flooring Installers", skills: ["Subfloor levelling", "Underlay placement", "Click-lock installation", "Skirting & transition strips"] },
    { slug: "door-access-hatch-installers", title: "Door & Access-Hatch Installers", skills: ["Frame alignment", "Interior & utility door fitting", "Hardware & lock installation", "Access hatch sealing"] },
    { slug: "other-construction-specialists", title: "Other Construction Specialists", skills: ["Custom trade sourcing", "Multi-skilled finishing teams", "Site helper coordination", "Requirement-based screening"] },
  ];

  for (let i = 0; i < workerCategories.length; i++) {
    const wc = workerCategories[i]!;
    await prisma.workerCategory.upsert({
      where: { slug: wc.slug },
      update: {},
      create: {
        slug: wc.slug,
        title: wc.title,
        sector: "Construction",
        shortDescription: `Contractual ${wc.title.toLowerCase()} sourcing coordination from India for Russian construction projects.`,
        description: `Recruitment and mobilisation coordination for ${wc.title.toLowerCase()}. Exact headcount availability, skills verification, and timelines are confirmed on a project-by-project basis without guarantee prior to formal documentation.`,
        skillsJson: JSON.stringify(wc.skills),
        experienceRequirements: "Project-specific experience requirements confirmed during employer consultation.",
        availabilityNote: "Confirmed upon employer requirement review.",
        status: "published",
        isFeatured: i < 6,
        sortOrder: i + 1,
      },
    });
  }

  // 11. Product Categories & Sample Demo Products (Pharma, Ayurvedic, Veterinary)
  const pharmaCat = await prisma.productCategory.upsert({
    where: { domain_slug: { domain: "pharma", slug: "general-portfolio" } },
    update: {},
    create: {
      domain: "pharma",
      slug: "general-portfolio",
      name: "General Portfolio",
      description: "Editable demonstration pharmaceutical category — add therapeutic or dosage categories from the Admin Panel.",
      sortOrder: 1,
    },
  });

  await prisma.product.upsert({
    where: { domain_slug: { domain: "pharma", slug: "demo-pharmaceutical-product" } },
    update: {},
    create: {
      domain: "pharma",
      categoryId: pharmaCat.id,
      slug: "demo-pharmaceutical-product",
      name: "[Demo] Pharmaceutical Portfolio Entry",
      brandName: "Replace with verified brand name",
      genericName: "Replace with verified generic name (if applicable)",
      shortDescription: "Demonstration record showing how pharmaceutical products appear in the searchable B2B catalogue. Replace with verified, approved data only.",
      description: "This placeholder demonstrates the pharmaceutical product detail layout. No therapeutic claims, medical benefits, or unverified registrations are stated. Edit or delete directly from the Admin Panel.",
      dosageForm: "Configure in Admin Panel",
      strength: "Configure in Admin Panel",
      packagingInfo: "Configure verified pack presentation",
      manufacturer: "Configure verified manufacturer name",
      regulatoryInfo: "Publish only verified registration or market status",
      marketsServed: "Configure authorised markets",
      specificationsJson: JSON.stringify([
        { label: "Catalogue Type", value: "Professional B2B Enquiry Only" },
        { label: "Online Sales", value: "Not available — enquiry based" },
      ]),
      status: "published",
      isFeatured: true,
      sortOrder: 1,
    },
  });

  const ayurCat = await prisma.productCategory.upsert({
    where: { domain_slug: { domain: "ayurvedic", slug: "ayurvedic-range" } },
    update: {},
    create: {
      domain: "ayurvedic",
      slug: "ayurvedic-range",
      name: "Herbals(Ayurvedic) Range",
      description: "Editable category for Indian Herbals(Ayurvedic) products sourced for Russia.",
      sortOrder: 1,
    },
  });

  await prisma.product.upsert({
    where: { domain_slug: { domain: "ayurvedic", slug: "demo-ayurvedic-product" } },
    update: {},
    create: {
      domain: "ayurvedic",
      categoryId: ayurCat.id,
      slug: "demo-ayurvedic-product",
      name: "[Demo] Herbals(Ayurvedic) Entry",
      brandName: "Replace with verified brand name",
      shortDescription: "Demonstration Herbals(Ayurvedic) listing for international supply and distribution enquiries. Replace with verified product specifications.",
      description: "Editable placeholder record demonstrating the dedicated Herbals(Ayurvedic) catalogue. Do not publish unverified health claims or certifications.",
      sourcingInfo: "Indian manufacturing/sourcing details added by administrator",
      packagingInfo: "Configure verified export packaging details",
      status: "published",
      isFeatured: true,
      sortOrder: 1,
    },
  });

  const vetCat = await prisma.productCategory.upsert({
    where: { domain_slug: { domain: "veterinary", slug: "veterinary-portfolio" } },
    update: {},
    create: {
      domain: "veterinary",
      slug: "veterinary-portfolio",
      name: "Veterinary Product Portfolio",
      description: "Strictly separated veterinary pharmaceutical category.",
      sortOrder: 1,
    },
  });

  await prisma.product.upsert({
    where: { domain_slug: { domain: "veterinary", slug: "demo-veterinary-product" } },
    update: {},
    create: {
      domain: "veterinary",
      categoryId: vetCat.id,
      slug: "demo-veterinary-product",
      name: "[Demo] Veterinary Medicine Entry",
      brandName: "Replace with verified brand name",
      shortDescription: "Demonstration veterinary product record, strictly separate from human pharmaceuticals. Edit or replace in the Admin Panel.",
      description: "Placeholder record demonstrating the veterinary catalogue page. No unverified dosage instructions, health claims, or regulatory claims are included.",
      manufacturer: "Configure verified manufacturer",
      packagingInfo: "Configure verified veterinary packaging",
      status: "published",
      isFeatured: true,
      sortOrder: 1,
    },
  });

  // 12. FAQs across verticals
  const faqCount = await prisma.faq.count();
  if (faqCount === 0) {
    await prisma.faq.createMany({
      data: [
        { category: "education", question: "How do I start an enquiry for studying in Russia?", answer: "Submit an Education enquiry with your preferred field of study and intended intake. Our team reviews your goals and outlines documented next steps.", sortOrder: 1 },
        { category: "education", question: "Are admissions or visas guaranteed?", answer: "No. Admission decisions are made exclusively by the respective universities, and visa decisions are made exclusively by the relevant consular authorities.", sortOrder: 2 },
        { category: "travel", question: "Can we customise our Moscow and Saint Petersburg itinerary?", answer: "Yes. Every itinerary can be adapted for your travel dates, group size, preferred destinations, duration, and special requirements using our Customise Your Russia Trip form.", sortOrder: 1 },
        { category: "workforce", question: "How do Russian companies submit manpower requirements?", answer: "Use the Employer Manpower Enquiry pathway to specify the trade category, headcount, experience requirements, location, and expected joining period.", sortOrder: 1 },
        { category: "workforce", question: "Are employment or visas guaranteed to workers?", answer: "No. Submission of interest does not guarantee employment, salary, or visa issuance. Opportunities depend on verified employer demand and official compliance procedures.", sortOrder: 2 },
        { category: "pharma", question: "Can medicines be purchased online through this website?", answer: "No. This website serves purely for professional B2B, consultancy, and distribution enquiries. It does not offer online medicine sales or prescriptions.", sortOrder: 1 },
        { category: "ayurvedic", question: "Can distributors request product documentation?", answer: "Yes. Submit a Herbals(Ayurvedic) enquiry specifying the product of interest and documentation needed; available verified documents are shared during business discussions.", sortOrder: 1 },
        { category: "veterinary", question: "Is the veterinary portfolio separate from human medicines?", answer: "Yes. Veterinary medicines are maintained in a completely separate catalogue and enquiry desk and must never be treated as interchangeable with human pharmaceuticals.", sortOrder: 1 },
      ],
    });
  }

  // 13. Team Placeholder
  const teamCount = await prisma.teamMember.count();
  if (teamCount === 0) {
    await prisma.teamMember.create({
      data: {
        name: "[Placeholder] Add Leadership Profile",
        role: "Configure in Admin Panel → Team",
        department: "Corporate Management",
        bio: "Replace this demonstration profile with verified management team members, photos, and short biographies.",
        sortOrder: 1,
        isVisible: true,
      },
    });
  }

  // 14. Sample Announcement Post
  await prisma.post.upsert({
    where: { slug: "welcome-to-the-dynamic-platform" },
    update: {},
    create: {
      slug: "welcome-to-the-dynamic-platform",
      title: "[Demo Announcement] Platform Ready for Content Updates",
      category: "company-news",
      excerpt: "All six business verticals, catalogues, travel packages, universities, FAQs, and announcements are managed dynamically from the Admin Panel.",
      contentHtml:
        "<p>This demonstration announcement illustrates the dynamic News &amp; Announcements module. Administrators can create education updates, admission announcements, Russia travel notices, pharmaceutical industry news, and corporate press releases without touching source code.</p><p>You may edit, unpublish, or delete this sample article from the Admin Panel.</p>",
      authorName: "Editorial Team",
      status: "published",
      publishedAt: new Date(),
    },
  });

  console.log("Seed completed successfully.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

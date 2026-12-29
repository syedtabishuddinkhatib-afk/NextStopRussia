import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Local Guide & Travel Assistance module...");

  // 1. Guide Service Categories (dynamically editable)
  const services = [
    {
      slug: "city-sightseeing-guide",
      title: "City Sightseeing Guide",
      shortDescription: "Guided orientation across Moscow, Saint Petersburg, landmarks, historical squares, and local highlights.",
      description: "Explore major city attractions, iconic landmarks, viewpoints, and walkable districts with a dedicated local guide.",
      highlightsJson: JSON.stringify([
        "Moscow & Saint Petersburg sightseeing",
        "Major local attractions & landmarks",
        "Historical locations & viewpoints",
        "Flexible pacing for families & groups",
      ]),
      sortOrder: 1,
    },
    {
      slug: "historical-cultural-guide",
      title: "Historical & Cultural Guide",
      shortDescription: "In-depth visits to museums, palaces, monuments, architectural heritage, and cultural venues.",
      description: "Discover Russian history, art, and architecture with contextual explanations tailored to your interests.",
      highlightsJson: JSON.stringify([
        "Museums & gallery visits",
        "Historical monuments & palaces",
        "Architecture & cultural heritage",
        "Clear local history explanations",
      ]),
      sortOrder: 2,
    },
    {
      slug: "shopping-local-experience-guide",
      title: "Shopping & Local Experience Guide",
      shortDescription: "Accompanied exploration of shopping streets, local markets, commercial districts, and dining spots.",
      description: "Navigate local markets, souvenir districts, modern malls, food halls, and everyday cultural experiences comfortably.",
      highlightsJson: JSON.stringify([
        "Popular shopping districts & malls",
        "Traditional markets & souvenir areas",
        "Local food & café experiences",
        "Cultural activities & neighbourhoods",
      ]),
      sortOrder: 3,
    },
    {
      slug: "personal-travel-assistance",
      title: "Personal Travel Assistance",
      shortDescription: "On-ground accompaniment for navigating destinations, local surroundings, and language support where offered.",
      description: "Practical, non-emergency travel accompaniment to help visitors move around comfortably and coordinate local sightseeing arrangements.",
      highlightsJson: JSON.stringify([
        "Accompaniment during sightseeing",
        "Help navigating metro & tourist zones",
        "Orientation to local surroundings",
        "Language assistance where confirmed",
      ]),
      sortOrder: 4,
    },
    {
      slug: "customised-private-guide",
      title: "Customised Private Guide",
      shortDescription: "Tailored private itineraries for families, couples, business guests, or groups visiting Russia.",
      description: "Custom-designed daily routes built around your exact dates, interests, mobility preferences, and group size.",
      highlightsJson: JSON.stringify([
        "Personalised city routes",
        "Family & couple-friendly pacing",
        "Group sightseeing coordination",
        "Custom daily itineraries",
      ]),
      sortOrder: 5,
    },
  ];

  for (const s of services) {
    await prisma.guideService.upsert({
      where: { slug: s.slug },
      update: {},
      create: { ...s, isPrivateAvailable: true, isGroupAvailable: true, isVisible: true },
    });
  }

  // 2. Guide Languages (administrator toggles availability based on actual guides)
  const languages = [
    { code: "en", name: "English", nativeName: "English", isAvailable: true, sortOrder: 1 },
    { code: "hi", name: "Hindi", nativeName: "हिन्दी", isAvailable: true, sortOrder: 2 },
    { code: "ru", name: "Russian", nativeName: "Русский", isAvailable: true, sortOrder: 3 },
  ];

  for (const l of languages) {
    await prisma.guideLanguage.upsert({
      where: { code: l.code },
      update: {},
      create: l,
    });
  }

  // 3. Guide Durations (no fabricated fixed prices — all default to Request a Quote / hidden)
  const durations = [
    { slug: "2-hours", label: "2-hour assistance", durationHint: "Short landmark or neighbourhood walk", pricingType: "hourly", sortOrder: 1 },
    { slug: "3-hours", label: "3-hour assistance", durationHint: "Focused sightseeing or museum visit", pricingType: "hourly", sortOrder: 2 },
    { slug: "4-hours", label: "4-hour assistance", durationHint: "Extended city orientation", pricingType: "hourly", sortOrder: 3 },
    { slug: "half-day", label: "Half-day guide", durationHint: "Approx. morning or afternoon session", pricingType: "half_day", sortOrder: 4 },
    { slug: "full-day", label: "Full-day guide", durationHint: "Full sightseeing day schedule", pricingType: "full_day", sortOrder: 5 },
    { slug: "multiple-days", label: "Multiple-day guide", durationHint: "Dedicated support across several days", pricingType: "multi_day", sortOrder: 6 },
    { slug: "custom-duration", label: "Custom duration", durationHint: "Tell us your exact schedule", pricingType: "custom_quote", sortOrder: 7 },
  ];

  for (const d of durations) {
    await prisma.guideDuration.upsert({
      where: { slug: d.slug },
      update: {},
      create: { ...d, currency: "USD", showPricePublicly: false, isVisible: true },
    });
  }

  // 4. Demo Guide Profiles (clearly marked placeholder records so language availability matches real DB guides!)
  const profileCount = await prisma.guideProfile.count();
  if (profileCount === 0) {
    await prisma.guideProfile.createMany({
      data: [
        {
          name: "[Demo] Moscow Guide Pool",
          city: "Moscow",
          languagesJson: JSON.stringify(["English", "Hindi", "Russian"]),
          serviceTypesJson: JSON.stringify(["City Sightseeing Guide", "Historical & Cultural Guide", "Shopping & Local Experience Guide", "Personal Travel Assistance", "Customised Private Guide"]),
          isPrivate: true,
          isGroup: true,
          isActive: true,
          notes: "Demonstration record — replace with verified active guides and their confirmed languages before launch.",
        },
        {
          name: "[Demo] Saint Petersburg Guide Pool",
          city: "Saint Petersburg",
          languagesJson: JSON.stringify(["English", "Russian"]),
          serviceTypesJson: JSON.stringify(["City Sightseeing Guide", "Historical & Cultural Guide", "Customised Private Guide"]),
          isPrivate: true,
          isGroup: true,
          isActive: true,
          notes: "Demonstration record — update with confirmed local guides and exact language coverage.",
        },
      ],
    });
  }

  // 5. CMS Editable Page for /travel-in-russia/guide-support
  const existingPage = await prisma.page.findUnique({ where: { slug: "guide-support" } });
  if (!existingPage) {
    const page = await prisma.page.create({
      data: {
        slug: "guide-support",
        title: "Local Guide & Travel Assistance",
        subtitle: "Explore Russia with personalised local guide support — with or without a travel package.",
        status: "published",
        isSystem: true,
        publishedAt: new Date(),
        seoTitle: "Local Guide & Travel Assistance in Russia",
        seoDescription: "Request an English, Hindi, or Russian-speaking local guide in Moscow, Saint Petersburg, or other Russian cities — whether travelling on a package or already in Russia.",
      },
    });
    await prisma.pageSection.createMany({
      data: [
        {
          pageId: page.id,
          sectionType: "hero",
          title: "Explore Russia with a Local Guide",
          subtitle: "Already in Russia or planning your visit? Explore the country's cities, culture and attractions with personalised local guide assistance. Whether you need a guide for a few hours or your entire stay, we can help arrange the experience that suits your journey.",
          ctaLabel: "Request a Local Guide",
          ctaUrl: "#guide-booking-form",
          secondaryCtaLabel: "Browse Tour Packages",
          secondaryCtaUrl: "/travel-in-russia/packages",
          contentJson: JSON.stringify({
            eyebrow: "Local Guide & Travel Assistance",
            highlights: [
              "Available as a travel package add-on or standalone booking",
              "Ideal for tourists already in Moscow or Saint Petersburg",
              "Private, family, couple, and group guide arrangements",
            ],
          }),
          sortOrder: 1,
        },
        {
          pageId: page.id,
          sectionType: "rich_text",
          title: "Flexible Local Support for Independent & Package Travellers",
          subtitle: "About Our Guide Services",
          bodyHtml: "<p>Whether you have already booked one of our Russia travel packages or arrived independently and now want reliable local accompaniment, our team coordinates guide assistance tailored to your dates, preferred language, and sightseeing priorities.</p><p>Purchasing a travel package is <strong>never mandatory</strong> to request local guide assistance. Availability and quotation are confirmed directly based on your city, date, duration, and verified guide language coverage.</p>",
          sortOrder: 2,
        },
      ],
    });
  }

  // 6. Guide FAQs
  const guideFaqCount = await prisma.faq.count({ where: { category: "guide" } });
  if (guideFaqCount === 0) {
    await prisma.faq.createMany({
      data: [
        {
          category: "guide",
          question: "Can I book a local guide if I am already in Russia and did not buy a travel package?",
          answer: "Yes. Tourists who are already physically present in Russia can request an independent local guide for a few hours, a full day, or multiple days — without purchasing a travel package.",
          sortOrder: 1,
        },
        {
          category: "guide",
          question: "Which languages are available for guide assistance?",
          answer: "Only languages supported by currently active local guides are displayed on this page. Select your preferred languages in the form and our team will confirm live availability for your requested city and date.",
          sortOrder: 2,
        },
        {
          category: "guide",
          question: "How is guide pricing calculated?",
          answer: "Rates depend on the city, duration, group size, language, and itinerary requirements. Where indicative pricing is not published, our team sends a clear quotation before confirming any booking.",
          sortOrder: 3,
        },
        {
          category: "guide",
          question: "Do I need to upload my passport to request a local guide?",
          answer: "No. Do not upload passports or sensitive identity documents through this enquiry form. You may optionally attach a non-sensitive travel itinerary (PDF or image) if helpful.",
          sortOrder: 4,
        },
      ],
    });
  }

  // 7. Add Header Dropdown Link under "Travel in Russia" if missing
  const travelNav = await prisma.navigationItem.findFirst({
    where: { location: "header", url: "/travel-in-russia", parentId: null },
  });
  if (travelNav) {
    const existingChild = await prisma.navigationItem.findFirst({
      where: { location: "header", url: "/travel-in-russia/guide-support" },
    });
    if (!existingChild) {
      await prisma.navigationItem.createMany({
        data: [
          { location: "header", label: "Tour Packages", url: "/travel-in-russia/packages", parentId: travelNav.id, sortOrder: 1 },
          { location: "header", label: "Local Guide & Assistance", url: "/travel-in-russia/guide-support", parentId: travelNav.id, sortOrder: 2 },
        ],
      });
    }
  }

  const footerGuide = await prisma.navigationItem.findFirst({
    where: { location: "footer_business", url: "/travel-in-russia/guide-support" },
  });
  if (!footerGuide) {
    await prisma.navigationItem.create({
      data: { location: "footer_business", label: "Local Guide Assistance", url: "/travel-in-russia/guide-support", sortOrder: 7 },
    });
  }

  console.log("Local Guide & Travel Assistance seed completed.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

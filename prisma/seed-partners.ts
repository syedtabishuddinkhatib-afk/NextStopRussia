import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Partners & Brands showcase...");

  // Clearly marked placeholder entry — never fabricate real company partnerships
  await prisma.partner.upsert({
    where: { slug: "demo-partner-placeholder" },
    update: {},
    create: {
      slug: "demo-partner-placeholder",
      name: "[Placeholder] Add Verified Partner or Brand",
      partnerType: "partner",
      businessVertical: "all",
      country: "India / Russia",
      shortDescription:
        "Replace this placeholder in Admin Panel → Partners & Brands with verified companies, brands, manufacturers, or institutions you work with.",
      isFeatured: true,
      isVisible: true,
      sortOrder: 1,
    },
  });

  // Add a visible, reorderable "partners_showcase" section to the Homepage if missing
  const home = await prisma.page.findFirst({ where: { isHomepage: true } });
  if (home) {
    const existing = await prisma.pageSection.findFirst({
      where: { pageId: home.id, sectionType: "partners_showcase" },
    });
    if (!existing) {
      await prisma.pageSection.create({
        data: {
          pageId: home.id,
          sectionType: "partners_showcase",
          title: "Companies, Brands & Partners",
          subtitle: "Selected verified organisations, brands, and institutions we collaborate with. Manage entries directly from the Admin Panel.",
          ctaLabel: "View All Partners",
          ctaUrl: "/partners",
          sortOrder: 7,
          isVisible: true,
        },
      });
    }
  }

  // Add footer link if missing
  const footerLink = await prisma.navigationItem.findFirst({
    where: { location: "footer_company", url: "/partners" },
  });
  if (!footerLink) {
    await prisma.navigationItem.create({
      data: {
        location: "footer_company",
        label: "Partners & Brands",
        url: "/partners",
        sortOrder: 2,
      },
    });
  }

  console.log("Partners & Brands seed completed.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

"use client";
import { AdminResourceManager } from "@/components/admin/AdminResourceManager";
import { PARTNER_TYPES, PARTNER_VERTICALS } from "@/lib/constants";

export default function PartnersAdminPage() {
  return (
    <AdminResourceManager
      entity="partners"
      title="Companies, Brands & Partners"
      description="Showcase verified companies, brands, manufacturers, and institutions you work with or partner with across the homepage, About Us, and /partners."
      columns={[
        { key: "name", label: "Company / Brand Name" },
        { key: "partnerType", label: "Type" },
        { key: "businessVertical", label: "Vertical" },
        { key: "country", label: "Country" },
        { key: "isFeatured", label: "Featured", format: (r) => (r.isFeatured ? "Yes" : "No") },
        { key: "isVisible", label: "Visible", format: (r) => (r.isVisible ? "Yes" : "Hidden") },
      ]}
      fields={[
        { key: "name", label: "Company / Brand Name", type: "text", required: true },
        { key: "slug", label: "URL Slug (auto if blank)", type: "text" },
        {
          key: "partnerType",
          label: "Relationship Type",
          type: "select",
          defaultValue: "partner",
          options: PARTNER_TYPES.map((t) => ({ value: t.value, label: t.label })),
        },
        {
          key: "businessVertical",
          label: "Business Vertical",
          type: "select",
          defaultValue: "all",
          options: PARTNER_VERTICALS.map((v) => ({ value: v.value, label: v.label })),
        },
        { key: "country", label: "Country / Region", type: "text", placeholder: "e.g., India, Russia" },
        { key: "websiteUrl", label: "Official Website URL (optional)", type: "text", placeholder: "https://..." },
        { key: "logoUrl", label: "Company / Brand Logo", type: "image", colSpan2: true },
        { key: "shortDescription", label: "Short Description (verified info only)", type: "textarea" },
        { key: "sortOrder", label: "Sort Order", type: "number", defaultValue: 0 },
        { key: "isFeatured", label: "Feature on Homepage", type: "checkbox", defaultValue: true },
        { key: "isVisible", label: "Visible on Website", type: "checkbox", defaultValue: true },
      ]}
    />
  );
}

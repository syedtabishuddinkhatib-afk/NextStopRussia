"use client";
import { AdminResourceManager } from "@/components/admin/AdminResourceManager";

export default function UniversitiesAdminPage() {
  return (
    <AdminResourceManager
      entity="universities"
      title="Universities"
      description="Manage Russian universities, logos, campus photos, admission guides, and featured homepage placement."
      columns={[
        { key: "name", label: "University Name" },
        { key: "city", label: "City" },
        { key: "status", label: "Status" },
        { key: "isFeatured", label: "Featured", format: (r) => (r.isFeatured ? "Yes" : "No") },
        { key: "_count", label: "Courses", format: (r) => String((r._count as { courses?: number })?.courses ?? 0) },
      ]}
      fields={[
        { key: "name", label: "University Name", type: "text", required: true },
        { key: "slug", label: "URL Slug (auto if blank)", type: "text" },
        { key: "city", label: "City", type: "text", required: true, defaultValue: "Moscow" },
        { key: "country", label: "Country", type: "text", defaultValue: "Russia" },
        { key: "logoUrl", label: "University Logo", type: "image" },
        { key: "coverImageUrl", label: "Campus / Cover Photo", type: "image" },
        { key: "shortDescription", label: "Short Summary", type: "textarea", required: true },
        { key: "description", label: "Full Profile Description", type: "textarea" },
        { key: "admissionRequirements", label: "Admission Requirements", type: "textarea" },
        { key: "applicationProcess", label: "Application Process", type: "textarea" },
        { key: "eligibility", label: "Eligibility Guidance", type: "textarea" },
        { key: "documentationGuide", label: "Documentation Guide", type: "textarea" },
        { key: "visaGuide", label: "Visa Guidance", type: "textarea" },
        { key: "accommodationGuide", label: "Accommodation Assistance", type: "textarea" },
        { key: "preDepartureGuide", label: "Pre-Departure Guidance", type: "textarea" },
        { key: "supportServices", label: "Student Support Services", type: "textarea" },
        { key: "status", label: "Status", type: "select", defaultValue: "published", options: [{ value: "published", label: "Published" }, { value: "draft", label: "Draft" }, { value: "archived", label: "Archived" }] },
        { key: "sortOrder", label: "Sort Order", type: "number", defaultValue: 0 },
        { key: "isFeatured", label: "Feature on Homepage", type: "checkbox" },
        { key: "seoTitle", label: "SEO Title", type: "text" },
        { key: "seoDescription", label: "SEO Description", type: "text" },
      ]}
    />
  );
}

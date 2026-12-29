"use client";
import { AdminResourceManager } from "@/components/admin/AdminResourceManager";

export default function WorkforceAdminPage() {
  return (
    <AdminResourceManager
      entity="workforce"
      title="Workforce Categories"
      description="Add and update construction trades and future manpower categories supplied from India to Russia."
      columns={[
        { key: "title", label: "Job Category" },
        { key: "sector", label: "Sector" },
        { key: "availabilityNote", label: "Availability" },
        { key: "status", label: "Status" },
      ]}
      fields={[
        { key: "title", label: "Category Title", type: "text", required: true },
        { key: "slug", label: "URL Slug (auto if blank)", type: "text" },
        { key: "sector", label: "Sector", type: "text", defaultValue: "Construction" },
        { key: "availabilityNote", label: "Indicative Availability", type: "text" },
        { key: "coverImageUrl", label: "Photograph", type: "image", colSpan2: true },
        { key: "shortDescription", label: "Short Summary", type: "textarea", required: true },
        { key: "description", label: "Job Description", type: "textarea" },
        { key: "skillsJson", label: "Skills JSON ([\"Skill 1\",\"Skill 2\"])", type: "json", defaultValue: "[]" },
        { key: "experienceRequirements", label: "Experience Requirements", type: "textarea" },
        { key: "status", label: "Status", type: "select", defaultValue: "published", options: [{ value: "published", label: "Published" }, { value: "draft", label: "Draft" }] },
        { key: "sortOrder", label: "Sort Order", type: "number", defaultValue: 0 },
        { key: "isFeatured", label: "Featured", type: "checkbox" },
      ]}
    />
  );
}

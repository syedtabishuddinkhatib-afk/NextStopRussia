"use client";
import { AdminResourceManager } from "@/components/admin/AdminResourceManager";

export default function DestinationsAdminPage() {
  return (
    <AdminResourceManager
      entity="destinations"
      title="Travel Destinations"
      description="Manage Moscow, Saint Petersburg, and additional Russian travel destinations."
      columns={[
        { key: "name", label: "Destination" },
        { key: "region", label: "Region" },
        { key: "bestSeason", label: "Best Season" },
        { key: "_count", label: "Packages", format: (r) => String((r._count as { packages?: number })?.packages ?? 0) },
        { key: "isVisible", label: "Visible", format: (r) => (r.isVisible ? "Yes" : "Hidden") },
      ]}
      fields={[
        { key: "name", label: "Destination Name", type: "text", required: true },
        { key: "slug", label: "URL Slug (auto if blank)", type: "text" },
        { key: "region", label: "Region", type: "text" },
        { key: "bestSeason", label: "Best Season", type: "text" },
        { key: "coverImageUrl", label: "Cover Photograph", type: "image", colSpan2: true },
        { key: "shortDescription", label: "Short Summary", type: "textarea", required: true },
        { key: "description", label: "Destination Guide", type: "textarea" },
        { key: "highlightsJson", label: "Highlights (JSON array of strings)", type: "json", defaultValue: "[]" },
        { key: "sortOrder", label: "Sort Order", type: "number", defaultValue: 0 },
        { key: "isVisible", label: "Published / Visible", type: "checkbox", defaultValue: true },
      ]}
    />
  );
}

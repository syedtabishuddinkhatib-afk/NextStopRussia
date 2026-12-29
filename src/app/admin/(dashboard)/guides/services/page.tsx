"use client";
import { AdminResourceManager } from "@/components/admin/AdminResourceManager";

export default function GuideServicesAdminPage() {
  return (
    <AdminResourceManager
      entity="guide-services"
      title="Local Guide Service Categories"
      description="Add, edit, enable/disable, or upload photos for local guide service categories shown on /travel-in-russia/guide-support."
      columns={[
        { key: "title", label: "Service Category" },
        { key: "isPrivateAvailable", label: "Private", format: (r) => (r.isPrivateAvailable ? "Yes" : "No") },
        { key: "isGroupAvailable", label: "Group", format: (r) => (r.isGroupAvailable ? "Yes" : "No") },
        { key: "sortOrder", label: "Order" },
        { key: "isVisible", label: "Visible", format: (r) => (r.isVisible ? "Yes" : "Hidden") },
      ]}
      fields={[
        { key: "title", label: "Service Title", type: "text", required: true },
        { key: "slug", label: "URL Slug (auto if blank)", type: "text" },
        { key: "coverImageUrl", label: "Photograph", type: "image", colSpan2: true },
        { key: "shortDescription", label: "Short Summary", type: "textarea", required: true },
        { key: "description", label: "Full Description", type: "textarea" },
        { key: "highlightsJson", label: "Highlights JSON ([\"Point 1\",\"Point 2\"])", type: "json", defaultValue: "[]" },
        { key: "sortOrder", label: "Sort Order", type: "number", defaultValue: 0 },
        { key: "isPrivateAvailable", label: "Available for Private Tours", type: "checkbox", defaultValue: true },
        { key: "isGroupAvailable", label: "Available for Group Tours", type: "checkbox", defaultValue: true },
        { key: "isVisible", label: "Visible on Website", type: "checkbox", defaultValue: true },
      ]}
    />
  );
}

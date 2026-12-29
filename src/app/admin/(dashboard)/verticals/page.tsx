"use client";
import { AdminResourceManager } from "@/components/admin/AdminResourceManager";

export default function VerticalsAdminPage() {
  return (
    <AdminResourceManager
      entity="verticals"
      title="Business Verticals"
      description="Manage the six corporate service cards displayed on the homepage and vertical directories."
      columns={[
        { key: "name", label: "Vertical Name" },
        { key: "routePath", label: "Page Path" },
        { key: "sortOrder", label: "Order" },
        { key: "isVisible", label: "Visible", format: (r) => (r.isVisible ? "Yes" : "Hidden") },
      ]}
      fields={[
        { key: "name", label: "Vertical Title", type: "text", required: true },
        { key: "routePath", label: "Route Path", type: "text", required: true },
        { key: "icon", label: "Icon Name (Lucide)", type: "text", defaultValue: "Globe" },
        { key: "accentColor", label: "Card Colour Hex", type: "text", defaultValue: "#0F2744" },
        { key: "coverImageUrl", label: "Cover Image (optional)", type: "image", colSpan2: true },
        { key: "shortDescription", label: "Short Card Description", type: "textarea", required: true },
        { key: "description", label: "Full Description", type: "textarea" },
        { key: "enquiryCategory", label: "Linked Enquiry Category", type: "text", defaultValue: "general" },
        { key: "sortOrder", label: "Sort Order", type: "number", defaultValue: 0 },
        { key: "isVisible", label: "Visible on Website", type: "checkbox", defaultValue: true },
      ]}
    />
  );
}

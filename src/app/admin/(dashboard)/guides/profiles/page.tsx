"use client";
import { AdminResourceManager } from "@/components/admin/AdminResourceManager";

export default function GuideProfilesAdminPage() {
  return (
    <AdminResourceManager
      entity="guide-profiles"
      title="Guide Profiles (Availability & Languages)"
      description="Maintain active guides, cities covered, and verified spoken languages. Only languages supported by active guides appear publicly."
      columns={[
        { key: "name", label: "Guide / Pool Name" },
        { key: "city", label: "City" },
        { key: "languagesJson", label: "Languages" },
        { key: "isActive", label: "Active", format: (r) => (r.isActive ? "Active" : "Inactive") },
      ]}
      fields={[
        { key: "name", label: "Guide Name or Regional Pool", type: "text", required: true },
        { key: "city", label: "City", type: "text", required: true, defaultValue: "Moscow" },
        { key: "languagesJson", label: "Supported Languages JSON ([\"English\",\"Hindi\"])", type: "json", defaultValue: "[\"English\"]" },
        { key: "serviceTypesJson", label: "Supported Services JSON (optional)", type: "json", defaultValue: "[]" },
        { key: "notes", label: "Internal Admin Notes", type: "textarea" },
        { key: "isPrivate", label: "Supports Private Tours", type: "checkbox", defaultValue: true },
        { key: "isGroup", label: "Supports Group Tours", type: "checkbox", defaultValue: true },
        { key: "isActive", label: "Active (counts toward public availability)", type: "checkbox", defaultValue: true },
      ]}
    />
  );
}

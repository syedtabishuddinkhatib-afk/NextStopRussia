"use client";
import { AdminResourceManager } from "@/components/admin/AdminResourceManager";

export default function GuideLanguagesAdminPage() {
  return (
    <AdminResourceManager
      entity="guide-languages"
      title="Guide Languages"
      description="Configure guide languages. A language is only advertised publicly when marked Available AND backed by at least one active Guide Profile."
      columns={[
        { key: "name", label: "Language" },
        { key: "nativeName", label: "Native Name" },
        { key: "code", label: "Code" },
        { key: "activeGuideCount", label: "Active Guides", format: (r) => String(r.activeGuideCount ?? 0) },
        { key: "isAvailable", label: "Enabled", format: (r) => (r.isAvailable ? "Yes" : "No") },
      ]}
      fields={[
        { key: "name", label: "Language Name", type: "text", required: true },
        { key: "code", label: "Language Code (e.g., en, hi, ru)", type: "text", required: true },
        { key: "nativeName", label: "Native Name (e.g., हिन्दी)", type: "text" },
        { key: "sortOrder", label: "Sort Order", type: "number", defaultValue: 0 },
        { key: "isAvailable", label: "Available (only enable when supported by an active guide)", type: "checkbox", defaultValue: false },
      ]}
    />
  );
}

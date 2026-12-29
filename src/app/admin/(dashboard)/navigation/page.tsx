"use client";
import { AdminResourceManager } from "@/components/admin/AdminResourceManager";

export default function NavigationAdminPage() {
  return (
    <AdminResourceManager
      entity="navigation"
      title="Navigation & Footer Menus"
      description="Modify header links, dropdowns, and footer navigation columns without editing source code."
      columns={[
        { key: "location", label: "Menu Area" },
        { key: "label", label: "Label" },
        { key: "url", label: "URL" },
        { key: "sortOrder", label: "Order" },
        { key: "isVisible", label: "Visible", format: (r) => (r.isVisible ? "Yes" : "Hidden") },
      ]}
      fields={[
        { key: "location", label: "Location", type: "select", defaultValue: "header", options: [{ value: "header", label: "Header Navigation" }, { value: "footer_business", label: "Footer — Business Links" }, { value: "footer_company", label: "Footer — Company Links" }, { value: "footer_legal", label: "Footer — Legal Links" }] },
        { key: "sortOrder", label: "Sort Order", type: "number", defaultValue: 0 },
        { key: "label", label: "Link Label", type: "text", required: true },
        { key: "url", label: "URL Path (e.g., /about)", type: "text", required: true },
        { key: "openInNewTab", label: "Open in new tab", type: "checkbox" },
        { key: "isVisible", label: "Visible", type: "checkbox", defaultValue: true },
      ]}
    />
  );
}

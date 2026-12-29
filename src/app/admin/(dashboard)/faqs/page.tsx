"use client";
import { AdminResourceManager } from "@/components/admin/AdminResourceManager";

export default function FaqsAdminPage() {
  return (
    <AdminResourceManager
      entity="faqs"
      title="FAQs"
      description="Manage frequently asked questions grouped by business vertical."
      columns={[
        { key: "category", label: "Category" },
        { key: "question", label: "Question" },
        { key: "sortOrder", label: "Order" },
        { key: "isVisible", label: "Visible", format: (r) => (r.isVisible ? "Yes" : "Hidden") },
      ]}
      fields={[
        { key: "category", label: "Business Category", type: "select", defaultValue: "general", options: ["general", "education", "travel", "workforce", "pharma", "ayurvedic", "veterinary"].map((x) => ({ value: x, label: x === "ayurvedic" ? "Herbals(Ayurvedic)" : x })) },
        { key: "sortOrder", label: "Sort Order", type: "number", defaultValue: 0 },
        { key: "question", label: "Question", type: "text", required: true, colSpan2: true },
        { key: "answer", label: "Answer", type: "textarea", required: true },
        { key: "isVisible", label: "Published / Visible", type: "checkbox", defaultValue: true },
      ]}
    />
  );
}

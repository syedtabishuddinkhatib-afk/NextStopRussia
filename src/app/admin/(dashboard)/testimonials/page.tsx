"use client";
import { AdminResourceManager } from "@/components/admin/AdminResourceManager";

export default function TestimonialsAdminPage() {
  return (
    <AdminResourceManager
      entity="testimonials"
      title="Testimonials"
      description="Publish only genuine, verified client or institutional testimonials."
      columns={[
        { key: "authorName", label: "Author" },
        { key: "company", label: "Organisation" },
        { key: "category", label: "Category" },
        { key: "isVisible", label: "Visible", format: (r) => (r.isVisible ? "Yes" : "Hidden") },
      ]}
      fields={[
        { key: "authorName", label: "Author Name", type: "text", required: true },
        { key: "authorRole", label: "Role / Title", type: "text" },
        { key: "company", label: "Organisation", type: "text" },
        { key: "category", label: "Category", type: "text", defaultValue: "general" },
        { key: "quote", label: "Quote", type: "textarea", required: true },
        { key: "sortOrder", label: "Sort Order", type: "number", defaultValue: 0 },
        { key: "isVisible", label: "Visible on Website", type: "checkbox", defaultValue: true },
      ]}
    />
  );
}

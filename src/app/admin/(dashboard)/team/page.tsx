"use client";
import { AdminResourceManager } from "@/components/admin/AdminResourceManager";

export default function TeamAdminPage() {
  return (
    <AdminResourceManager
      entity="team"
      title="Team & Leadership Profiles"
      description="Manage management and team profiles displayed on the dynamic About Us page."
      columns={[
        { key: "name", label: "Name" },
        { key: "role", label: "Role" },
        { key: "department", label: "Department" },
        { key: "isVisible", label: "Visible", format: (r) => (r.isVisible ? "Yes" : "Hidden") },
      ]}
      fields={[
        { key: "name", label: "Full Name", type: "text", required: true },
        { key: "role", label: "Role / Position", type: "text", required: true },
        { key: "department", label: "Department", type: "text" },
        { key: "sortOrder", label: "Sort Order", type: "number", defaultValue: 0 },
        { key: "photoUrl", label: "Profile Photograph", type: "image", colSpan2: true },
        { key: "bio", label: "Short Biography", type: "textarea" },
        { key: "isVisible", label: "Visible on About Us", type: "checkbox", defaultValue: true },
      ]}
    />
  );
}

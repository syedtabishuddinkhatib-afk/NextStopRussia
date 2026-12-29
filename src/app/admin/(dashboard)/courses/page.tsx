"use client";
import { AdminResourceManager } from "@/components/admin/AdminResourceManager";

export default function CoursesAdminPage() {
  return (
    <AdminResourceManager
      entity="courses"
      title="Courses & Programmes"
      description="Add multiple degree programmes under any listed university."
      relationFetch={{ entity: "universities", fieldKey: "universityId", labelKey: "name" }}
      columns={[
        { key: "name", label: "Course Name" },
        { key: "university", label: "University", format: (r) => String((r.university as { name?: string })?.name ?? "—") },
        { key: "degreeLevel", label: "Degree" },
        { key: "duration", label: "Duration" },
        { key: "status", label: "Status" },
      ]}
      fields={[
        { key: "universityId", label: "University", type: "select", required: true },
        { key: "name", label: "Course Name", type: "text", required: true },
        { key: "slug", label: "URL Slug (auto if blank)", type: "text" },
        { key: "degreeLevel", label: "Degree Level", type: "select", defaultValue: "Bachelor", options: ["Bachelor", "Master", "Specialist", "Doctorate", "Preparatory"].map((x) => ({ value: x, label: x })) },
        { key: "fieldOfStudy", label: "Field of Study", type: "text" },
        { key: "duration", label: "Duration", type: "text" },
        { key: "languageOfInstruction", label: "Language of Instruction", type: "text" },
        { key: "intakeInfo", label: "Intake Information", type: "text" },
        { key: "description", label: "Course Description", type: "textarea", required: true },
        { key: "requirements", label: "Course Requirements", type: "textarea" },
        { key: "status", label: "Status", type: "select", defaultValue: "published", options: [{ value: "published", label: "Published" }, { value: "draft", label: "Draft" }] },
        { key: "isFeatured", label: "Featured Course", type: "checkbox" },
      ]}
    />
  );
}

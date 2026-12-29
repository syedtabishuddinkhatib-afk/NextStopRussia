"use client";
import { AdminResourceManager } from "@/components/admin/AdminResourceManager";

export default function NewsAdminPage() {
  return (
    <AdminResourceManager
      entity="posts"
      title="News, Blog & Announcements"
      description="Publish admission notices, travel updates, industry news, and corporate announcements."
      columns={[
        { key: "title", label: "Title" },
        { key: "category", label: "Category" },
        { key: "status", label: "Status" },
        { key: "authorName", label: "Author" },
      ]}
      fields={[
        { key: "title", label: "Article Title", type: "text", required: true },
        { key: "slug", label: "URL Slug (auto if blank)", type: "text" },
        { key: "category", label: "Category", type: "select", defaultValue: "company-news", options: ["company-news", "education", "admissions", "travel", "workforce", "pharma", "business"].map((x) => ({ value: x, label: x })) },
        { key: "status", label: "Status", type: "select", defaultValue: "draft", options: [{ value: "draft", label: "Draft" }, { value: "published", label: "Published" }, { value: "archived", label: "Archived" }] },
        { key: "authorName", label: "Author", type: "text" },
        { key: "coverImageUrl", label: "Main Image", type: "image" },
        { key: "excerpt", label: "Short Excerpt", type: "textarea", required: true },
        { key: "contentHtml", label: "Article Content (safe HTML / paragraphs)", type: "textarea", required: true },
        { key: "seoTitle", label: "SEO Title", type: "text" },
        { key: "seoDescription", label: "SEO Meta Description", type: "text" },
      ]}
    />
  );
}

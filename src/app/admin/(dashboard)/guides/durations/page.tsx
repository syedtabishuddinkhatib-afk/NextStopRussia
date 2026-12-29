"use client";
import { AdminResourceManager } from "@/components/admin/AdminResourceManager";

export default function GuideDurationsAdminPage() {
  return (
    <AdminResourceManager
      entity="guide-durations"
      title="Guide Durations & Pricing"
      description="Configure session durations, pricing modes, currency, and whether pricing is displayed publicly or provided on request."
      columns={[
        { key: "label", label: "Duration Option" },
        { key: "pricingType", label: "Pricing Type" },
        { key: "price", label: "Price", format: (r) => (r.price != null && r.price !== "" ? `${r.currency} ${r.price}` : "On request") },
        { key: "showPricePublicly", label: "Public Price", format: (r) => (r.showPricePublicly ? "Shown" : "Hidden") },
        { key: "isVisible", label: "Visible", format: (r) => (r.isVisible ? "Yes" : "Hidden") },
      ]}
      fields={[
        { key: "label", label: "Duration Label", type: "text", required: true, placeholder: "e.g., 4-hour assistance" },
        { key: "slug", label: "Slug (auto if blank)", type: "text" },
        { key: "durationHint", label: "Short Description / Hint", type: "text", colSpan2: true },
        {
          key: "pricingType",
          label: "Pricing Type",
          type: "select",
          defaultValue: "custom_quote",
          options: [
            { value: "hourly", label: "Hourly pricing" },
            { value: "half_day", label: "Half-day pricing" },
            { value: "full_day", label: "Full-day pricing" },
            { value: "multi_day", label: "Multi-day pricing" },
            { value: "custom_quote", label: "Custom quotation" },
          ],
        },
        { key: "currency", label: "Currency", type: "text", defaultValue: "USD" },
        { key: "price", label: "Indicative Price (optional)", type: "number" },
        { key: "sortOrder", label: "Sort Order", type: "number", defaultValue: 0 },
        { key: "showPricePublicly", label: "Display price publicly (uncheck for Request a Quote)", type: "checkbox", defaultValue: false },
        { key: "isVisible", label: "Visible on Website", type: "checkbox", defaultValue: true },
      ]}
    />
  );
}

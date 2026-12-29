"use client";
import { AdminResourceManager } from "@/components/admin/AdminResourceManager";

export default function TravelPackagesAdminPage() {
  return (
    <AdminResourceManager
      entity="travel-packages"
      title="Travel Packages"
      description="Create unlimited Russia tour packages with daily itineraries, inclusions, exclusions, indicative pricing or Request a Quote."
      relationFetch={{ entity: "destinations", fieldKey: "destinationId", labelKey: "name" }}
      columns={[
        { key: "title", label: "Package Title" },
        { key: "packageType", label: "Type" },
        { key: "durationText", label: "Duration" },
        { key: "status", label: "Status" },
        { key: "isFeatured", label: "Featured", format: (r) => (r.isFeatured ? "Yes" : "No") },
      ]}
      fields={[
        { key: "title", label: "Package Title", type: "text", required: true },
        { key: "slug", label: "URL Slug (auto if blank)", type: "text" },
        { key: "destinationId", label: "Primary Destination", type: "select" },
        { key: "packageType", label: "Package Type", type: "select", defaultValue: "combined", options: [{ value: "moscow", label: "Moscow" }, { value: "saint-petersburg", label: "Saint Petersburg" }, { value: "combined", label: "Combined Moscow & St. Petersburg" }, { value: "custom", label: "Customised" }, { value: "other", label: "Other Destination" }] },
        { key: "durationText", label: "Duration (e.g., 7 Days / 6 Nights)", type: "text", required: true },
        { key: "pricingMode", label: "Pricing Display", type: "select", defaultValue: "quote", options: [{ value: "quote", label: "Request a Quote" }, { value: "indicative", label: "Indicative Price" }] },
        { key: "indicativePrice", label: "Indicative Price (optional)", type: "number" },
        { key: "currency", label: "Currency", type: "text", defaultValue: "USD" },
        { key: "coverImageUrl", label: "Cover Photograph", type: "image", colSpan2: true },
        { key: "shortDescription", label: "Short Summary", type: "textarea", required: true },
        { key: "description", label: "Full Package Description", type: "textarea" },
        { key: "itineraryJson", label: "Daily Itinerary JSON ([{\"day\":1,\"title\":\"...\",\"description\":\"...\"}])", type: "json", defaultValue: "[]" },
        { key: "inclusionsJson", label: "Inclusions JSON ([\"...\"] )", type: "json", defaultValue: "[]" },
        { key: "exclusionsJson", label: "Exclusions JSON ([\"...\"] )", type: "json", defaultValue: "[]" },
        { key: "optionalActivitiesJson", label: "Optional Activities JSON ([\"...\"] )", type: "json", defaultValue: "[]" },
        { key: "accommodationInfo", label: "Accommodation Details", type: "text" },
        { key: "transportInfo", label: "Transportation Details", type: "text" },
        { key: "seasonalInfo", label: "Seasonal Information", type: "text", colSpan2: true },
        {
          key: "guideServiceMode",
          label: "Local Guide Service Option",
          type: "select",
          defaultValue: "separate_quote",
          options: [
            { value: "included", label: "Included in the package" },
            { value: "optional_paid", label: "Available as an optional paid add-on" },
            { value: "separate_quote", label: "Available only via separate quotation" },
            { value: "unavailable", label: "Not available for this package" },
          ],
        },
        { key: "guideServiceNote", label: "Local Guide Note (optional)", type: "text", placeholder: "e.g., Hindi/English guide on request" },
        { key: "status", label: "Status", type: "select", defaultValue: "active", options: [{ value: "active", label: "Active (Published)" }, { value: "unavailable", label: "Unavailable" }, { value: "draft", label: "Draft (Hidden)" }] },
        { key: "sortOrder", label: "Sort Order", type: "number", defaultValue: 0 },
        { key: "isFeatured", label: "Feature on Homepage", type: "checkbox" },
      ]}
    />
  );
}

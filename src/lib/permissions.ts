export const PERMISSIONS = {
  VIEW_DASHBOARD: "view_dashboard",
  MANAGE_BRANDING: "manage_branding",
  MANAGE_PAGES: "manage_pages",
  MANAGE_CATALOGS: "manage_catalogs",
  MANAGE_MEDIA: "manage_media",
  MANAGE_BLOG: "manage_blog",
  MANAGE_ENQUIRIES: "manage_enquiries",
  MANAGE_NAVIGATION: "manage_navigation",
  MANAGE_SETTINGS: "manage_settings",
  MANAGE_USERS: "manage_users",
  VIEW_AUDIT_LOGS: "view_audit_logs",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ALL_PERMISSIONS: Permission[] = Object.values(PERMISSIONS);

export const PERMISSION_LABELS: Record<Permission, string> = {
  view_dashboard: "View Dashboard",
  manage_branding: "Manage Branding & Company Identity",
  manage_pages: "Manage Pages, Sections & About Us",
  manage_catalogs: "Manage Universities, Packages, Workforce & Products",
  manage_media: "Manage Media Library",
  manage_blog: "Manage News, Blog & Announcements",
  manage_enquiries: "View, Assign, Update & Export Enquiries",
  manage_navigation: "Manage Navigation & Footer",
  manage_settings: "Manage Site Settings & Email Routing",
  manage_users: "Manage Users & Roles",
  view_audit_logs: "View Activity & Audit Logs",
};

export function hasPermission(userPermissions: string[], required: Permission | "*"): boolean {
  if (required === "*") return true;
  if (userPermissions.includes("*")) return true;
  return userPermissions.includes(required);
}

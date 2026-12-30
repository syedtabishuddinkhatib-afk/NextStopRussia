import { handleSettingsGet, handleSettingsPut } from "@/lib/admin-settings-handler";

export async function GET(req: Request) {
  return handleSettingsGet(req);
}

export async function PUT(req: Request) {
  return handleSettingsPut(req);
}

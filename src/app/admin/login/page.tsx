import { redirect } from "next/navigation";
import Link from "next/link";
import { getBranding } from "@/lib/data";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "@/components/admin/LoginForm";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect(user.mustChangePassword ? "/admin/change-password" : "/admin");
  }
  const branding = await getBranding();

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="text-center mb-7">
          {branding.darkLogoUrl || branding.primaryLogoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={branding.darkLogoUrl || branding.primaryLogoUrl || ""}
              alt={branding.publicBrandName}
              className="mx-auto h-10 w-auto object-contain mb-3"
            />
          ) : (
            <div
              className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl text-base font-bold text-white"
              style={{ backgroundColor: branding.primaryColor }}
            >
              {branding.shortBrandName.slice(0, 3).toUpperCase()}
            </div>
          )}
          <h1 className="text-xl font-bold text-slate-900">{branding.publicBrandName}</h1>
          <p className="mt-1 text-xs text-slate-500">Secure Administration &amp; CMS Portal</p>
        </div>

        <LoginForm primaryColor={branding.primaryColor} />

        <div className="mt-6 pt-5 border-t border-slate-100 text-center">
          <Link href="/" className="text-xs text-slate-500 hover:text-slate-900">
            ← Return to public website
          </Link>
        </div>
      </div>
    </div>
  );
}

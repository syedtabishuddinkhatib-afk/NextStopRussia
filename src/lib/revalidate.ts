import { revalidatePath } from "next/cache";

export function revalidatePublicSite(extraPaths: string[] = []) {
  try {
    revalidatePath("/", "layout");
    const paths = [
      "/",
      "/about",
      "/partners",
      "/contact",
      "/study-in-russia",
      "/study-in-russia/universities",
      "/travel-in-russia",
      "/travel-in-russia/packages",
      "/travel-in-russia/guide-support",
      "/workforce-solutions",
      "/pharmaceutical-business",
      "/pharmaceutical-business/consultancy",
      "/pharmaceutical-business/products",
      "/ayurvedic-products",
      "/veterinary-medicines",
      "/news",
      "/sitemap.xml",
      ...extraPaths,
    ];
    for (const p of paths) {
      revalidatePath(p);
    }
  } catch {
    // Non-request context fallback
  }
}

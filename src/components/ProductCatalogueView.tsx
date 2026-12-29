import Link from "next/link";
import { Package, Search, ShieldAlert } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PRODUCT_DOMAIN_META, type ProductDomain } from "@/lib/constants";
import { Breadcrumbs } from "./Breadcrumbs";

export async function ProductCatalogueView({
  domain,
  searchParams,
  heading,
  subheading,
  breadcrumbs,
}: {
  domain: ProductDomain;
  searchParams: { q?: string; category?: string; page?: string };
  heading: string;
  subheading: string;
  breadcrumbs: Array<{ label: string; href?: string }>;
}) {
  const meta = PRODUCT_DOMAIN_META[domain];
  const q = searchParams.q?.trim() || "";
  const categorySlug = searchParams.category?.trim() || "";
  const page = Math.max(1, Number(searchParams.page || 1));
  const pageSize = 12;

  const categories = await prisma.productCategory.findMany({
    where: { domain, isVisible: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: { where: { status: "published" } } } } },
  });

  const selectedCat = categorySlug ? categories.find((c) => c.slug === categorySlug) : null;

  const where = {
    domain,
    status: "published",
    ...(selectedCat ? { categoryId: selectedCat.id } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q } },
            { brandName: { contains: q } },
            { genericName: { contains: q } },
            { shortDescription: { contains: q } },
          ],
        }
      : {}),
  };

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: { category: true },
      orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }, { name: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.product.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <>
      <section className="brand-bg text-white py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={breadcrumbs} light />
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{heading}</h1>
          <p className="mt-3 max-w-3xl text-sm sm:text-base text-slate-200">{subheading}</p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs leading-relaxed text-amber-900">
          <ShieldAlert className="h-4 w-4 mt-0.5 shrink-0 text-amber-700" />
          <span>{meta.disclaimer}</span>
        </div>

        {/* Search & Filter Bar */}
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <form method="GET" action={meta.basePath} className="flex flex-1 max-w-lg gap-2">
            {categorySlug && <input type="hidden" name="category" value={categorySlug} />}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="search"
                name="q"
                defaultValue={q}
                placeholder={`Search ${meta.label.toLowerCase()}...`}
                className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:border-slate-600 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="brand-bg rounded-lg px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
            >
              Search
            </button>
          </form>

          <div className="flex flex-wrap gap-2">
            <Link
              href={meta.basePath}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                !categorySlug ? "brand-bg border-transparent text-white" : "border-slate-300 text-slate-700 hover:bg-slate-50"
              }`}
            >
              All Categories
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`${meta.basePath}?category=${cat.slug}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  categorySlug === cat.slug
                    ? "brand-bg border-transparent text-white"
                    : "border-slate-300 text-slate-700 hover:bg-slate-50"
                }`}
              >
                {cat.name} ({cat._count.products})
              </Link>
            ))}
          </div>
        </div>

        {/* Product Grid */}
        {products.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center">
            <Package className="mx-auto h-10 w-10 text-slate-400" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">No published products found</h2>
            <p className="mt-1 text-sm text-slate-500">
              Try clearing filters, or submit an enquiry for our current portfolio.
            </p>
            <Link
              href={`/contact?category=${meta.enquiryCategory}`}
              className="brand-bg mt-5 inline-flex rounded-lg px-5 py-2.5 text-sm font-semibold text-white"
            >
              Submit Product Enquiry
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <Link
                key={product.id}
                href={`${meta.basePath}/${product.slug}`}
                className="group flex flex-col rounded-2xl border border-slate-200 bg-white overflow-hidden hover:border-slate-300 hover:shadow-md transition-all"
              >
                {product.coverImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={product.coverImageUrl}
                    alt={product.name}
                    loading="lazy"
                    className="h-48 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-36 items-center justify-center bg-slate-100 text-slate-400">
                    <Package className="h-10 w-10" />
                  </div>
                )}
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      {product.category?.name || meta.label}
                    </span>
                    {product.isFeatured && (
                      <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                        Featured
                      </span>
                    )}
                  </div>
                  <h2 className="mt-2 text-base font-bold text-slate-900 group-hover:underline">
                    {product.name}
                  </h2>
                  {product.genericName && (
                    <p className="text-xs text-slate-500 mt-0.5">{product.genericName}</p>
                  )}
                  <p className="mt-2 flex-1 text-sm text-slate-600 line-clamp-3">
                    {product.shortDescription}
                  </p>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500">{product.dosageForm || product.packagingInfo || "B2B Enquiry"}</span>
                    <span className="font-semibold brand-text">Details →</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-10 flex items-center justify-center gap-2">
            {page > 1 && (
              <Link
                href={`${meta.basePath}?page=${page - 1}${categorySlug ? `&category=${categorySlug}` : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
              >
                Previous
              </Link>
            )}
            <span className="px-3 text-sm text-slate-600">
              Page {page} of {totalPages}
            </span>
            {page < totalPages && (
              <Link
                href={`${meta.basePath}?page=${page + 1}${categorySlug ? `&category=${categorySlug}` : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
              >
                Next
              </Link>
            )}
          </div>
        )}
      </section>
    </>
  );
}

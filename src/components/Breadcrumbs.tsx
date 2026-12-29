import Link from "next/link";
import { ChevronRight } from "lucide-react";

export function Breadcrumbs({
  items,
  light = false,
}: {
  items: Array<{ label: string; href?: string }>;
  light?: boolean;
}) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4">
      <ol className={`flex flex-wrap items-center gap-1.5 text-xs ${light ? "text-slate-300" : "text-slate-500"}`}>
        <li>
          <Link href="/" className={light ? "hover:text-white" : "hover:text-slate-900"}>
            Home
          </Link>
        </li>
        {items.map((item, idx) => (
          <li key={idx} className="inline-flex items-center gap-1.5">
            <ChevronRight className="h-3 w-3 opacity-60" />
            {item.href ? (
              <Link href={item.href} className={light ? "hover:text-white" : "hover:text-slate-900"}>
                {item.label}
              </Link>
            ) : (
              <span className={light ? "text-white font-medium" : "text-slate-800 font-medium"}>
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

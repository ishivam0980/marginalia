import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { LayoutDashboard, Library, Tags, ArrowLeftRight, ExternalLink } from "lucide-react";

export default async function AdminLayout({ children }) {
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") redirect("/");

  const items = [
    { href: "/admin", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/guides", label: "Guides", icon: Library },
    { href: "/admin/tags", label: "Tags", icon: Tags },
    { href: "/admin/import-export", label: "Import / Export", icon: ArrowLeftRight },
  ];

  return (
    <div className="grid min-h-[calc(100vh-4.75rem)] lg:grid-cols-[240px_1fr]">
      <aside className="border-border bg-surface hidden border-r p-4 lg:block">
        <div className="mb-6">
          <p className="text-muted text-xs uppercase tracking-widest">Administration</p>
          <p className="font-heading text-text mt-2 text-xl font-semibold">Content desk</p>
        </div>
        <nav className="space-y-1" aria-label="Admin navigation">
          {items.map((item) => (
            <Link key={item.href} href={item.href} className="text-muted hover:text-text hover:bg-surface-2 flex h-11 items-center gap-3 rounded-sm px-3 text-sm">
              <item.icon size={17} aria-hidden="true" />
              {item.label}
            </Link>
          ))}
        </nav>
        <Link href="/" className="text-muted hover:text-text absolute bottom-6 flex items-center gap-2 text-sm">
          <ExternalLink size={15} aria-hidden="true" /> Back to site
        </Link>
      </aside>
      <div className="min-w-0">
        <header className="border-border bg-surface/95 sticky top-16 z-30 flex h-14 items-center border-b px-4 lg:hidden">
          <nav className="flex w-full gap-1 overflow-x-auto" aria-label="Mobile admin navigation">
            {items.map((item) => (
              <Link key={item.href} href={item.href} className="text-muted border-border h-10 shrink-0 rounded-sm border px-3 py-2 text-xs">
                {item.label}
              </Link>
            ))}
          </nav>
        </header>
        {children}
      </div>
    </div>
  );
}

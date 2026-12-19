import Link from "next/link";
import { signOut } from "@/auth";
import { NAV_ITEMS } from "@/config/nav";
import { Popover } from "@/components/ui/Popover";
import { Avatar } from "@/components/ui/Supporting";
import SearchPaletteTrigger from "@/components/search/SearchPaletteTrigger";
import ThemeSwitcher from "./ThemeSwitcher";

export default function Header({ user }) {
  async function handleSignOut() {
    "use server";
    await signOut({ redirectTo: "/" });
  }

  return (
    <header className="bg-bg/95 border-border sticky top-0 z-40 border-b backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="shrink-0" aria-label="Marginalia home">
          <span className="font-heading text-text text-lg font-semibold tracking-tight sm:text-xl">
            Marginalia
          </span>
        </Link>

        <nav aria-label="Primary navigation" className="ml-auto hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.filter((item) => ["Guides", "Cheatsheets"].includes(item.label)).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-muted hover:text-text hover:bg-surface-2 flex h-10 items-center rounded-sm px-3 text-sm font-medium"
            >
              {item.label}
              {item.label === "Review" && user?.dueCount ? (
                <span className="bg-accent text-accent-contrast ml-1.5 rounded-full px-1.5 py-0.5 text-[10px]">{user.dueCount}</span>
              ) : null}
            </Link>
          ))}
          {user?.role === "admin" ? (
            <Link
              href="/admin"
              className="text-muted hover:text-text hover:bg-surface-2 flex h-10 items-center rounded-sm px-3 text-sm font-medium"
            >
              Admin
            </Link>
          ) : null}
        </nav>

        <div className="ml-auto flex items-center gap-2 lg:ml-3">
          <SearchPaletteTrigger />

          <ThemeSwitcher />

          {user ? (
            <Popover
              label={user.name || user.email}
              icon={<Avatar src={user.image} name={user.name || user.email} size="sm" className="h-6 w-6 text-[10px]" />}
              buttonClassName="border-border bg-surface text-text hover:bg-surface-2 px-2"
              align="right"
            >
              <div className="border-border mx-1 mb-1 flex items-center gap-3 border-b px-2 py-3">
                <Avatar src={user.image} name={user.name || user.email} size="sm" />
                <div className="min-w-0">
                  <p className="text-text truncate text-sm font-semibold">{user.name || "Account"}</p>
                  <p className="text-muted truncate text-xs">{user.email}</p>
                </div>
              </div>
              <Link
                href="/dashboard"
                role="menuitem"
                className="hover:bg-surface-2 text-text block w-full rounded-sm px-3 py-2.5 text-left text-sm"
              >
                Dashboard
              </Link>
              <Link
                href="/review"
                role="menuitem"
                className="hover:bg-surface-2 text-text flex w-full items-center justify-between rounded-sm px-3 py-2.5 text-left text-sm"
              >
                Review
                {user.dueCount ? <span className="bg-accent text-accent-contrast rounded-full px-1.5 py-0.5 text-[10px]">{user.dueCount}</span> : null}
              </Link>
              <Link href="/practice" role="menuitem" className="hover:bg-surface-2 text-text block w-full rounded-sm px-3 py-2.5 text-left text-sm">Practice</Link>
              <Link href="/plans" role="menuitem" className="hover:bg-surface-2 text-text block w-full rounded-sm px-3 py-2.5 text-left text-sm">Plans</Link>
              <Link href="/insights" role="menuitem" className="hover:bg-surface-2 text-text block w-full rounded-sm px-3 py-2.5 text-left text-sm">Insights</Link>
              <Link href="/stories" role="menuitem" className="hover:bg-surface-2 text-text block w-full rounded-sm px-3 py-2.5 text-left text-sm">Stories</Link>
              <Link
                href="/bookmarks"
                role="menuitem"
                className="hover:bg-surface-2 text-text block w-full rounded-sm px-3 py-2.5 text-left text-sm"
              >
                Bookmarks
              </Link>
              <Link
                href="/notes"
                role="menuitem"
                className="hover:bg-surface-2 text-text block w-full rounded-sm px-3 py-2.5 text-left text-sm"
              >
                Notes
              </Link>
              {user.role === "admin" ? (
                <Link
                  href="/admin"
                  role="menuitem"
                  className="hover:bg-surface-2 text-text block w-full rounded-sm px-3 py-2.5 text-left text-sm"
                >
                  Admin
                </Link>
              ) : null}
              <div className="border-border mt-1 border-t pt-1">
                <form action={handleSignOut}>
                  <button type="submit" role="menuitem" className="text-danger hover:bg-surface-2 w-full rounded-sm px-3 py-2.5 text-left text-sm">
                    Sign out
                  </button>
                </form>
              </div>
            </Popover>
          ) : (
            <Link
              href="/signin"
              className="bg-accent text-accent-contrast border-accent inline-flex h-10 items-center rounded-sm border px-3 text-xs font-medium sm:h-11 sm:px-4 sm:text-sm"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

import Header from "./Header";
import Footer from "./Footer";
import MobileNav from "./MobileNav";

export default function Shell({ children, user }) {
  return (
    <div className="flex min-h-screen flex-col pb-[calc(4.75rem+env(safe-area-inset-bottom))] lg:pb-0">
      <a
        href="#main-content"
        className="bg-accent text-accent-contrast fixed top-2 left-2 z-[100] -translate-y-20 rounded-sm px-4 py-2 focus:translate-y-0"
      >
        Skip to content
      </a>
      <Header user={user} />
      <main id="main-content" className="page-enter flex-1">
        {children}
      </main>
      <Footer />
      <MobileNav user={user} />
    </div>
  );
}

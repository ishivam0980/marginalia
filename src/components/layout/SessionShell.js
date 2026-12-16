import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { ThemeProvider } from "./ThemeProvider";
import { ToastProvider } from "@/components/ui/Toast";
import Shell from "./Shell";
import SearchPaletteLoader from "@/components/search/SearchPaletteLoader";
import { ReviewCard } from "@/models/ReviewCard";
import PwaClient from "@/components/pwa/PwaClient";
import RouteAnnouncer from "@/components/pwa/RouteAnnouncer";
import WebVitalsReporter from "@/components/pwa/WebVitalsReporter";

export default async function SessionShell({ children }) {
  const session = await auth();
  let accountTheme = null;
  let dueCount = 0;
  if (session?.user?.email) {
    await connectDB();
    const account = await User.findOne({ email: session.user.email.toLowerCase() })
      .select("_id theme")
      .lean();
    accountTheme = account?.theme || null;
    const today = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}-${String(new Date().getDate()).padStart(2, "0")}`;
    dueCount = await ReviewCard.countDocuments({
      user: account?._id,
      suspended: false,
      dueDate: { $lte: today },
    });
  }
  const user = session?.user
    ? {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        image: session.user.image,
        role: session.user.role,
        theme: accountTheme,
        dueCount,
      }
    : null;

  return (
    <ToastProvider>
      <ThemeProvider user={user}>
        <Shell user={user}>{children}</Shell>
        <SearchPaletteLoader user={user} />
        <PwaClient user={user} />
        <RouteAnnouncer />
        <WebVitalsReporter />
      </ThemeProvider>
    </ToastProvider>
  );
}

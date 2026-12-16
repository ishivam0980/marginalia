import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { unauthorized, forbidden } from "@/server/lib/errors";

export async function getCurrentUser() {
  const session = await auth();
  if (!session?.user?.email) return null;
  return session.user;
}

export async function requireUser() {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) {
    throw unauthorized("Authentication required");
  }

  await connectDB();
  const dbUser = await User.findOne({ email: sessionUser.email.toLowerCase() })
    .select("_id email name image role theme")
    .lean();

  if (!dbUser) {
    throw unauthorized("User account not found");
  }

  return {
    id: String(dbUser._id),
    email: dbUser.email,
    name: dbUser.name,
    image: dbUser.image,
    role: dbUser.role,
    theme: dbUser.theme,
  };
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "admin") {
    throw forbidden("Admin access required");
  }
  return user;
}

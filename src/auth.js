import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { connectDB } from "./lib/db.js";
import { User } from "./models/User.js";

function resolveRole(email) {
  const adminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  if (!adminEmail || !email) return "user";
  return email.trim().toLowerCase() === adminEmail ? "admin" : "user";
}

export const { auth, handlers, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  cookies: {
    sessionToken: {
      name: process.env.NODE_ENV === "production"
        ? "__Secure-authjs.session-token"
        : "authjs.session-token",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
      },
    },
  },
  secret: process.env.AUTH_SECRET || undefined,
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID || "",
      clientSecret: process.env.AUTH_GOOGLE_SECRET || "",
    }),
  ],
  pages: {
    signIn: "/signin",
    error: "/signin",
  },
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider !== "google") return false;
      if (!profile?.email || !profile?.email_verified) return false;

      const email = profile.email.trim().toLowerCase();
      const role = resolveRole(email);

      await connectDB();
      await User.findOneAndUpdate(
        { email },
        {
          $set: {
            email,
            name: profile.name || "",
            image: profile.picture || "",
            googleId: account.providerAccountId || "",
            role,
            lastLoginAt: new Date(),
          },
        },
        { upsert: true, returnDocument: "after" }
      );

      return true;
    },
    async jwt({ token, user, trigger }) {
      if (user?.email || trigger === "signIn") {
        const email = (user?.email || token.email || "").trim().toLowerCase();
        if (email) {
          await connectDB();
          const dbUser = await User.findOne({ email }).select("_id role name image email").lean();
          if (dbUser) {
            token.id = String(dbUser._id);
            token.role = dbUser.role;
            token.name = dbUser.name;
            token.email = dbUser.email;
            token.image = dbUser.image;
          }
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id || "";
        session.user.role = token.role || "user";
        session.user.name = token.name || session.user.name || "";
        session.user.email = token.email || session.user.email || "";
        session.user.image = token.image || session.user.image || "";
      }
      return session;
    },
  },
});

import { z } from "zod";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { withApi, methodNotAllowed } from "@/server/lib/api";
import { requireUser } from "@/server/lib/auth";

export const runtime = "nodejs";

const themeSchema = z.object({
  theme: z.enum(["paper", "ink", "terminal", "sepia"]),
});

export const PATCH = withApi(
  async (req) => {
    const user = await requireUser();
    const body = await req.json();
    const { theme } = themeSchema.parse(body);

    await connectDB();
    await User.updateOne({ _id: user.id }, { $set: { theme } });

    return { theme };
  },
  { cacheControl: "no-store" }
);

export const GET = methodNotAllowed;
export const POST = methodNotAllowed;
export const PUT = methodNotAllowed;
export const DELETE = methodNotAllowed;

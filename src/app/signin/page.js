import { redirect } from "next/navigation";
import { auth, signIn } from "@/auth";
import { LogIn } from "lucide-react";
import PageContainer from "@/components/layout/PageContainer";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";

const ERROR_MESSAGES = {
  AccessDenied: "Access denied. Please use a verified Google account.",
  Configuration: "Authentication is not configured yet.",
  Default: "Sign-in failed. Please try again.",
};

export default async function SignInPage({ searchParams }) {
  const params = await searchParams;
  const callbackUrl = typeof params?.callbackUrl === "string" &&
    params.callbackUrl.startsWith("/") &&
    !params.callbackUrl.startsWith("//")
    ? params.callbackUrl
    : "/";
  const errorKey = typeof params?.error === "string" ? params.error : null;

  const session = await auth();
  if (session?.user) {
    redirect(callbackUrl);
  }

  async function handleGoogleSignIn() {
    "use server";
    await signIn("google", { redirectTo: callbackUrl });
  }

  const errorMessage = errorKey ? ERROR_MESSAGES[errorKey] || ERROR_MESSAGES.Default : null;

  return (
    <PageContainer className="grid min-h-[calc(100vh-9rem)] items-center gap-10 py-12 lg:grid-cols-[1fr_420px]">
      <div className="hidden lg:block">
        <p className="text-accent font-mono text-xs tracking-[0.18em] uppercase">Your study desk</p>
        <h1 className="font-heading text-text mt-5 max-w-2xl text-6xl leading-[0.98] font-semibold tracking-tight">
          Keep your preparation close.
        </h1>
        <p className="text-muted mt-6 max-w-lg text-lg leading-8">
          Save progress, revisit difficult answers and return to the right guide when the time comes.
        </p>
      </div>
      <Card hover={false} className="w-full p-6 sm:p-8">
        <div className="border-border mb-6 flex h-11 w-11 items-center justify-center rounded-sm border">
          <LogIn size={20} className="text-accent" aria-hidden="true" />
        </div>
        <h1 className="font-heading text-text text-3xl font-semibold">Sign in</h1>
        <p className="text-muted mt-3 text-sm leading-6">
          Continue with Google to sync progress, bookmarks and notes.
        </p>

        {errorMessage ? (
          <p className="border-danger text-danger mt-5 rounded-sm border px-3 py-3 text-sm" role="alert">
            {errorMessage}
          </p>
        ) : null}

        <form action={handleGoogleSignIn} className="mt-6">
          <Button type="submit" size="lg" className="w-full">
            Continue with Google
          </Button>
        </form>
      </Card>
    </PageContainer>
  );
}

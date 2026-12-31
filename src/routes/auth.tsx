import { useState, type FormEvent } from "react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { ArrowUpRight, Loader2, Shield, ShieldCheck } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/store";
import { getMyRole } from "@/lib/admin.functions";
import { useSession } from "@/components/app/session";
import { GoogleSignInButton } from "@/components/app/google-sign-in-button";
import { signInWithGoogle } from "@/lib/google-auth";
export const Route = createFileRoute("/auth")({
  head: () => pageHead("Your account", "Sign in to your private Upgrade workspace."),
  component: Auth,
});
function Auth() {
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const navigate = useNavigate();
  const { user } = useSession();
  const fetchRole = useServerFn(getMyRole);
  const { data: roleData } = useQuery({
    queryKey: ["my-role", user?.id ?? null],
    queryFn: () => fetchRole(),
    enabled: Boolean(user),
    staleTime: 60_000,
    retry: false,
  });
  const isAdmin = roleData?.role === "owner" || roleData?.role === "admin";

  async function enterAfterAuth() {
    try {
      const res = await fetchRole();
      if (res.role === "owner" || res.role === "admin") {
        return;
      }
    } catch {
      // Fall through to normal dashboard
    }
    await navigate({ to: "/dashboard" });
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (mode === "forgot") {
        const r = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (r.error) throw r.error;
        setMessage("Check your email for your password-reset link.");
      } else if (mode === "signup") {
        const r = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (r.error) throw r.error;
        if (r.data.session) await enterAfterAuth();
        else setMessage("Check your email to confirm your account, then sign in.");
      } else {
        const r = await supabase.auth.signInWithPassword({ email, password });
        if (r.error) throw r.error;
        await enterAfterAuth();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to continue. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  async function googleSignIn() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const outcome = await signInWithGoogle(window.location.origin);
      if (outcome === "authenticated") await enterAfterAuth();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Google sign-in could not be completed. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth-wrap">
      <div className="auth-form">
        <p className="small-kicker mb-4">UPGRADE / YOUR SPACE</p>
        <h1 className="text-3xl font-semibold mb-3">
          {mode === "signup"
            ? "A fresh start."
            : mode === "forgot"
              ? "Let’s get you back in."
              : "Welcome back."}
        </h1>
        <p className="text-muted-foreground mb-8">
          {mode === "signup"
            ? "Your next chapter begins with one small step."
            : mode === "forgot"
              ? "A reset link is one email away."
              : "Your progress is right where you left it."}
        </p>
        {user && isAdmin && (
          <div className="border border-border bg-card rounded-xl p-5 mb-6 space-y-3">
            <p className="text-sm font-medium">
              Signed in as <span className="uppercase text-success">{roleData?.role}</span>
            </p>
            <p className="text-xs text-muted-foreground">
              Choose how you want to use Upgrade right now:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <Button
                type="button"
                onClick={() => {
                  sessionStorage.setItem("upgrade-workspace-mode", "admin");
                  void navigate({ to: "/admin" });
                }}
              >
                <Shield size={15} />
                Open Admin Panel
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  sessionStorage.setItem("upgrade-workspace-mode", "user");
                  void navigate({ to: "/dashboard" });
                }}
              >
                Use Normal App <ArrowUpRight size={15} />
              </Button>
            </div>
          </div>
        )}
        {user && !isAdmin && (
          <Button asChild className="mb-6 w-full">
            <Link to="/dashboard">
              Open your workspace <ArrowUpRight />
            </Link>
          </Button>
        )}
        <>
          {mode !== "forgot" && (
            <>
              <GoogleSignInButton disabled={busy} onClick={googleSignIn} />
              <div className="auth-divider">
                <span>or continue with email</span>
              </div>
            </>
          )}
        </>
        <form className="space-y-5" onSubmit={submit}>
          <div>
            <label htmlFor="email" className="form-label">
              Email address
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              className="form-field"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>
          {mode !== "forgot" && (
            <div>
              <label htmlFor="password" className="form-label">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                className="form-field"
                minLength={6}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          )}
          {error && (
            <p role="alert" className="text-destructive text-sm">
              {error}
            </p>
          )}
          {message && (
            <p role="status" className="text-success text-sm">
              {message}
            </p>
          )}
          <Button className="w-full" disabled={busy}>
            {busy ? <Loader2 className="animate-spin" /> : <ArrowUpRight />}
            {mode === "signup"
              ? "Create account"
              : mode === "forgot"
                ? "Send reset link"
                : "Sign in"}
          </Button>
        </form>
        <div className="flex justify-between items-center mt-4">
          <Button
            variant="link"
            className="px-0 text-success"
            onClick={() => {
              setMode(mode === "signup" ? "login" : "signup");
              setError("");
              setMessage("");
            }}
          >
            {mode === "signup" ? "Already have an account?" : "Create an account"}
          </Button>
          <Button
            variant="ghost"
            className="px-0 text-xs text-muted-foreground"
            onClick={() => {
              setMode(mode === "forgot" ? "login" : "forgot");
              setError("");
              setMessage("");
            }}
          >
            {mode === "forgot" ? "Back to sign in" : "Forgot password?"}
          </Button>
        </div>
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground border-t border-border pt-6 mt-8">
          <span className="flex items-center gap-2">
            <ShieldCheck size={16} className="text-success" />
            Only you can access your tasks and journal.
          </span>
          <Link to="/privacy" className="underline hover:text-foreground shrink-0">
            Privacy Policy
          </Link>
        </div>
      </div>
    </main>
  );
}

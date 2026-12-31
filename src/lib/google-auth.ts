import { supabase } from "@/integrations/supabase/client";

export async function signInWithGoogle(origin: string): Promise<"redirected" | "authenticated"> {
  const { data: oauthData, error: oauthError } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: origin },
  });
  if (oauthError) throw oauthError;
  if (oauthData?.url) return "redirected";
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error("Google sign-in did not finish. Please try again.");
  return "authenticated";
}

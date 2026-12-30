import { beforeEach, describe, expect, it, vi } from "vitest";
import { signInWithGoogle } from "@/lib/google-auth";
const mocks = vi.hoisted(() => ({ oauth: vi.fn(), getUser: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: { signInWithOAuth: mocks.oauth, getUser: mocks.getUser } },
}));
describe("Google sign-in", () => {
  beforeEach(() => vi.resetAllMocks());
  it("starts Google sign-in with a public same-origin return URL and confirms the user", async () => {
    mocks.oauth.mockResolvedValue({ data: { provider: "google", url: "" }, error: null });
    mocks.getUser.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    await expect(signInWithGoogle("https://upgrade.lovable.app")).resolves.toBe("authenticated");
    expect(mocks.oauth).toHaveBeenCalledWith({
      provider: "google",
      options: { redirectTo: "https://upgrade.lovable.app" },
    });
  });
  it("does not claim authentication while the browser is redirecting", async () => {
    mocks.oauth.mockResolvedValue({
      data: { provider: "google", url: "https://accounts.google.com/o/oauth2/v2/auth" },
      error: null,
    });
    await expect(signInWithGoogle("https://upgrade.lovable.app")).resolves.toBe("redirected");
    expect(mocks.getUser).not.toHaveBeenCalled();
  });
  it("reports provider failure", async () => {
    mocks.oauth.mockResolvedValue({ data: null, error: new Error("Sign-in cancelled") });
    await expect(signInWithGoogle("https://upgrade.lovable.app")).rejects.toThrow(
      "Sign-in cancelled",
    );
  });
  it("does not open private pages without a confirmed session", async () => {
    mocks.oauth.mockResolvedValue({ data: { provider: "google", url: "" }, error: null });
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null });
    await expect(signInWithGoogle("https://upgrade.lovable.app")).rejects.toThrow(
      "Google sign-in did not finish",
    );
  });
});

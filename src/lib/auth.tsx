import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { isPreview } from "./env";
import type { Audience } from "./audience";

// Customer accounts: a signed-in customer's details are saved once and filled
// in for them on every order or inquiry.

export type CustomerProfile = {
  id: string;
  account_type: Audience;
  full_name: string | null;
  phone: string | null;
  email: string | null;
  delivery_method: "pickup" | "delivery" | null;
  address: string | null;
  payment_method: "cash" | "benefitpay" | null;
  business_name: string | null;
  business_type: string | null;
  location: string | null;
};

export type ProfileFields = Omit<CustomerProfile, "id">;

type AuthContextValue = {
  /** False until we know whether someone is signed in. */
  ready: boolean;
  /** Accounts only work on the live site, not in a preview link. */
  available: boolean;
  session: Session | null;
  profile: CustomerProfile | null;
  recovering: boolean;
  /** True for accounts on the admins list (they get a Dashboard button). */
  isAdminAccount: boolean;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (
    email: string,
    password: string,
    fields: Partial<ProfileFields>
  ) => Promise<{ error: string | null; needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
  sendReset: (email: string) => Promise<string | null>;
  setNewPassword: (password: string) => Promise<string | null>;
  saveProfile: (fields: Partial<ProfileFields>) => Promise<string | null>;
  signInWithGoogle: () => Promise<string | null>;
  sendPhoneCode: (phone: string) => Promise<string | null>;
  verifyPhoneCode: (phone: string, code: string) => Promise<string | null>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

// Details typed at sign-up are kept here until the first sign-in, for the case
// where the account needs an email confirmation before it can save anything.
const PENDING_KEY = "dessora-pending-profile-v1";

function friendly(message: string): string {
  if (/invalid login credentials/i.test(message))
    return "That email and password don't match. Try again or reset your password.";
  if (/already registered/i.test(message)) return "There's already an account with that email. Sign in instead.";
  if (/email not confirmed/i.test(message)) return "Please confirm your email first. The link is in your inbox.";
  if (/rate limit/i.test(message)) return "Too many tries just now. Please wait a few minutes and try again.";
  if (/weak|password should|characters/i.test(message))
    return "Your password needs at least 10 characters, with a capital letter, a small letter and a number.";
  if (/reauthenticat|recent/i.test(message)) return "For safety, sign out and back in, then change your password.";
  if (/same.*password|different from the old/i.test(message)) return "Pick a password you haven't used here before.";
  return message;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(isPreview);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [recovering, setRecovering] = useState(false);

  const loadProfile = useCallback(async (userId: string, email: string | undefined) => {
    const { data } = await supabase.from("customer_profiles").select("*").eq("id", userId).maybeSingle();
    if (data) {
      setProfile(data as CustomerProfile);
      return;
    }
    // First sign-in: create the profile from what they typed at sign-up.
    let pending: Partial<ProfileFields> = {};
    try {
      pending = JSON.parse(localStorage.getItem(PENDING_KEY) ?? "{}");
    } catch {
      // nothing saved
    }
    const { data: created } = await supabase
      .from("customer_profiles")
      .upsert({ id: userId, email: email ?? null, ...pending })
      .select("*")
      .maybeSingle();
    if (created) {
      setProfile(created as CustomerProfile);
      try {
        localStorage.removeItem(PENDING_KEY);
      } catch {
        // ignore
      }
    }
  }, []);

  useEffect(() => {
    if (isPreview) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (event === "PASSWORD_RECOVERY") setRecovering(true);
      setSession(newSession);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session?.user) void loadProfile(session.user.id, session.user.email);
    else setProfile(null);
  }, [session, loadProfile]);

  const [isAdminAccount, setIsAdminAccount] = useState(false);
  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) {
      setIsAdminAccount(false);
      return;
    }
    supabase.rpc("is_admin_account").then(({ data, error }) => setIsAdminAccount(!error && data === true));
  }, [userId]);

  const value: AuthContextValue = {
    ready,
    available: !isPreview,
    session,
    profile,
    recovering,
    isAdminAccount,
    signIn: async (email, password) => {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      return error ? friendly(error.message) : null;
    },
    signUp: async (email, password, fields) => {
      try {
        localStorage.setItem(PENDING_KEY, JSON.stringify(fields));
      } catch {
        // ignore
      }
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/account` },
      });
      if (error) return { error: friendly(error.message), needsConfirmation: false };
      return { error: null, needsConfirmation: !data.session };
    },
    signOut: async () => {
      await supabase.auth.signOut();
      setProfile(null);
    },
    sendReset: async (email) => {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/account`,
      });
      return error ? friendly(error.message) : null;
    },
    setNewPassword: async (password) => {
      const { error } = await supabase.auth.updateUser({ password });
      if (!error) setRecovering(false);
      return error ? friendly(error.message) : null;
    },
    signInWithGoogle: async () => {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/account` },
      });
      return error ? friendly(error.message) : null;
    },
    sendPhoneCode: async (phone) => {
      const { error } = await supabase.auth.signInWithOtp({ phone });
      return error ? friendly(error.message) : null;
    },
    verifyPhoneCode: async (phone, code) => {
      const { error } = await supabase.auth.verifyOtp({ phone, token: code, type: "sms" });
      return error ? friendly(error.message) : null;
    },
    saveProfile: async (fields) => {
      if (!session?.user) return "Please sign in first.";
      const { data, error } = await supabase
        .from("customer_profiles")
        .upsert({ id: session.user.id, ...fields, updated_at: new Date().toISOString() })
        .select("*")
        .maybeSingle();
      if (error) return "We couldn't save your details just now. Please try again.";
      if (data) setProfile(data as CustomerProfile);
      return null;
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}

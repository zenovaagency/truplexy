import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { EmailOtpType, Session } from '@supabase/supabase-js';
import { configureApi, type SignOutReason } from '@/lib/api/client';
import { env } from '@/lib/env';
import { clearNotifications } from '@/lib/notifications';
import { qk } from '@/lib/query-keys';
import { getSupabase } from './supabase';

export interface AuthUser {
  id: string;
  email: string;
  name?: string;
  /** An email change waiting for its confirmation link. */
  pendingEmail?: string;
}

type Status = 'loading' | 'signedOut' | 'signedIn';

interface AuthValue {
  status: Status;
  user: AuthUser | null;
  /** `captchaToken` is the Turnstile token Supabase checks when its CAPTCHA protection is on. */
  signInWithPassword: (email: string, password: string, captchaToken?: string) => Promise<void>;
  signUp: (email: string, password: string, name?: string, next?: string, captchaToken?: string) => Promise<{ needsConfirmation: boolean }>;
  sendMagicLink: (email: string, next?: string, captchaToken?: string) => Promise<void>;
  signInWithGoogle: (next?: string) => Promise<void>;
  /** Finishes a magic-link, confirmation or OAuth redirect on /auth/callback. */
  completeSignIn: (url: URL) => Promise<void>;
  signOut: () => Promise<void>;
  /** Changes the display name. */
  updateProfile: (profile: { name: string }) => Promise<void>;
  /** Asks Supabase to email a confirmation link; the address only changes once it is opened. */
  changeEmail: (email: string) => Promise<void>;
  /** Sets the password of the signed-in person: a first one for magic-link accounts, or a new one. */
  setPassword: (password: string) => Promise<void>;
  /** Emails a link that signs the person in and lands on the Account page to choose a new password. */
  sendPasswordReset: (email: string, captchaToken?: string) => Promise<void>;
}

export const AuthContext = createContext<AuthValue | null>(null);

export function useAuth() {
  const v = useContext(AuthContext);
  if (!v) throw new Error('useAuth must be used inside AuthProvider');
  return v;
}

/** A failed /auth/callback, with Supabase's error code (otp_expired, flow_state_not_found, …). */
export class AuthCallbackError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'AuthCallbackError';
    this.code = code;
  }
}

/** Supabase reports redirect errors in the query (PKCE) or in the hash (email links, implicit flow). */
export function callbackError(url: URL): AuthCallbackError | null {
  const hash = new URLSearchParams(url.hash.replace(/^#/, ''));
  const get = (k: string) => url.searchParams.get(k) ?? hash.get(k);
  const error = get('error');
  const code = get('error_code');
  const description = get('error_description');
  if (!error && !code && !description) return null;
  return new AuthCallbackError(code || error || 'unknown', description || 'Sign-in failed.');
}

/** Why the last session ended, shown once on the sign-in page. Kept per tab. */
const SIGN_OUT_REASON_KEY = 'truplexy.signout';

function rememberSignOut(reason: SignOutReason) {
  try {
    sessionStorage.setItem(SIGN_OUT_REASON_KEY, reason);
  } catch {
    /* ignore */
  }
}

/** Why the last session in this tab ended, until the next sign-in clears it. */
export function signOutReason(): SignOutReason | null {
  try {
    const v = sessionStorage.getItem(SIGN_OUT_REASON_KEY);
    return v === 'disabled' || v === 'expired' ? v : null;
  } catch {
    return null;
  }
}

function forgetSignOut() {
  try {
    sessionStorage.removeItem(SIGN_OUT_REASON_KEY);
  } catch {
    /* ignore */
  }
}

const callbackUrl = (next?: string) =>
  `${window.location.origin}/auth/callback${next ? `?next=${encodeURIComponent(next)}` : ''}`;

const toUser = (s: Session | null): AuthUser | null =>
  s
    ? {
        id: s.user.id,
        email: s.user.email ?? '',
        name: (s.user.user_metadata?.full_name ?? s.user.user_metadata?.name) as string | undefined,
        pendingEmail: s.user.new_email || undefined,
      }
    : null;

/* ------------------------------------------------------------------ */
/* Mock mode: a local session flag; the mock API decides who you are.  */
/* ------------------------------------------------------------------ */

const MOCK_KEY = 'truplexy.mock.session';
const mockSignedIn = () => {
  try {
    return localStorage.getItem(MOCK_KEY) === '1';
  } catch {
    return false;
  }
};
const setMockSignedIn = (v: boolean) => {
  try {
    if (v) localStorage.setItem(MOCK_KEY, '1');
    else localStorage.removeItem(MOCK_KEY);
  } catch {
    /* ignore */
  }
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [status, setStatus] = useState<Status>('loading');
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    if (env.useMocks) {
      const on = mockSignedIn();
      configureApi({
        getToken: async () => (mockSignedIn() ? 'mock-token' : null),
        onUnauthorized: (reason) => {
          rememberSignOut(reason);
          if (reason === 'disabled') {
            setMockSignedIn(false);
            qc.clear();
          }
          setStatus('signedOut');
        },
      });
      setUser(on ? { id: 'mock', email: 'demo@truplexy.dev' } : null);
      setStatus(on ? 'signedIn' : 'signedOut');
      return;
    }

    if (!env.supabaseUrl || !env.supabaseKey) {
      setStatus('signedOut');
      return;
    }

    let unsub = () => {};
    let cancelled = false;
    void getSupabase().then(async (sb) => {
      configureApi({
        // getSession refreshes the token when it is about to expire.
        getToken: async (opts) => {
          if (opts?.refresh) {
            const { data } = await sb.auth.refreshSession();
            return data.session?.access_token ?? null;
          }
          const { data } = await sb.auth.getSession();
          return data.session?.access_token ?? null;
        },
        onUnauthorized: (reason) => {
          rememberSignOut(reason);
          void sb.auth.signOut();
        },
      });
      const { data } = await sb.auth.getSession();
      if (cancelled) return;
      setUser(toUser(data.session));
      setStatus(data.session ? 'signedIn' : 'signedOut');
      const sub = sb.auth.onAuthStateChange((_event, session) => {
        setUser(toUser(session));
        setStatus(session ? 'signedIn' : 'signedOut');
        if (!session) qc.clear();
      });
      unsub = () => sub.data.subscription.unsubscribe();
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, [qc]);

  useEffect(() => {
    if (status === 'signedIn') forgetSignOut();
    if (status === 'signedOut') clearNotifications();
  }, [status]);

  const value = useMemo<AuthValue>(() => {
    if (env.useMocks) {
      const signIn = async () => {
        setMockSignedIn(true);
        setUser({ id: 'mock', email: 'demo@truplexy.dev' });
        setStatus('signedIn');
      };
      return {
        status,
        user,
        signInWithPassword: signIn,
        signUp: async () => (await signIn(), { needsConfirmation: false }),
        sendMagicLink: signIn,
        signInWithGoogle: signIn,
        completeSignIn: async (url) => {
          const err = callbackError(url);
          if (err) throw err;
          await signIn();
        },
        signOut: async () => {
          setMockSignedIn(false);
          qc.clear();
          setUser(null);
          setStatus('signedOut');
        },
        updateProfile: async ({ name }) => setUser((u) => (u ? { ...u, name } : u)),
        changeEmail: async (email) => setUser((u) => (u ? { ...u, pendingEmail: email } : u)),
        setPassword: async () => {},
        sendPasswordReset: async () => {},
      };
    }

    const fail = (e: { message: string } | null) => {
      if (e) throw new Error(e.message);
    };
    return {
      status,
      user,
      signInWithPassword: async (email, password, captchaToken) => {
        const sb = await getSupabase();
        fail((await sb.auth.signInWithPassword({ email, password, options: { captchaToken } })).error);
      },
      signUp: async (email, password, name, next, captchaToken) => {
        const sb = await getSupabase();
        const { data, error } = await sb.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: callbackUrl(next), data: name ? { full_name: name } : undefined, captchaToken },
        });
        fail(error);
        return { needsConfirmation: !data.session };
      },
      sendMagicLink: async (email, next, captchaToken) => {
        const sb = await getSupabase();
        fail((await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: callbackUrl(next), captchaToken } })).error);
      },
      signInWithGoogle: async (next) => {
        const sb = await getSupabase();
        fail((await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: callbackUrl(next) } })).error);
      },
      completeSignIn: async (url) => {
        const redirectError = callbackError(url);
        if (redirectError) throw redirectError;
        const sb = await getSupabase();
        const failAs = (e: { message: string; code?: string } | null) => {
          if (e) throw new AuthCallbackError(e.code ?? 'unknown', e.message);
        };
        const tokenHash = url.searchParams.get('token_hash');
        const type = url.searchParams.get('type');
        const code = url.searchParams.get('code');
        // Emails the API asks Supabase to send (invitations) can't use PKCE: with the default templates they
        // land here with the session in the hash.
        const hash = new URLSearchParams(url.hash.replace(/^#/, ''));
        const accessToken = hash.get('access_token');
        const refreshToken = hash.get('refresh_token');
        if (tokenHash && type) {
          failAs((await sb.auth.verifyOtp({ token_hash: tokenHash, type: type as EmailOtpType })).error);
        } else if (accessToken && refreshToken) {
          failAs((await sb.auth.setSession({ access_token: accessToken, refresh_token: refreshToken })).error);
        } else if (code) {
          failAs((await sb.auth.exchangeCodeForSession(code)).error);
        } else if (!(await sb.auth.getSession()).data.session) {
          // Nothing to complete and no session: the link lost its code (cut off when copied, or opened bare).
          throw new AuthCallbackError('missing_code', 'This link is missing its sign-in code.');
        }
      },
      signOut: async () => {
        const sb = await getSupabase();
        await sb.auth.signOut();
        qc.clear();
      },
      updateProfile: async ({ name }) => {
        const sb = await getSupabase();
        fail((await sb.auth.updateUser({ data: { full_name: name } })).error);
        // The API reads the name from the token, so take a fresh one before asking it who we are.
        fail((await sb.auth.refreshSession()).error);
        await qc.invalidateQueries({ queryKey: qk.me });
      },
      changeEmail: async (email) => {
        const sb = await getSupabase();
        fail((await sb.auth.updateUser({ email }, { emailRedirectTo: callbackUrl('/account?changed=email') })).error);
      },
      setPassword: async (password) => {
        const sb = await getSupabase();
        fail((await sb.auth.updateUser({ password })).error);
      },
      sendPasswordReset: async (email, captchaToken) => {
        const sb = await getSupabase();
        fail((await sb.auth.resetPasswordForEmail(email, { redirectTo: callbackUrl('/account?recovery=1'), captchaToken })).error);
      },
    };
  }, [status, user, qc]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

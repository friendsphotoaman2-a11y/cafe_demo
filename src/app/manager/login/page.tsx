'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { createClient } from '@/lib/supabase/client';
import { ShieldCheck, AlertCircle, ArrowRight, Loader2, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { apiUrl, withBasePath } from '@/lib/base-path';

function ManagerLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('amanrajbhar199918@gmail.com');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    // Check if redirected with not_allowed or auth_failed
    const errorParam = searchParams.get('error');
    if (errorParam === 'not_allowed') {
      setErrorMsg('Access Denied: Yeh account cafe manager ke roop mein authorized nahi hai. Sirf registered manager email ko access milega.');
    } else if (errorParam === 'auth_failed') {
      setErrorMsg('Authentication failed. Kripya dobara prayas karein.');
    }

    const targetUrl = searchParams.get('redirect') || searchParams.get('next') || '/manager';

    // Check if an authorized user is already logged in
    async function checkCurrentSession() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        try {
          const res = await fetch(apiUrl('/api/manager/auth/check'));
          const data = await res.json();
          if (data.allowed) {
            router.replace(targetUrl);
          } else {
            await supabase.auth.signOut();
          }
        } catch {
          // Ignore network glitch
        }
      }
    }

    checkCurrentSession();
  }, [searchParams, router]);

  async function handleEmailPasswordLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMsg('Kripya Email aur Password dono bharein.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const supabase = createClient();
      const targetUrl = searchParams.get('redirect') || searchParams.get('next') || '/manager';

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password,
      });

      if (error) {
        if (error.message.toLowerCase().includes('invalid login credentials')) {
          setErrorMsg('Galat Email ya Password! Kripya sahi credentials dalein.');
        } else {
          setErrorMsg(error.message);
        }
        setLoading(false);
        return;
      }

      if (!data?.user) {
        setErrorMsg('Login failed. Kripya dobara prayas karein.');
        setLoading(false);
        return;
      }

      // Check manager authorization on backend
      const res = await fetch(apiUrl('/api/manager/auth/check'));
      const authCheck = await res.json();

      if (authCheck.allowed) {
        window.location.href = withBasePath(targetUrl);
      } else {
        await supabase.auth.signOut();
        setErrorMsg('Access Denied: Yeh account manager allowlist mein registered nahi hai.');
        setLoading(false);
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Login mein anpekshit samasya aayi.');
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setLoading(true);
    setErrorMsg(null);
    try {
      const supabase = createClient();
      const origin = window.location.origin;
      const targetUrl = searchParams.get('redirect') || searchParams.get('next') || '/manager';
      document.cookie = `auth_redirect_next=${encodeURIComponent(targetUrl)}; path=/; max-age=600`;
      
      const redirectUri = new URL(withBasePath('/auth/callback'), origin);

      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUri.toString(),
          queryParams: {
            prompt: 'select_account',
            access_type: 'offline',
          },
        },
      });

      if (error) {
        setErrorMsg(error.message);
        setLoading(false);
      }
    } catch {
      setErrorMsg('Google login failed. Please verify connection.');
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[100dvh] bg-linear-to-b from-stone-950 via-stone-900 to-amber-950 flex flex-col justify-center items-center p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-white animate-fade-in">
      <div className="w-full max-w-md bg-stone-900/90 border border-amber-900/40 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-md animate-scale-up">
        <div className="w-16 h-16 bg-gradient-to-br from-amber-400 to-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-amber-500/20 text-stone-950 font-bold text-2xl">
          <ShieldCheck className="w-8 h-8 text-stone-950" />
        </div>

        <h1 className="text-2xl font-black text-center text-white tracking-tight">
          Manager Portal
        </h1>
        <p className="text-xs text-amber-200/70 text-center mt-1 mb-6">
          Authorized Cafe Management &amp; Realtime Operations
        </p>

        {errorMsg && (
          <div
            id="auth-error-alert"
            className="p-3.5 mb-5 bg-red-950/90 border border-red-700/80 rounded-2xl text-xs text-red-200 flex items-center gap-2.5 shadow-lg animate-fade-in"
          >
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
            <span className="font-semibold leading-relaxed">{errorMsg}</span>
          </div>
        )}

        {/* Email & Password Login Form */}
        <form onSubmit={handleEmailPasswordLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-300 mb-1.5">
              Manager Email ID
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-500">
                <Mail className="w-4 h-4" />
              </div>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="amanrajbhar199918@gmail.com"
                required
                disabled={loading}
                autoComplete="email"
                className="w-full pl-10 pr-4 py-3 bg-stone-950/80 border border-stone-800 focus:border-amber-500 rounded-xl text-sm text-white placeholder-stone-600 focus:outline-none transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-300 mb-1.5">
              Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-500">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter password"
                required
                disabled={loading}
                autoComplete="current-password"
                className="w-full pl-10 pr-11 py-3 bg-stone-950/80 border border-stone-800 focus:border-amber-500 rounded-xl text-sm text-white placeholder-stone-600 focus:outline-none transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                disabled={loading}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-stone-400 hover:text-stone-200 cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] py-3.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 active:scale-98 text-stone-950 font-bold text-sm shadow-lg shadow-amber-500/20 transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer touch-manipulation select-none"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin text-stone-950" />
            ) : (
              <>
                <span>Login to Manager Portal</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="relative flex py-4 items-center">
          <div className="grow border-t border-stone-800"></div>
          <span className="shrink mx-4 text-[10px] text-stone-500 uppercase tracking-widest font-mono">
            Or Alternate Login
          </span>
          <div className="grow border-t border-stone-800"></div>
        </div>

        {/* Google OAuth Login */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full min-h-[44px] py-3 px-4 rounded-xl bg-stone-800/80 hover:bg-stone-800 border border-stone-700/60 text-stone-200 font-semibold text-xs shadow-sm transition flex items-center justify-center gap-3 disabled:opacity-50 cursor-pointer active:scale-98 touch-manipulation select-none"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span>Sign in with Google</span>
        </button>

        <div className="mt-6 pt-5 border-t border-stone-800/60 text-center space-y-1">
          <p className="text-[11px] text-stone-400">
            Protected by Server-Side Session Verification.
          </p>
          <p className="text-[10px] text-stone-500 font-mono">
            Client-side tampering &amp; unauthorized bypass strictly prohibited.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function ManagerLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-stone-950 flex items-center justify-center text-white">
          <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
        </div>
      }
    >
      <ManagerLoginForm />
    </Suspense>
  );
}

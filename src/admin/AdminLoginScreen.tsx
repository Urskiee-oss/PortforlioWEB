import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Eye, EyeOff, KeyRound, Lock, ShieldCheck, User } from 'lucide-react';
import { createAdminSession, verifyAdminCredentials } from '@/lib/admin-auth';

interface AdminLoginScreenProps {
  onAuthenticated: (username: string) => void;
}

export const AdminLoginScreen: React.FC<AdminLoginScreenProps> = ({ onAuthenticated }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [failedCount, setFailedCount] = useState(0);
  const [cooldownSecs, setCooldownSecs] = useState(0);

  useEffect(() => {
    if (cooldownSecs <= 0) return;
    const t = setInterval(() => {
      setCooldownSecs((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [cooldownSecs]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cooldownSecs > 0 || submitting) return;

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const ok = await verifyAdminCredentials(username, password);
      if (ok) {
        createAdminSession(username.trim(), rememberMe);
        onAuthenticated(username.trim());
      } else {
        const nextFails = failedCount + 1;
        setFailedCount(nextFails);
        setShakeKey((k) => k + 1);
        if (nextFails >= 5) {
          setCooldownSecs(15);
          setFailedCount(0);
          setErrorMsg('Too many failed attempts. Locked for 15 seconds.');
        } else {
          setErrorMsg('Invalid username or password. Please verify your Studio credentials.');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden bg-[#07070a] p-5 text-[#f5f4f0]">
      <div className="film-grain" aria-hidden="true" />

      {/* Ambient Tungsten Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(50% 45% at 50% 22%, rgba(232, 192, 125, 0.14) 0%, transparent 70%), radial-gradient(40% 40% at 80% 85%, rgba(232, 192, 125, 0.07) 0%, transparent 70%)',
        }}
      />

      {/* Viewfinder Frame Marks */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-6 hidden opacity-35 sm:block"
      >
        <span className="vf-corner vf-corner--tl" />
        <span className="vf-corner vf-corner--tr" />
        <span className="vf-corner vf-corner--bl" />
        <span className="vf-corner vf-corner--br" />
      </div>

      <motion.div
        key={shakeKey}
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={
          shakeKey > 0
            ? { opacity: 1, y: 0, scale: 1, x: [0, -10, 10, -7, 7, 0] }
            : { opacity: 1, y: 0, scale: 1 }
        }
        transition={{ duration: shakeKey > 0 ? 0.42 : 0.65, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-md overflow-hidden rounded-[26px] border border-white/14 bg-[#111116]/95 p-7 shadow-[0_32px_80px_rgba(0,0,0,0.65)] backdrop-blur-2xl sm:p-9"
      >
        {/* Brand Aperture Header */}
        <div className="mb-7 flex flex-col items-center text-center">
          <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl border border-[#e8c07d]/40 bg-[#e8c07d]/10 shadow-lg">
            <svg className="h-8 w-8" viewBox="0 0 100 100" fill="none" aria-hidden="true">
              <circle cx="50" cy="50" r="42" stroke="#f5f4f0" strokeWidth="4.5" />
              <path
                d="M50 37L88.87 59.44M61.26 43.5L61.26 88.38M61.26 56.5L22.39 78.94M50 63L11.13 40.56M38.74 56.5L38.74 11.62M38.74 43.5L77.61 21.06"
                stroke="rgba(245,244,240,0.55)"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <circle cx="50" cy="50" r="8" fill="#e8c07d" />
            </svg>
          </div>

          <span className="font-mono-tech text-[10.5px] tracking-[0.22em] text-[#e8c07d] uppercase">
            uri.visuals · Studio Access
          </span>
          <h1 className="font-display m-0 mt-1.5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Admin Studio Login
          </h1>
          <p className="m-0 mt-1.5 text-xs text-[#8c8a84]">
            Sign in with your creator credentials to manage projects &amp; publish live.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Username */}
          <label className="grid gap-1.5">
            <span className="font-mono-tech text-[10.5px] font-medium tracking-[0.15em] text-[#a1a09a] uppercase">
              Username
            </span>
            <div className="relative">
              <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8c8a84]" />
              <input
                type="text"
                required
                autoComplete="username"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                autoFocus
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Urskiee"
                className="w-full rounded-xl border border-white/14 bg-[#09090d] py-3 pr-4 pl-10 text-sm text-white placeholder:text-[#6e6b63] focus:border-[#e8c07d] focus:outline-none"
              />
            </div>
          </label>

          {/* Password */}
          <label className="grid gap-1.5">
            <span className="font-mono-tech text-[10.5px] font-medium tracking-[0.15em] text-[#a1a09a] uppercase">
              Password
            </span>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8c8a84]" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-xl border border-white/14 bg-[#09090d] py-3 pr-11 pl-10 text-sm text-white placeholder:text-[#6e6b63] focus:border-[#e8c07d] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1 text-[#8c8a84] hover:text-white"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </label>

          {/* Remember Device */}
          <div className="flex items-center justify-between pt-0.5 text-xs">
            <label className="inline-flex cursor-pointer items-center gap-2 text-[#b8b6af]">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[#e8c07d]"
              />
              <span>Keep me signed in (7 days)</span>
            </label>
            <span className="font-mono-tech inline-flex items-center gap-1 text-[10px] text-[#4ade80]">
              <ShieldCheck className="h-3.5 w-3.5" />
              SHA-256 Verified
            </span>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || cooldownSecs > 0}
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#e8c07d] py-3.5 text-xs font-bold tracking-[0.1em] text-[#0a0a0b] uppercase shadow-lg transition-all hover:-translate-y-0.5 hover:opacity-95 disabled:opacity-50"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>
              {cooldownSecs > 0
                ? `Locked (${cooldownSecs}s)`
                : submitting
                  ? 'Verifying...'
                  : 'Sign In to Admin Studio'}
            </span>
          </button>
        </form>

        <div className="mt-6 flex items-center justify-center border-t border-white/10 pt-4">
          <a
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-[#a1a09a] transition-colors hover:text-[#e8c07d]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Return to Public Portfolio</span>
          </a>
        </div>
      </motion.div>
    </div>
  );
};

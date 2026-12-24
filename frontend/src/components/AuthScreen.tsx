"use client";

import React, { useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Dna,
  Eye,
  EyeOff,
  FileText,
  Loader2,
  Lock,
  Mail,
  MessageSquare,
  Mic,
  Sparkles,
  User,
} from "lucide-react";
import PasswordStrengthIndicator from "./PasswordStrengthIndicator";

export interface AuthScreenProps {
  isLogin: boolean;
  onToggleMode: (loginMode: boolean) => void;
  name: string;
  onNameChange: (value: string) => void;
  email: string;
  onEmailChange: (value: string) => void;
  password: string;
  onPasswordChange: (value: string) => void;
  confirmPassword: string;
  onConfirmPasswordChange: (value: string) => void;
  error: string;
  loading: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

const WAVEFORM_BARS = [
  16, 24, 18, 32, 22, 42, 30, 58, 38, 72, 48, 86, 62, 50, 74, 42,
  28, 38, 22, 54, 68, 46, 82, 96, 64, 78, 52, 90, 70, 56, 44, 66,
  84, 58, 42, 76, 88, 60, 48, 68, 40, 32, 52, 38, 26, 20, 14, 18,
];

const MODULE_CHIPS = [
  { label: "JAM Analyzer", icon: Mic, style: "bg-slate-50/90 border-slate-200/80 text-slate-700" },
  { label: "Debate Arena", icon: MessageSquare, style: "bg-violet-50/70 border-violet-200/70 text-slate-700" },
  { label: "Interview Simulator", icon: User, style: "bg-blue-50/70 border-blue-200/70 text-slate-700" },
  { label: "Communication DNA", icon: Dna, style: "bg-purple-50/70 border-purple-200/70 text-slate-700" },
  { label: "Document Analyzer & Viva", icon: FileText, style: "bg-slate-50/90 border-slate-200/80 text-slate-700" },
  { label: "AI Coach", icon: Sparkles, style: "bg-emerald-50/75 border-emerald-200/75 text-slate-700" },
];

export default function AuthScreen({
  isLogin,
  onToggleMode,
  name,
  onNameChange,
  email,
  onEmailChange,
  password,
  onPasswordChange,
  confirmPassword,
  onConfirmPasswordChange,
  error,
  loading,
  onSubmit,
}: AuthScreenProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [forgotNotice, setForgotNotice] = useState(false);

  const handleModeSwitch = (loginMode: boolean) => {
    setForgotNotice(false);
    onToggleMode(loginMode);
  };

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-2 bg-[#F8FAFC] overflow-x-hidden">
      {/* ────────────────── LEFT: PRACTICE STUDIO SHOWCASE ────────────────── */}
      <section className="relative flex flex-col justify-between px-6 py-8 sm:px-10 lg:px-12 xl:px-16 overflow-hidden border-b lg:border-b-0 lg:border-r border-slate-200/70 bg-gradient-to-br from-[#F3F6FF] via-[#F7F8FE] to-[#EEF2FF]">
        {/* Subtle studio dot grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-55"
          style={{
            backgroundImage: "radial-gradient(rgba(99, 102, 241, 0.16) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />

        {/* Delicate decorative contour arcs on right edge */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 h-full w-64 text-indigo-400/20 hidden sm:block"
          viewBox="0 0 260 900"
          fill="none"
          preserveAspectRatio="none"
        >
          {[0, 18, 36, 54, 72, 90, 108, 126].map((offset) => (
            <path
              key={offset}
              d={`M ${60 + offset} -20 C ${15 + offset} 180, ${220 + offset * 0.45} 340, ${130 + offset * 0.6} 560 C ${65 + offset * 0.5} 720, ${170 + offset * 0.4} 830, ${110 + offset * 0.5} 940`}
              stroke="currentColor"
              strokeWidth="1"
            />
          ))}
        </svg>

        {/* Top header bar */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-[#3B66F5] to-[#4338CA] flex items-center justify-center shadow-[0_10px_24px_-8px_rgba(59,102,245,0.55)]">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-slate-900 text-lg leading-tight tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
                TwinAI
              </h1>
              <p className="text-[10px] font-bold tracking-[0.14em] text-slate-500 uppercase mt-0.5">
                AI Communication Coach
              </p>
            </div>
          </div>

          <span className="inline-flex items-center rounded-full bg-white/85 border border-slate-200/80 px-3 py-1 text-[10px] font-bold tracking-[0.12em] text-slate-500 uppercase shadow-xs">
            STUDIO / 01
          </span>
        </div>

        {/* Center hero + live analysis preview card */}
        <div className="relative z-10 my-10 lg:my-8 flex flex-col gap-6 max-w-xl">
          <div className="flex flex-col gap-4">
            <span className="inline-flex items-center gap-2 w-fit rounded-full bg-white/90 border border-indigo-100 px-3 py-1 text-[10px] font-bold tracking-[0.12em] text-indigo-700 uppercase shadow-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
              THE PRACTICE STUDIO
            </span>

            <h2
              className="text-4xl sm:text-[46px] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#0F172A]"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Master every word,
              <br />
              <span className="bg-gradient-to-r from-[#2D5AF0] to-[#4338CA] bg-clip-text text-transparent">
                pace, and presence
              </span>
            </h2>

            <p className="text-sm sm:text-[15px] text-slate-500 leading-relaxed max-w-md">
              Practice speeches, interviews, debates, and presentations. Get actionable feedback on how you sound and show up.
            </p>
          </div>

          {/* Speech analysis preview card */}
          <div className="rounded-2xl bg-white/95 backdrop-blur-sm border border-slate-200/85 p-5 shadow-[0_24px_55px_-28px_rgba(37,99,235,0.28)]">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
                  <Activity className="h-4 w-4" />
                </div>
                <span className="text-sm font-bold text-slate-900">Speech analysis</span>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200/75 px-2.5 py-1 text-[10px] font-bold tracking-[0.08em] text-emerald-700 uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                LIVE PREVIEW
              </span>
            </div>

            {/* Dark voice signal waveform box */}
            <div className="relative rounded-xl bg-gradient-to-br from-[#19163B] via-[#211C4F] to-[#171638] px-4 pt-3.5 pb-3 overflow-hidden">
              <div className="flex items-center justify-between text-[9px] font-semibold tracking-[0.14em] text-indigo-200/70 uppercase mb-2.5">
                <span>VOICE SIGNAL</span>
                <span>CH 01</span>
              </div>

              <div className="relative h-16 flex items-center justify-between gap-[3px]">
                {WAVEFORM_BARS.map((height, idx) => {
                  const isMint = idx >= 33 && idx <= 41;
                  const isPeriwinkle = idx >= 10 && idx <= 32;
                  const barColor = isMint
                    ? "bg-gradient-to-t from-emerald-400/90 to-teal-200"
                    : isPeriwinkle
                      ? "bg-gradient-to-t from-indigo-400/80 to-indigo-200"
                      : "bg-indigo-300/60";
                  return (
                    <span
                      key={idx}
                      className={`w-[3px] rounded-full shrink-0 ${barColor}`}
                      style={{ height: `${height}%` }}
                    />
                  );
                })}
                {/* Playhead line */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 bottom-0 left-[71%] w-px border-l border-dashed border-white/60"
                >
                  <span className="absolute -top-0.5 -left-[3px] h-1.5 w-1.5 rounded-full bg-white shadow" />
                </div>
              </div>

              <div className="flex items-center justify-between text-[9px] font-mono text-indigo-200/60 mt-2">
                <span>00:00</span>
                <span>00:08</span>
                <span>00:16</span>
                <span>00:24</span>
              </div>
            </div>

            {/* 3 mini metric cards */}
            <div className="grid grid-cols-3 gap-2.5 mt-3.5">
              <div className="rounded-xl bg-[#F1F5FF] border border-blue-100/80 px-3 py-2.5">
                <div className="flex items-center gap-1.5 text-slate-900 font-bold text-xs sm:text-sm">
                  <Activity className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                  <span>138 WPM</span>
                </div>
                <p className="text-[10px] font-medium text-slate-500 mt-0.5">Good Pace</p>
              </div>
              <div className="rounded-xl bg-[#ECFDF3] border border-emerald-100/90 px-3 py-2.5">
                <div className="flex items-center gap-1.5 text-slate-900 font-bold text-xs sm:text-sm">
                  <Eye className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  <span>92%</span>
                </div>
                <p className="text-[10px] font-medium text-slate-500 mt-0.5">Eye Contact</p>
              </div>
              <div className="rounded-xl bg-[#F5F2FF] border border-violet-100/90 px-3 py-2.5">
                <div className="flex items-center gap-1.5 text-slate-900 font-bold text-xs sm:text-sm">
                  <Dna className="h-3.5 w-3.5 text-violet-600 shrink-0" />
                  <span>Profile</span>
                </div>
                <p className="text-[10px] font-medium text-slate-500 mt-0.5 truncate">Communication DNA</p>
              </div>
            </div>
          </div>

          {/* Explore modules chips */}
          <div>
            <p className="text-[10px] font-bold tracking-[0.14em] text-slate-500 uppercase mb-2.5">
              EXPLORE THE MODULES
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {MODULE_CHIPS.map(({ label, icon: Icon, style }) => (
                <div
                  key={label}
                  className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-[11px] font-semibold shadow-2xs ${style}`}
                >
                  <Icon className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                  <span className="truncate">{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom footer */}
        <div className="relative z-10 flex items-center justify-between text-[10px] font-bold tracking-[0.14em] text-slate-400 uppercase pt-2">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3 w-3 text-indigo-400" />
            PRACTICE WITH PURPOSE
          </span>
          <span>TWINAI / STUDIO</span>
        </div>
      </section>

      {/* ────────────────── RIGHT: ACCOUNT ACCESS CARD ────────────────── */}
      <section className="relative flex flex-col items-center justify-center px-6 py-10 sm:px-10 bg-gradient-to-br from-[#FFFFFF] via-[#FAFBFD] to-[#EEF1FF]">
        <div className="relative w-full max-w-[440px] rounded-[24px] bg-white border border-slate-200/85 p-7 sm:p-8 shadow-[0_24px_65px_-28px_rgba(15,23,42,0.16)] overflow-hidden">
          {/* Top hairline brand accent bar */}
          <div
            aria-hidden="true"
            className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#2D62ED] via-[#4F46E5] to-[#10B981]"
          />

          {/* Top eyebrow + twin emblem */}
          <div className="flex items-center justify-between mb-3.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50/80 border border-indigo-100 px-2.5 py-1 text-[10px] font-bold tracking-[0.12em] text-indigo-700 uppercase">
              <Activity className="h-3 w-3" />
              ACCOUNT ACCESS
            </span>

            {/* Twin emblem */}
            <svg
              aria-hidden="true"
              width="38"
              height="24"
              viewBox="0 0 38 24"
              fill="none"
              className="text-indigo-600/85"
            >
              <circle cx="14" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.4" />
              <circle cx="24" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.4" />
              <path d="M19 4.5v15" stroke="currentColor" strokeWidth="1.1" strokeOpacity="0.6" />
            </svg>
          </div>

          {/* Heading */}
          <h2
            className="text-[28px] font-extrabold tracking-[-0.025em] text-[#0F172A] leading-tight"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {isLogin ? "Welcome back" : "Create your account"}
          </h2>
          <p className="text-xs sm:text-[13px] text-slate-500 mt-1 mb-5">
            {isLogin ? "Sign in to get back to your practice." : "Start practicing with your AI coach."}
          </p>

          {/* Segmented Pill Tabs */}
          <div className="grid grid-cols-2 rounded-full bg-slate-100/90 border border-slate-200/60 p-1 mb-5">
            <button
              type="button"
              onClick={() => handleModeSwitch(true)}
              className={`flex items-center justify-center gap-1.5 rounded-full py-2 text-xs transition-all cursor-pointer ${
                isLogin
                  ? "bg-white text-indigo-700 font-bold shadow-xs"
                  : "text-slate-500 font-medium hover:text-slate-700"
              }`}
            >
              {isLogin && <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />}
              Sign In
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch(false)}
              className={`flex items-center justify-center gap-1.5 rounded-full py-2 text-xs transition-all cursor-pointer ${
                !isLogin
                  ? "bg-white text-indigo-700 font-bold shadow-xs"
                  : "text-slate-500 font-medium hover:text-slate-700"
              }`}
            >
              {!isLogin && <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />}
              Sign Up
            </button>
          </div>

          {/* Form */}
          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            {!isLogin && (
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-800">Full Name</label>
                <div className="relative">
                  <User className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => onNameChange(e.target.value)}
                    placeholder="Alex Morgan"
                    className="w-full h-11 rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-xs sm:text-[13px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-all"
                  />
                </div>
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-800">Email</label>
              <div className="relative">
                <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => onEmailChange(e.target.value)}
                  placeholder="alex@example.com"
                  className="w-full h-11 rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-xs sm:text-[13px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-all"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-800">Password</label>
                {isLogin && (
                  <button
                    type="button"
                    onClick={() => setForgotNotice((prev) => !prev)}
                    className="text-[11px] font-semibold text-indigo-700 hover:text-indigo-800 hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => onPasswordChange(e.target.value)}
                  placeholder="••••••••"
                  className={`w-full h-11 rounded-xl border bg-white pl-10 pr-10 text-xs sm:text-[13px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all ${
                    !isLogin && error && error.toLowerCase().includes("password")
                      ? "border-[#E9B3A5] focus:border-red-400 focus:ring-red-500/10"
                      : "border-slate-200 focus:border-blue-500 focus:ring-blue-500/15"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {!isLogin && <PasswordStrengthIndicator password={password} />}
            </div>

            {!isLogin && (
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-800">Confirm Password</label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={confirmPassword}
                    onChange={(e) => onConfirmPasswordChange(e.target.value)}
                    placeholder="••••••••"
                    className={`w-full h-11 rounded-xl border bg-white pl-10 pr-4 text-xs sm:text-[13px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all ${
                      confirmPassword && password !== confirmPassword
                        ? "border-[#E9B3A5] focus:border-red-400 focus:ring-red-500/10"
                        : "border-slate-200 focus:border-blue-500 focus:ring-blue-500/15"
                    }`}
                  />
                </div>
                {confirmPassword && password !== confirmPassword && (
                  <span className="text-[11px] text-red-600 font-medium">Passwords do not match.</span>
                )}
              </div>
            )}

            {forgotNotice && isLogin && (
              <div className="rounded-xl bg-blue-50 border border-blue-200/80 px-3.5 py-2.5 text-[11px] text-blue-800 leading-relaxed">
                Password reset via email is not enabled yet. Please sign in with your registered password or create a new account.
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-xl bg-[#FFF5F2] border border-[#F2CFC6] px-3.5 py-2.5 text-xs text-[#9E2A1C] font-medium flex items-center gap-2"
              >
                <AlertCircle className="h-4 w-4 text-[#C2410C] shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="relative mt-1 h-11 w-full rounded-xl bg-gradient-to-r from-[#2D62ED] to-[#4353E8] hover:from-[#2453D4] hover:to-[#3948D1] disabled:opacity-70 text-white font-semibold text-sm flex items-center justify-center shadow-[0_12px_26px_-10px_rgba(45,98,237,0.65)] transition-all cursor-pointer"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <span>{isLogin ? "Sign In" : "Create account"}</span>
                  <span className="absolute right-2 h-7 w-7 rounded-lg bg-white/15 flex items-center justify-center">
                    <ArrowRight className="h-3.5 w-3.5 text-white" />
                  </span>
                </>
              )}
            </button>
          </form>

          {/* Footer mode switch */}
          <p className="text-center text-xs text-slate-500 mt-5">
            {isLogin ? "New to TwinAI? " : "Already have an account? "}
            <button
              type="button"
              onClick={() => handleModeSwitch(!isLogin)}
              className="font-bold text-indigo-700 hover:underline cursor-pointer"
            >
              {isLogin ? "Sign Up" : "Sign In"}
            </button>
          </p>
        </div>

        {/* Below-card security label */}
        <p className="mt-5 inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
          <Lock className="h-3 w-3" />
          TwinAI account access
        </p>
      </section>
    </div>
  );
}

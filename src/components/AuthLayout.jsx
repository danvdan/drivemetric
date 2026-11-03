import React from "react";
import { Link } from "react-router-dom";

export default function AuthLayout({ title, subtitle, footer, children }) {
  return (
    <div className="min-h-screen flex bg-background">
      {/* Left branding panel — hidden on mobile */}
      <div
        className="hidden lg:flex flex-col justify-between w-[42%] p-12 text-white"
        style={{ background: "linear-gradient(160deg, #0f0f1a 0%, #1a0a2e 50%, #0c1a2e 100%)" }}
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center">
            <span className="text-white font-black text-base">D</span>
          </div>
          <span className="font-black text-lg tracking-tight">DriveMetric</span>
        </div>

        <div className="space-y-5">
          <div className="text-4xl font-black leading-tight tracking-tight">
            Hold your team<br />accountable,<br />
            <span style={{ background: "linear-gradient(90deg,#00e5ff,#a855f7)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
              every single day.
            </span>
          </div>
          <p className="text-slate-400 text-sm leading-relaxed max-w-xs">
            Daily check-ins, real-time scores, AI coaching, and commission tracking — built for automotive sales teams.
          </p>
        </div>

        <div className="flex gap-6 text-xs text-slate-500">
          <span>Scores</span>
          <span>Commissions</span>
          <span>AI Coach</span>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        {/* Mobile-only logo */}
        <div className="flex lg:hidden items-center gap-2 mb-10">
          <div className="w-8 h-8 rounded-xl bg-black flex items-center justify-center">
            <span className="text-white font-black text-sm">D</span>
          </div>
          <span className="font-black text-lg tracking-tight">DriveMetric</span>
        </div>

        <div className="w-full max-w-sm">
          <div className="mb-8">
            <h1 className="text-2xl font-black tracking-tight text-foreground">{title}</h1>
            {subtitle && <p className="text-muted-foreground mt-1 text-sm">{subtitle}</p>}
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-border p-7">
            {children}
          </div>

          {footer && (
            <p className="text-center text-sm text-muted-foreground mt-5">{footer}</p>
          )}
          <div className="mt-6 flex items-center justify-center gap-4 text-[11px] text-muted-foreground">
            <Link to="/" className="hover:text-foreground">DriveMetric</Link>
            <Link to="/privacy" className="hover:text-foreground">Privacy</Link>
            <Link to="/terms" className="hover:text-foreground">Terms</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
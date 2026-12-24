"use client";

import React from "react";
import { Check, X } from "lucide-react";

export interface PasswordRequirement {
  label: string;
  met: boolean;
  errorMessage: string;
}

export function getPasswordRequirements(password = ""): PasswordRequirement[] {
  return [
    {
      label: "At least 8 characters long",
      met: password.length >= 8,
      errorMessage: "Password must be at least 8 characters long.",
    },
    {
      label: "One uppercase letter (A-Z)",
      met: /[A-Z]/.test(password),
      errorMessage: "Password must contain at least one uppercase letter.",
    },
    {
      label: "One lowercase letter (a-z)",
      met: /[a-z]/.test(password),
      errorMessage: "Password must contain at least one lowercase letter.",
    },
    {
      label: "One number (0-9)",
      met: /[0-9]/.test(password),
      errorMessage: "Password must contain at least one numeric digit.",
    },
    {
      label: "One special character (!@#$%^&*)",
      met: /[^a-zA-Z0-9\s]/.test(password),
      errorMessage: "Password must contain at least one special character (!@#$%^&*...).",
    },
  ];
}

export function validatePasswordStrength(password: string): string | null {
  const firstMissing = getPasswordRequirements(password).find((r) => !r.met);
  return firstMissing ? firstMissing.errorMessage : null;
}

export interface PasswordStrengthIndicatorProps {
  password?: string;
}

/**
 * Displays live password strength feedback & rule checklist matching
 * the AI Dashboard strength scoring system ("Too Weak", "Fair", "Good", "Strong").
 */
export default function PasswordStrengthIndicator({ password = "" }: PasswordStrengthIndicatorProps) {
  if (!password) return null;

  const requirements = getPasswordRequirements(password);
  const score = requirements.filter((r) => r.met).length;

  const getStrengthMeta = () => {
    if (score <= 1) return { label: "Too Weak", bar: "bg-red-500", text: "text-red-600" };
    if (score === 2) return { label: "Fair", bar: "bg-amber-500", text: "text-amber-600" };
    if (score <= 4) return { label: "Good", bar: "bg-blue-500", text: "text-blue-600" };
    return { label: "Strong", bar: "bg-emerald-500", text: "text-emerald-600" };
  };

  const strength = getStrengthMeta();

  return (
    <div className="space-y-2 text-xs pt-1.5">
      {/* Strength Bar Header */}
      <div className="flex items-center justify-between">
        <span className="text-slate-500 font-medium">Password Strength:</span>
        <span className={`font-semibold ${strength.text}`}>{strength.label}</span>
      </div>

      {/* 5-Segment Progress Bar */}
      <div className="grid grid-cols-5 gap-1.5">
        {[1, 2, 3, 4, 5].map((level) => (
          <div
            key={level}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              level <= score ? strength.bar : "bg-slate-200"
            }`}
          />
        ))}
      </div>

      {/* Requirement Checklist */}
      <ul className="space-y-1 pt-1">
        {requirements.map((req, index) => (
          <li
            key={index}
            className={`flex items-center gap-1.5 text-[11px] transition-colors ${
              req.met ? "text-emerald-600 font-medium" : "text-slate-400"
            }`}
          >
            {req.met ? (
              <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
            ) : (
              <X className="h-3.5 w-3.5 shrink-0 opacity-50" />
            )}
            <span>{req.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import type { SpendBand } from "@/lib/validation/report";

interface LeadCaptureModalProps {
  open: boolean;
  reportSlug: string;
  publicUrl: string;
  defaultWantsAlerts?: boolean;
  onClose: () => void;
}

const SPEND_BAND_OPTIONS: ReadonlyArray<{ value: SpendBand; label: string }> = [
  { value: "under_500", label: "Under $500 / mo" },
  { value: "500_2k", label: "$500 – $2,000 / mo" },
  { value: "2k_10k", label: "$2,000 – $10,000 / mo" },
  { value: "10k_plus", label: "$10,000+ / mo" },
  { value: "prefer_not_to_say", label: "Prefer not to say" },
];

export function LeadCaptureModal({
  open,
  reportSlug,
  publicUrl,
  defaultWantsAlerts = false,
  onClose,
}: LeadCaptureModalProps) {
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState<SpendBand | "">("");
  const [wantsPriceAlerts, setWantsPriceAlerts] = useState(defaultWantsAlerts);
  const [website, setWebsite] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    emailSent: boolean;
    shareUrl: string;
  } | null>(null);

  const emailInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    const focusTimer = window.setTimeout(() => {
      emailInputRef.current?.focus();
    }, 0);
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportSlug,
          email: email.trim(),
          ...(companyName.trim() ? { companyName: companyName.trim() } : {}),
          ...(role.trim() ? { role: role.trim() } : {}),
          ...(spendBand ? { spendBand } : {}),
          wantsPriceAlerts,
          website,
        }),
      });

      const body = (await response.json()) as {
        ok?: boolean;
        emailSent?: boolean;
        shareUrl?: string;
        error?: { message?: string };
      };

      if (!response.ok || !body.ok) {
        setErrorMessage(
          body.error?.message ?? "Could not save your request. Please try again.",
        );
        return;
      }

      setConfirmation({
        emailSent: Boolean(body.emailSent),
        shareUrl: body.shareUrl || publicUrl,
      });
    } catch {
      setErrorMessage("Network error while saving your request.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lead-modal-title"
    >
      <div className="w-full max-w-md rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-[0_8px_24px_rgba(0,0,0,0.12)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3
              id="lead-modal-title"
              className="text-lg font-semibold text-[var(--text)]"
            >
              Email me this report
            </h3>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              No spam. We only store your email so we can send this link.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-md px-2 py-1 text-sm text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]"
          >
            ✕
          </button>
        </div>

        {confirmation ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-[10px] border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950">
              <p className="font-semibold">
                {confirmation.emailSent
                  ? "Report sent!"
                  : "Report saved successfully"}
              </p>
              <p className="mt-1 text-xs text-emerald-900">
                {confirmation.emailSent
                  ? "Check your inbox for the summary and shareable link."
                  : "Email delivery isn't configured in this environment yet, so copy your shareable link below."}
              </p>
            </div>
            <div className="rounded-[6px] border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 font-mono text-xs break-all text-[var(--text)]">
              {confirmation.shareUrl}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[6px] bg-[var(--primary)] px-4 text-sm font-semibold text-[var(--primary-ink)]"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3" noValidate>
            {/* Hidden honeypot field */}
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="lead-website">Website</label>
              <input
                id="lead-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(event) => setWebsite(event.target.value)}
              />
            </div>

            <div>
              <label
                htmlFor="lead-email"
                className="mb-1 block text-xs font-semibold text-[var(--text)]"
              >
                Work email (required)
              </label>
              <input
                ref={emailInputRef}
                id="lead-email"
                type="email"
                required
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@company.com"
                className="min-h-[44px] w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-2 focus:outline-offset-1 focus:outline-[var(--focus)]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="lead-company"
                  className="mb-1 block text-xs font-semibold text-[var(--text)]"
                >
                  Company (optional)
                </label>
                <input
                  id="lead-company"
                  type="text"
                  maxLength={120}
                  value={companyName}
                  onChange={(event) => setCompanyName(event.target.value)}
                  className="min-h-[44px] w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-2 focus:outline-offset-1 focus:outline-[var(--focus)]"
                />
              </div>

              <div>
                <label
                  htmlFor="lead-role"
                  className="mb-1 block text-xs font-semibold text-[var(--text)]"
                >
                  Role (optional)
                </label>
                <input
                  id="lead-role"
                  type="text"
                  maxLength={120}
                  value={role}
                  onChange={(event) => setRole(event.target.value)}
                  className="min-h-[44px] w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-2 focus:outline-offset-1 focus:outline-[var(--focus)]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="lead-spend-band"
                className="mb-1 block text-xs font-semibold text-[var(--text)]"
              >
                Monthly LLM spend (optional)
              </label>
              <select
                id="lead-spend-band"
                value={spendBand}
                onChange={(event) =>
                  setSpendBand(event.target.value as SpendBand | "")
                }
                className="min-h-[44px] w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-2 focus:outline-offset-1 focus:outline-[var(--focus)]"
              >
                <option value="">Select a range</option>
                {SPEND_BAND_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-start gap-2.5 pt-1 text-xs text-[var(--text)]">
              <input
                type="checkbox"
                checked={wantsPriceAlerts}
                onChange={(event) => setWantsPriceAlerts(event.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[var(--primary)]"
              />
              <span>Notify me when major LLM API prices drop</span>
            </label>

            {errorMessage ? (
              <p
                role="alert"
                className="rounded-[6px] border border-[var(--danger)]/40 bg-red-50 px-3 py-2 text-xs text-red-900"
              >
                {errorMessage}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={isSubmitting || !email.trim()}
              aria-busy={isSubmitting}
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[6px] bg-[var(--primary)] px-4 text-sm font-semibold text-[var(--primary-ink)] transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Sending…" : "Send report"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

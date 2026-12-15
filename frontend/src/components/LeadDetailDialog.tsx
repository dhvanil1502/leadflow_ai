"use client";

import { useEffect, useRef } from "react";
import type { Lead, LeadStatus } from "@/types/lead";

interface LeadDetailDialogProps {
  lead: Lead | null;
  onClose: () => void;
  onCopyEmail: (lead: Lead) => void;
  onUpdateStatus: (leadId: string, status: LeadStatus) => void;
  onQueueCampaign: (lead: Lead) => void;
}

export default function LeadDetailDialog({
  lead,
  onClose,
  onCopyEmail,
  onUpdateStatus,
  onQueueCampaign,
}: LeadDetailDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (lead && !dialog.open) {
      dialog.showModal();
    } else if (!lead && dialog.open) {
      dialog.close();
    }
  }, [lead]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="lead-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          onClose();
        }
      }}
      className="m-auto w-[min(92vw,42rem)] rounded-2xl border border-slate-800 bg-slate-900 p-0 text-white shadow-2xl backdrop:bg-slate-950/75 backdrop:backdrop-blur-xs"
    >
      {lead && (
        <div className="flex flex-col">
          <div className="flex items-start justify-between gap-4 border-b border-slate-800 bg-gradient-to-r from-blue-600/20 to-indigo-900/20 px-6 py-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-blue-500/30 bg-blue-500/10 px-2.5 py-0.5 text-xs font-medium text-blue-300">
                  {lead.industry}
                </span>
                <span className="text-xs text-slate-400">{lead.location}</span>
              </div>
              <h2
                id="lead-dialog-title"
                className="mt-2 text-xl font-bold tracking-tight text-white"
              >
                {lead.company}
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                {lead.employeeRange} employees · ★ {lead.rating.toFixed(1)} (
                {lead.reviewCount} reviews)
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close lead details"
              className="rounded-lg border border-slate-700 bg-slate-800 p-2 text-slate-300 transition hover:border-slate-600 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              <svg
                aria-hidden="true"
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="space-y-5 px-6 py-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Decision Maker
                </p>
                <p className="mt-1.5 font-semibold text-white">
                  {lead.contactName}
                </p>
                <p className="text-sm text-slate-400">{lead.contactRole}</p>

                <div className="mt-3 space-y-2 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-slate-300">
                      {lead.email ?? "No direct email found"}
                    </span>
                    {lead.email && (
                      <button
                        type="button"
                        onClick={() => onCopyEmail(lead)}
                        className="shrink-0 rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-xs font-medium text-blue-300 transition hover:border-blue-500/50 hover:text-blue-200"
                      >
                        Copy
                      </button>
                    )}
                  </div>
                  <p className="text-slate-400">
                    {lead.phone
                      ? `${lead.countryCode} ${lead.phone}`
                      : "No phone listed"}
                  </p>
                  <p className="text-xs text-slate-400">
                    WhatsApp: {lead.whatsappName}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  AI Fit & Verification
                </p>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-3xl font-bold text-white">
                    {lead.aiScore}
                    <span className="text-sm font-normal text-slate-400">
                      /100
                    </span>
                  </span>
                  <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-200">
                    {lead.verificationStatus}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-400">
                  Source: {lead.emailStatusLabel}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Verified on {lead.verificationDate}
                </p>
                <div
                  aria-hidden="true"
                  className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-800"
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-400"
                    style={{ width: `${lead.aiScore}%` }}
                  />
                </div>
                {lead.website && (
                  <a
                    href={lead.website}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 transition hover:text-blue-300"
                  >
                    <span className="truncate">
                      {lead.website.replace(/^https?:\/\//, "")}
                    </span>
                    <span aria-hidden="true">↗</span>
                  </a>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Notes & Address
              </p>
              <p className="mt-2 text-sm leading-6 text-slate-200">
                {lead.aiSummary}
              </p>
              <p className="mt-2 text-xs text-slate-400">
                {[
                  lead.addressLine1,
                  lead.addressLine2,
                  lead.city,
                  lead.province,
                  lead.zip,
                  lead.country,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <span className="rounded-md border border-blue-500/30 bg-blue-500/10 px-2.5 py-1 text-xs text-blue-300">
                  {lead.contactType}
                </span>
                {lead.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs text-slate-300"
                  >
                    #{tag}
                  </span>
                ))}
                {lead.signals.map((signal) => (
                  <span
                    key={signal}
                    className="rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs text-slate-300"
                  >
                    {signal}
                  </span>
                ))}
              </div>
              {lead.sourceUrl && (
                <div className="mt-3 flex flex-wrap gap-3 border-t border-slate-800/80 pt-3">
                  {lead.sourceUrl.split(" | ").map((url, idx) => (
                    <a
                      key={url}
                      href={url.trim()}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-medium text-blue-400 transition hover:text-blue-300"
                    >
                      Source {idx + 1} ↗
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-slate-950/40 px-6 py-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateStatus(
                    lead.id,
                    lead.status === "saved" ? "new" : "saved"
                  )
                }
                className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:text-white"
              >
                {lead.status === "saved" ? "Saved in Pipeline" : "Save Lead"}
              </button>
              <button
                type="button"
                onClick={() => onUpdateStatus(lead.id, "contacted")}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:text-white"
              >
                Mark Contacted
              </button>
              <button
                type="button"
                onClick={() => onUpdateStatus(lead.id, "archived")}
                className="rounded-lg border border-slate-800 bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-400 transition hover:border-slate-700 hover:text-slate-200"
              >
                Archive
              </button>
            </div>

            <button
              type="button"
              onClick={() => onQueueCampaign(lead)}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              Add to Campaign
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}

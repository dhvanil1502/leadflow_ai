"use client";

import { useState } from "react";
import Link from "next/link";

interface NavItem {
  label: string;
  href: string;
  available: boolean;
  badge?: string;
}

const WORKSPACE_NAV_ITEMS: NavItem[] = [
  { label: "Home", href: "/", available: true },
  { label: "Lead Engine", href: "/lead-engine", available: true },
  { label: "Campaigns", href: "/campaigns", available: false, badge: "Soon" },
  { label: "Outreach", href: "/outreach", available: false, badge: "Soon" },
  { label: "Inbox", href: "/inbox", available: false, badge: "Soon" },
  { label: "Analytics", href: "/analytics", available: false, badge: "Soon" },
];

interface WorkspaceNavProps {
  activePath: string;
}

export default function WorkspaceNav({ activePath }: WorkspaceNavProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-lg px-1 py-1 text-xl font-bold tracking-tight text-white transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          >
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-900 text-sm font-bold text-white shadow-md shadow-blue-950/60"
            >
              LF
            </span>
            <span>
              LeadFlow<span className="text-blue-400"> AI</span>
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {WORKSPACE_NAV_ITEMS.map((item) => {
                const isCurrent = item.href === activePath;
                if (!item.available) {
                  return (
                    <li key={item.href}>
                      <span
                        aria-disabled="true"
                        title={`${item.label} page coming soon`}
                        className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-500"
                      >
                        <span>{item.label}</span>
                        {item.badge && (
                          <span className="rounded-full border border-slate-800 bg-slate-900 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                            {item.badge}
                          </span>
                        )}
                      </span>
                    </li>
                  );
                }

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={isCurrent ? "page" : undefined}
                      className={
                        isCurrent
                          ? "inline-flex items-center gap-2 rounded-lg border border-blue-500/40 bg-blue-600/15 px-3 py-2 text-sm font-semibold text-blue-300 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                          : "inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-900 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                      }
                    >
                      {isCurrent && (
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-full bg-blue-400"
                        />
                      )}
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="hidden items-center gap-2 sm:flex">
            <Link
              href="/"
              className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm font-medium text-slate-300 transition hover:border-slate-700 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              Register
            </Link>
          </div>

          <button
            type="button"
            aria-expanded={mobileMenuOpen}
            aria-controls="workspace-mobile-nav"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm font-medium text-slate-200 transition hover:border-slate-700 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 lg:hidden"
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
              {mobileMenuOpen ? (
                <path d="M18 6 6 18M6 6l12 12" />
              ) : (
                <path d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
            <span>Menu</span>
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          id="workspace-mobile-nav"
          aria-label="Mobile navigation"
          className="border-t border-slate-800 bg-slate-950 px-4 py-3 lg:hidden"
        >
          <ul className="space-y-1">
            {WORKSPACE_NAV_ITEMS.map((item) => {
              const isCurrent = item.href === activePath;
              if (!item.available) {
                return (
                  <li key={item.href}>
                    <span
                      aria-disabled="true"
                      className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-slate-500"
                    >
                      <span>{item.label}</span>
                      {item.badge && (
                        <span className="rounded-full border border-slate-800 bg-slate-900 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                          {item.badge}
                        </span>
                      )}
                    </span>
                  </li>
                );
              }

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isCurrent ? "page" : undefined}
                    onClick={() => setMobileMenuOpen(false)}
                    className={
                      isCurrent
                        ? "flex items-center justify-between rounded-lg border border-blue-500/40 bg-blue-600/15 px-3 py-2.5 text-sm font-semibold text-blue-300"
                        : "flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-900"
                    }
                  >
                    <span>{item.label}</span>
                    {isCurrent && (
                      <span className="text-xs font-medium text-blue-400">
                        Active
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-800 pt-3 sm:hidden">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2.5 text-center text-sm font-medium text-slate-200"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg bg-blue-600 px-3 py-2.5 text-center text-sm font-semibold text-white"
            >
              Register
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}

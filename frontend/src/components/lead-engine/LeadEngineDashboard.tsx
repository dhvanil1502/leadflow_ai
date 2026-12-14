"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { SyntheticEvent } from "react";
import WorkspaceNav from "@/components/WorkspaceNav";
import LeadDetailDialog from "@/components/LeadDetailDialog";
import {
  INDUSTRY_SUGGESTIONS,
  INITIAL_LEADS,
  LOCATION_SUGGESTIONS,
  SEARCH_PIPELINE_STAGES,
  SEARCH_PRESETS,
  matchLeadsBySearch,
} from "@/data/mockLeads";
import type {
  Lead,
  LeadFilters,
  LeadStatus,
  SortDirection,
  SortField,
  VerificationStatus,
} from "@/types/lead";

const DEFAULT_FILTERS: LeadFilters = {
  query: "",
  verification: "all",
  minScore: 0,
  status: "all",
  hasEmailOnly: false,
  hasWebsiteOnly: false,
};

const collator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: "base",
});

function VerificationBadge({ status }: { status: VerificationStatus }) {
  if (status === "verified") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-300">
        <span aria-hidden="true">✓</span>
        <span>Verified</span>
      </span>
    );
  }
  if (status === "risky") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-300">
        <span aria-hidden="true">!</span>
        <span>Risky</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-300">
      <span aria-hidden="true">–</span>
      <span>Unverified</span>
    </span>
  );
}

function PipelineStatusBadge({ status }: { status: LeadStatus }) {
  const styles: Record<LeadStatus, { classes: string; symbol: string; label: string }> = {
    new: {
      classes: "border-blue-500/30 bg-blue-500/10 text-blue-300",
      symbol: "●",
      label: "New",
    },
    saved: {
      classes: "border-indigo-500/40 bg-indigo-500/15 text-indigo-200",
      symbol: "★",
      label: "Saved",
    },
    contacted: {
      classes: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
      symbol: "↗",
      label: "Contacted",
    },
    archived: {
      classes: "border-slate-700 bg-slate-800/80 text-slate-400",
      symbol: "×",
      label: "Archived",
    },
  };

  const config = styles[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${config.classes}`}
    >
      <span aria-hidden="true">{config.symbol}</span>
      <span>{config.label}</span>
    </span>
  );
}

function SortChevron() {
  return (
    <svg
      aria-hidden="true"
      className="lead-sort-icon h-3.5 w-3.5 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m18 15-6-6-6 6" />
    </svg>
  );
}

export default function LeadEngineDashboard() {
  // Master lead store (updated by row/bulk actions)
  const [allLeads, setAllLeads] = useState<Lead[]>(INITIAL_LEADS);

  // Search bar inputs (draft) and committed search query
  const [locationInput, setLocationInput] = useState("");
  const [industryInput, setIndustryInput] = useState("");
  const [committedSearch, setCommittedSearch] = useState({
    location: "",
    industry: "",
  });

  // Search progress simulation state
  const [isSearching, setIsSearching] = useState(false);
  const [searchProgress, setSearchProgress] = useState(0);
  const [activeStageIndex, setActiveStageIndex] = useState(0);
  const [lastSearchNote, setLastSearchNote] = useState<string | null>(null);
  const searchTimersRef = useRef<number[]>([]);

  // Filters & sorting
  const [filters, setFilters] = useState<LeadFilters>(DEFAULT_FILTERS);
  const [sortField, setSortField] = useState<SortField>("aiScore");
  const [sortDirection, setSortDirection] = useState<SortDirection>("descending");
  const [sortAnnouncement, setSortAnnouncement] = useState("");

  // Selection, detail dialog, and action feedback
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [inspectedLeadId, setInspectedLeadId] = useState<string | null>(null);
  const [copiedLeadId, setCopiedLeadId] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const feedbackTimerRef = useRef<number | null>(null);

  function clearSearchTimers() {
    for (const timerId of searchTimersRef.current) {
      window.clearTimeout(timerId);
    }
    searchTimersRef.current = [];
  }

  useEffect(() => {
    return () => {
      clearSearchTimers();
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  function notifyAction(message: string) {
    setActionFeedback(message);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setActionFeedback(null);
    }, 4000);
  }

  function runDiscoverySearch(nextLocation: string, nextIndustry: string) {
    clearSearchTimers();
    setSelectedIds(new Set());
    setIsSearching(true);
    setSearchProgress(12);
    setActiveStageIndex(0);
    setLastSearchNote(null);

    const stepSchedule = [
      { delay: 320, progress: 38, stage: 1 },
      { delay: 700, progress: 68, stage: 2 },
      { delay: 1120, progress: 92, stage: 3 },
    ];

    for (const step of stepSchedule) {
      const id = window.setTimeout(() => {
        setSearchProgress(step.progress);
        setActiveStageIndex(step.stage);
      }, step.delay);
      searchTimersRef.current.push(id);
    }

    const completeId = window.setTimeout(() => {
      setSearchProgress(100);
      setCommittedSearch({
        location: nextLocation.trim(),
        industry: nextIndustry.trim(),
      });
      setIsSearching(false);
      const matchedCount = matchLeadsBySearch(
        allLeads,
        nextLocation,
        nextIndustry
      ).length;
      const scopeParts = [
        nextIndustry.trim() || "all industries",
        nextLocation.trim() || "all locations",
      ];
      setLastSearchNote(
        `Discovery finished for ${scopeParts.join(" in ")} — ${matchedCount} ${
          matchedCount === 1 ? "lead" : "leads"
        } matched.`
      );
    }, 1500);

    searchTimersRef.current.push(completeId);
  }

  function handleSearchSubmit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    runDiscoverySearch(locationInput, industryInput);
  }

  function handleCancelSearch() {
    clearSearchTimers();
    setIsSearching(false);
    setSearchProgress(0);
    setActiveStageIndex(0);
    setLastSearchNote("Lead search cancelled. Showing previous results.");
  }

  function handleApplyPreset(location: string, industry: string) {
    setLocationInput(location);
    setIndustryInput(industry);
    setFilters(DEFAULT_FILTERS);
    runDiscoverySearch(location, industry);
  }

  function handleResetAll() {
    clearSearchTimers();
    setIsSearching(false);
    setSearchProgress(0);
    setLocationInput("");
    setIndustryInput("");
    setCommittedSearch({ location: "", industry: "" });
    setFilters(DEFAULT_FILTERS);
    setSelectedIds(new Set());
    setLastSearchNote(null);
  }

  // Leads matching the committed Location + Industry search
  const searchedLeads = useMemo(() => {
    return matchLeadsBySearch(
      allLeads,
      committedSearch.location,
      committedSearch.industry
    );
  }, [allLeads, committedSearch]);

  // Leads after applying the Filter panel
  const filteredLeads = useMemo(() => {
    const q = filters.query.trim().toLowerCase();

    return searchedLeads.filter((lead) => {
      if (q) {
        const haystack =
          `${lead.company} ${lead.contactName} ${lead.email ?? ""} ${lead.industry} ${lead.location}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (
        filters.verification !== "all" &&
        lead.verificationStatus !== filters.verification
      ) {
        return false;
      }
      if (lead.aiScore < filters.minScore) {
        return false;
      }
      if (filters.status !== "all" && lead.status !== filters.status) {
        return false;
      }
      if (filters.hasEmailOnly && !lead.email) {
        return false;
      }
      if (filters.hasWebsiteOnly && !lead.website) {
        return false;
      }
      return true;
    });
  }, [searchedLeads, filters]);

  // Sorted leads for the table
  const sortedLeads = useMemo(() => {
    const factor = sortDirection === "ascending" ? 1 : -1;
    const copy = [...filteredLeads];
    copy.sort((a, b) => {
      if (sortField === "aiScore") {
        return factor * (a.aiScore - b.aiScore);
      }
      return factor * collator.compare(a[sortField], b[sortField]);
    });
    return copy;
  }, [filteredLeads, sortField, sortDirection]);

  // Summary metrics computed from searchedLeads
  const summaryStats = useMemo(() => {
    const total = searchedLeads.length;
    const verifiedCount = searchedLeads.filter(
      (lead) => lead.verificationStatus === "verified"
    ).length;
    const highIntentCount = searchedLeads.filter(
      (lead) => lead.aiScore >= 80
    ).length;
    const pipelineReadyCount = searchedLeads.filter(
      (lead) => lead.status === "saved" || lead.status === "contacted"
    ).length;
    const avgScore =
      total > 0
        ? Math.round(
            searchedLeads.reduce((sum, lead) => sum + lead.aiScore, 0) / total
          )
        : 0;
    const verifiedPct =
      total > 0 ? Math.round((verifiedCount / total) * 100) : 0;

    return {
      total,
      verifiedCount,
      verifiedPct,
      highIntentCount,
      avgScore,
      pipelineReadyCount,
    };
  }, [searchedLeads]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.query.trim()) count += 1;
    if (filters.verification !== "all") count += 1;
    if (filters.minScore > 0) count += 1;
    if (filters.status !== "all") count += 1;
    if (filters.hasEmailOnly) count += 1;
    if (filters.hasWebsiteOnly) count += 1;
    return count;
  }, [filters]);

  const inspectedLead = useMemo(
    () => allLeads.find((lead) => lead.id === inspectedLeadId) ?? null,
    [allLeads, inspectedLeadId]
  );

  const visibleSelectedCount = useMemo(
    () => sortedLeads.filter((lead) => selectedIds.has(lead.id)).length,
    [sortedLeads, selectedIds]
  );

  const allVisibleSelected =
    sortedLeads.length > 0 && visibleSelectedCount === sortedLeads.length;

  function handleSort(field: SortField, label: string) {
    const nextDirection: SortDirection =
      sortField === field
        ? sortDirection === "ascending"
          ? "descending"
          : "ascending"
        : field === "aiScore"
          ? "descending"
          : "ascending";

    setSortField(field);
    setSortDirection(nextDirection);
    setSortAnnouncement(
      `Sorted by ${label}, ${nextDirection}, ${sortedLeads.length} leads`
    );
  }

  function handleToggleSelectAll() {
    if (allVisibleSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const lead of sortedLeads) next.delete(lead.id);
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const lead of sortedLeads) next.add(lead.id);
        return next;
      });
    }
  }

  function handleToggleRow(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleUpdateLeadStatus(leadId: string, status: LeadStatus) {
    setAllLeads((prev) =>
      prev.map((lead) => (lead.id === leadId ? { ...lead, status } : lead))
    );
    const target = allLeads.find((l) => l.id === leadId);
    if (target) {
      notifyAction(`Updated ${target.company} status to "${status}".`);
    }
  }

  function handleBulkStatus(status: LeadStatus) {
    const count = selectedIds.size;
    if (count === 0) return;

    setAllLeads((prev) =>
      prev.map((lead) => (selectedIds.has(lead.id) ? { ...lead, status } : lead))
    );
    notifyAction(
      `Updated ${count} ${count === 1 ? "lead" : "leads"} to "${status}".`
    );
  }

  function handleBulkVerify() {
    const count = selectedIds.size;
    if (count === 0) return;

    setAllLeads((prev) =>
      prev.map((lead) =>
        selectedIds.has(lead.id) && lead.email
          ? {
              ...lead,
              verificationStatus: "verified",
              emailStatusLabel: "Verified in Lead Engine",
            }
          : lead
      )
    );
    notifyAction(
      `Verified email deliverability for ${count} selected ${
        count === 1 ? "lead" : "leads"
      }.`
    );
  }

  function handleQueueCampaign(singleLead?: Lead) {
    if (singleLead) {
      setAllLeads((prev) =>
        prev.map((lead) =>
          lead.id === singleLead.id ? { ...lead, status: "saved" } : lead
        )
      );
      notifyAction(`Queued ${singleLead.company} for outreach campaign.`);
      return;
    }

    const count = selectedIds.size;
    if (count === 0) return;
    setAllLeads((prev) =>
      prev.map((lead) =>
        selectedIds.has(lead.id) ? { ...lead, status: "saved" } : lead
      )
    );
    notifyAction(
      `Queued ${count} ${count === 1 ? "lead" : "leads"} for outreach campaign.`
    );
  }

  async function handleCopyEmail(lead: Lead) {
    if (!lead.email) return;
    try {
      await navigator.clipboard.writeText(lead.email);
      setCopiedLeadId(lead.id);
      notifyAction(`Copied ${lead.email} to clipboard.`);
      window.setTimeout(() => {
        setCopiedLeadId((prev) => (prev === lead.id ? null : prev));
      }, 2000);
    } catch {
      notifyAction(`Email for ${lead.company}: ${lead.email}`);
    }
  }

  function handleExportCsv() {
    const targetLeads =
      selectedIds.size > 0
        ? sortedLeads.filter((lead) => selectedIds.has(lead.id))
        : sortedLeads;

    if (targetLeads.length === 0) {
      notifyAction("No leads available to export.");
      return;
    }

    const headers = [
      "Name",
      "Email",
      "Phone",
      "Company Name",
      "Designation",
      "Industry",
      "Contact Type",
      "Email Status",
      "Tags",
      "Notes",
      "Address Line 1",
      "Address Line 2",
      "City",
      "Province",
      "ZIP",
      "Country",
      "Country Code",
      "WhatsApp Name",
      "Source URL",
      "Verification Date",
    ];

    const escapeCsv = (value: string | number | null) => {
      const str = String(value ?? "");
      if (str.includes(",") || str.includes('"') || str.includes("\n")) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const rows = targetLeads.map((lead) =>
      [
        lead.contactName,
        lead.email,
        lead.phone,
        lead.company,
        lead.contactRole,
        lead.industry,
        lead.contactType,
        lead.emailStatusLabel,
        lead.tags.join(", "),
        lead.aiSummary,
        lead.addressLine1,
        lead.addressLine2,
        lead.city,
        lead.province,
        lead.zip,
        lead.country,
        lead.countryCode,
        lead.whatsappName,
        lead.sourceUrl,
        lead.verificationDate,
      ]
        .map(escapeCsv)
        .join(",")
    );

    const csvContent = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "leadflow-ai-leads.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    notifyAction(
      `Exported ${targetLeads.length} ${
        targetLeads.length === 1 ? "lead" : "leads"
      } to CSV.`
    );
  }

  const hasActiveSearchScope =
    committedSearch.location.length > 0 || committedSearch.industry.length > 0;

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <WorkspaceNav activePath="/lead-engine" />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        {/* Lead Engine Header + Discovery Search Bars */}
        <section
          aria-labelledby="lead-engine-heading"
          className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl"
        >
          <div className="border-b border-slate-800 bg-gradient-to-r from-blue-600/20 via-indigo-900/25 to-slate-900 px-6 py-6 sm:px-8">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-300">
                  AI Lead Discovery Engine
                </p>
                <h1
                  id="lead-engine-heading"
                  className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl"
                >
                  Lead Engine Dashboard
                </h1>
                <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-300">
                  Search target businesses across India by location and
                  industry, track live enrichment and verification progress, and
                  push qualified leads directly into outreach.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleApplyPreset("Atlantis", "Quantum Robotics")
                  }
                  className="rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                >
                  Preview Empty Search
                </button>
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                >
                  Reset Workspace
                </button>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8">
            <search>
              <form
                onSubmit={handleSearchSubmit}
                aria-labelledby="lead-engine-heading"
                className="grid gap-4 lg:grid-cols-12 lg:items-end"
              >
                {/* 1. Location Search Bar */}
                <div className="lg:col-span-5">
                  <label
                    htmlFor="search-location"
                    className="mb-2 block text-sm font-medium text-slate-200"
                  >
                    1. Location
                  </label>
                  <div className="relative">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-slate-400"
                    >
                      <svg
                        className="h-4 w-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                        <circle cx="12" cy="10" r="3" />
                      </svg>
                    </span>
                    <input
                      id="search-location"
                      name="location"
                      type="search"
                      list="location-suggestions"
                      value={locationInput}
                      onChange={(e) => setLocationInput(e.target.value)}
                      placeholder="City, district, or state in India (e.g., Pune, Pimpri-Chinchwad)"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      enterKeyHint="search"
                      className="min-h-12 w-full rounded-lg border border-slate-700 bg-slate-800 py-3 pr-10 pl-10 text-base text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 sm:text-sm"
                    />
                    {locationInput && (
                      <button
                        type="button"
                        aria-label="Clear location"
                        onClick={() => setLocationInput("")}
                        className="absolute inset-y-0 right-2 flex items-center px-2 text-xs text-slate-400 hover:text-white"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <datalist id="location-suggestions">
                    {LOCATION_SUGGESTIONS.map((loc) => (
                      <option key={loc} value={loc} />
                    ))}
                  </datalist>
                </div>

                {/* 2. Industry Search Bar */}
                <div className="lg:col-span-5">
                  <label
                    htmlFor="search-industry"
                    className="mb-2 block text-sm font-medium text-slate-200"
                  >
                    2. Industry
                  </label>
                  <div className="relative">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-slate-400"
                    >
                      <svg
                        className="h-4 w-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z" />
                        <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" />
                        <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2" />
                        <path d="M10 6h4M10 10h4M10 14h4M10 18h4" />
                      </svg>
                    </span>
                    <input
                      id="search-industry"
                      name="industry"
                      type="search"
                      list="industry-suggestions"
                      value={industryInput}
                      onChange={(e) => setIndustryInput(e.target.value)}
                      placeholder="Niche or vertical (e.g., Dental Clinics, B2B SaaS)"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      enterKeyHint="search"
                      className="min-h-12 w-full rounded-lg border border-slate-700 bg-slate-800 py-3 pr-10 pl-10 text-base text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 sm:text-sm"
                    />
                    {industryInput && (
                      <button
                        type="button"
                        aria-label="Clear industry"
                        onClick={() => setIndustryInput("")}
                        className="absolute inset-y-0 right-2 flex items-center px-2 text-xs text-slate-400 hover:text-white"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <datalist id="industry-suggestions">
                    {INDUSTRY_SUGGESTIONS.map((ind) => (
                      <option key={ind} value={ind} />
                    ))}
                  </datalist>
                </div>

                <div className="flex gap-2 lg:col-span-2">
                  <button
                    type="submit"
                    disabled={isSearching}
                    className="min-h-12 w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSearching ? "Searching..." : "Search Leads"}
                  </button>
                </div>
              </form>
            </search>

            {/* Quick Presets */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-400">
                Quick targets:
              </span>
              {SEARCH_PRESETS.map((preset) => {
                const isActive =
                  committedSearch.location.toLowerCase() ===
                    preset.location.toLowerCase() &&
                  committedSearch.industry.toLowerCase() ===
                    preset.industry.toLowerCase();

                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      handleApplyPreset(preset.location, preset.industry)
                    }
                    className={
                      isActive
                        ? "rounded-full border border-blue-500/50 bg-blue-600/20 px-3 py-1 text-xs font-semibold text-blue-200 transition"
                        : "rounded-full border border-slate-700 bg-slate-800/80 px-3 py-1 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
                    }
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Search Progress Panel */}
        {(isSearching || lastSearchNote) && (
          <section
            aria-label="Search progress"
            className="rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-lg sm:p-6"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className={
                    isSearching
                      ? "h-2.5 w-2.5 animate-pulse rounded-full bg-blue-400"
                      : "h-2.5 w-2.5 rounded-full bg-emerald-400"
                  }
                />
                <div role="status" aria-live="polite">
                  <p className="text-sm font-semibold text-white">
                    {isSearching
                      ? `Running Lead Engine (${searchProgress}%)`
                      : "Search Pipeline Complete"}
                  </p>
                  <p className="text-xs text-slate-400">
                    {isSearching
                      ? SEARCH_PIPELINE_STAGES[activeStageIndex]?.detail
                      : lastSearchNote}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {isSearching ? (
                  <button
                    type="button"
                    onClick={handleCancelSearch}
                    className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:text-white"
                  >
                    Cancel search
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setLastSearchNote(null)}
                    className="rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-1.5 text-xs font-medium text-slate-400 transition hover:text-slate-200"
                  >
                    Dismiss
                  </button>
                )}
              </div>
            </div>

            {isSearching && (
              <>
                <div className="mt-4">
                  <label htmlFor="lead-search-progress" className="sr-only">
                    Lead discovery progress
                  </label>
                  <progress
                    id="lead-search-progress"
                    value={searchProgress}
                    max={100}
                    className="sr-only"
                  >
                    {searchProgress}%
                  </progress>
                  <div
                    aria-hidden="true"
                    className="h-2 w-full overflow-hidden rounded-full bg-slate-800"
                  >
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-400 transition-all duration-300"
                      style={{ width: `${searchProgress}%` }}
                    />
                  </div>
                </div>

                <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {SEARCH_PIPELINE_STAGES.map((stage, index) => {
                    const isDone = index < activeStageIndex;
                    const isCurrent = index === activeStageIndex;

                    return (
                      <li
                        key={stage.id}
                        className={
                          isCurrent
                            ? "rounded-xl border border-blue-500/40 bg-blue-950/30 p-3"
                            : isDone
                              ? "rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3"
                              : "rounded-xl border border-slate-800 bg-slate-950/50 p-3 opacity-60"
                        }
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                          <span
                            className={
                              isCurrent
                                ? "text-blue-300"
                                : isDone
                                  ? "text-emerald-300"
                                  : "text-slate-400"
                            }
                          >
                            Step {index + 1}
                          </span>
                          <span aria-hidden="true">
                            {isDone ? "✓" : isCurrent ? "•••" : "○"}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-medium text-slate-200">
                          {stage.label}
                        </p>
                      </li>
                    );
                  })}
                </ol>
              </>
            )}
          </section>
        )}

        {/* Lead Summary Cards */}
        <section aria-labelledby="lead-summary-heading">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2
              id="lead-summary-heading"
              className="text-sm font-semibold uppercase tracking-wider text-slate-400"
            >
              Lead Summary
            </h2>
            <p className="text-xs text-slate-400">
              Scope:{" "}
              <span className="font-medium text-slate-200">
                {hasActiveSearchScope
                  ? `${committedSearch.industry || "All industries"} · ${
                      committedSearch.location || "All locations"
                    }`
                  : "All discovered leads"}
              </span>
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <article className="rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-lg">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Total Leads Found
              </p>
              <p className="mt-2 text-3xl font-bold tracking-tight text-white">
                {summaryStats.total}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {filteredLeads.length} currently shown after filters
              </p>
            </article>

            <article className="rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-lg">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Verified Emails
              </p>
              <p className="mt-2 text-3xl font-bold tracking-tight text-emerald-300">
                {summaryStats.verifiedCount}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {summaryStats.verifiedPct}% deliverability confidence
              </p>
            </article>

            <article className="rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-lg">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                High-Intent (80+)
              </p>
              <p className="mt-2 text-3xl font-bold tracking-tight text-blue-300">
                {summaryStats.highIntentCount}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Average AI fit score: {summaryStats.avgScore}/100
              </p>
            </article>

            <article className="rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-lg">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Pipeline Ready
              </p>
              <p className="mt-2 text-3xl font-bold tracking-tight text-indigo-300">
                {summaryStats.pipelineReadyCount}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Saved or contacted in workspace
              </p>
            </article>
          </div>
        </section>

        {/* Filters Panel */}
        <section
          aria-labelledby="filters-heading"
          className="rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-lg sm:p-6"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <h2
                id="filters-heading"
                className="text-base font-semibold text-white"
              >
                Filters
              </h2>
              {activeFilterCount > 0 && (
                <span className="rounded-full border border-blue-500/40 bg-blue-600/20 px-2.5 py-0.5 text-xs font-semibold text-blue-200">
                  {activeFilterCount} active
                </span>
              )}
            </div>

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={() => setFilters(DEFAULT_FILTERS)}
                className="text-xs font-semibold text-blue-400 transition hover:text-blue-300"
              >
                Clear all filters
              </button>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="filter-keyword"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Filter by keyword
              </label>
              <input
                id="filter-keyword"
                name="filterKeyword"
                type="search"
                value={filters.query}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, query: e.target.value }))
                }
                placeholder="Company, contact, or email..."
                className="min-h-11 w-full rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="filter-verification"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Email Verification
              </label>
              <select
                id="filter-verification"
                name="verification"
                value={filters.verification}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    verification: e.target.value as LeadFilters["verification"],
                  }))
                }
                className="min-h-11 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="all">All verification states</option>
                <option value="verified">Verified only</option>
                <option value="risky">Risky</option>
                <option value="unverified">Unverified</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-score"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Minimum AI Score
              </label>
              <select
                id="filter-score"
                name="minScore"
                value={filters.minScore}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    minScore: Number(e.target.value),
                  }))
                }
                className="min-h-11 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              >
                <option value={0}>Any score</option>
                <option value={70}>70+ (Qualified)</option>
                <option value={80}>80+ (High Intent)</option>
                <option value={90}>90+ (Top ICP Match)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-status"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Lead Pipeline Status
              </label>
              <select
                id="filter-status"
                name="status"
                value={filters.status}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    status: e.target.value as LeadFilters["status"],
                  }))
                }
                className="min-h-11 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="all">All statuses</option>
                <option value="new">New</option>
                <option value="saved">Saved</option>
                <option value="contacted">Contacted</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-6 border-t border-slate-800 pt-4">
            <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-slate-300">
              <input
                type="checkbox"
                checked={filters.hasEmailOnly}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    hasEmailOnly: e.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-slate-600 accent-blue-500"
              />
              <span>Has email address</span>
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-slate-300">
              <input
                type="checkbox"
                checked={filters.hasWebsiteOnly}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    hasWebsiteOnly: e.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-slate-600 accent-blue-500"
              />
              <span>Has website</span>
            </label>
          </div>
        </section>

        {/* Action Feedback Banner */}
        {actionFeedback && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-between gap-3 rounded-xl border border-blue-500/40 bg-blue-950/50 px-4 py-3 text-sm text-blue-100"
          >
            <span>{actionFeedback}</span>
            <button
              type="button"
              onClick={() => setActionFeedback(null)}
              className="text-xs font-semibold text-blue-300 hover:text-white"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Lead Actions + Lead List / Empty Results */}
        <section
          aria-labelledby="lead-list-heading"
          className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl"
        >
          {/* Bulk Lead Actions Toolbar */}
          <div className="flex flex-col gap-3 border-b border-slate-800 bg-slate-900/95 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <h2
                id="lead-list-heading"
                className="text-base font-semibold text-white"
              >
                Lead List
              </h2>
              <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-slate-300">
                {sortedLeads.length}{" "}
                {sortedLeads.length === 1 ? "result" : "results"}
              </span>
              {selectedIds.size > 0 && (
                <span className="rounded-full border border-blue-500/40 bg-blue-600/20 px-2.5 py-0.5 text-xs font-semibold text-blue-200">
                  {selectedIds.size} selected
                </span>
              )}
            </div>

            <div
              role="toolbar"
              aria-label="Lead actions"
              className="flex flex-wrap items-center gap-2"
            >
              <button
                type="button"
                disabled={selectedIds.size === 0}
                onClick={() => handleBulkStatus("saved")}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-45"
              >
                Save Selected
              </button>
              <button
                type="button"
                disabled={selectedIds.size === 0}
                onClick={() => handleQueueCampaign()}
                className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-45"
              >
                Add to Campaign
              </button>
              <button
                type="button"
                disabled={selectedIds.size === 0}
                onClick={handleBulkVerify}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-45"
              >
                Verify Emails
              </button>
              <button
                type="button"
                disabled={sortedLeads.length === 0}
                onClick={handleExportCsv}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-45"
              >
                {selectedIds.size > 0
                  ? `Export Selected (${selectedIds.size})`
                  : "Export CSV"}
              </button>
              {selectedIds.size > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => handleBulkStatus("archived")}
                    className="rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs font-medium text-slate-400 transition hover:border-slate-700 hover:text-slate-200"
                  >
                    Archive
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedIds(new Set())}
                    className="px-2 py-2 text-xs font-medium text-slate-400 hover:text-white"
                  >
                    Clear selection
                  </button>
                </>
              )}
            </div>
          </div>

          <div role="status" aria-live="polite" className="sr-only">
            {sortAnnouncement}
          </div>

          {/* Lead List Table OR Empty Results State */}
          {sortedLeads.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-800 bg-slate-950 text-slate-400">
                <svg
                  aria-hidden="true"
                  className="h-7 w-7"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                  <path d="M8 11h6" />
                </svg>
              </div>

              <h3 className="mt-4 text-lg font-semibold text-white">
                {activeFilterCount > 0 && searchedLeads.length > 0
                  ? "No leads match your active filters"
                  : "No leads found for this search"}
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-400">
                {activeFilterCount > 0 && searchedLeads.length > 0
                  ? `You have ${searchedLeads.length} discovered leads in this search, but your current filters excluded all of them.`
                  : hasActiveSearchScope
                    ? `No business profiles matched "${
                        committedSearch.industry || "any industry"
                      }" in "${
                        committedSearch.location || "any location"
                      }". Try broadening the location or switching industries.`
                    : "Enter a target Location and Industry above to discover verified business leads."}
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setFilters(DEFAULT_FILTERS)}
                    className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500"
                  >
                    Clear all filters
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleApplyPreset("", "")}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:text-white"
                >
                  Show all sample leads
                </button>

                <button
                  type="button"
                  onClick={() => handleApplyPreset("Pune", "Logistics")}
                  className="rounded-lg border border-slate-800 bg-slate-950/60 px-4 py-2.5 text-sm font-medium text-blue-300 transition hover:border-blue-500/40 hover:text-blue-200"
                >
                  Try Logistics · Pune
                </button>
              </div>
            </div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="lead-list-heading"
              className="lead-table-wrapper"
            >
              <span id="sortable-col-hint" className="sr-only">
                Sortable column
              </span>
              <table className="lead-table text-left text-sm">
                <caption className="sr-only">
                  Discovered B2B leads with contact verification, AI score, and
                  outreach actions
                </caption>
                <thead className="bg-slate-950/95 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <tr className="border-b border-slate-800">
                    <th scope="col" className="w-12 px-4 py-3.5">
                      <input
                        type="checkbox"
                        aria-label="Select all visible leads"
                        checked={allVisibleSelected}
                        onChange={handleToggleSelectAll}
                        className="h-4 w-4 rounded border-slate-600 accent-blue-500"
                      />
                    </th>
                    <th
                      scope="col"
                      aria-sort={
                        sortField === "company" ? sortDirection : undefined
                      }
                      className="min-w-60 border-b border-slate-800"
                    >
                      <button
                        type="button"
                        aria-describedby="sortable-col-hint"
                        onClick={() => handleSort("company", "Business")}
                        className="lead-sort-button"
                      >
                        <span>Business</span>
                        <SortChevron />
                      </button>
                    </th>
                    <th
                      scope="col"
                      aria-sort={
                        sortField === "location" ? sortDirection : undefined
                      }
                      className="min-w-36 border-b border-slate-800"
                    >
                      <button
                        type="button"
                        aria-describedby="sortable-col-hint"
                        onClick={() => handleSort("location", "Location")}
                        className="lead-sort-button"
                      >
                        <span>Location</span>
                        <SortChevron />
                      </button>
                    </th>
                    <th
                      scope="col"
                      className="min-w-64 border-b border-slate-800 px-4 py-3.5"
                    >
                      Contact & Verification
                    </th>
                    <th
                      scope="col"
                      aria-sort={
                        sortField === "aiScore" ? sortDirection : undefined
                      }
                      className="min-w-32 border-b border-slate-800"
                    >
                      <button
                        type="button"
                        aria-describedby="sortable-col-hint"
                        onClick={() => handleSort("aiScore", "AI Score")}
                        className="lead-sort-button"
                      >
                        <span>AI Score</span>
                        <SortChevron />
                      </button>
                    </th>
                    <th
                      scope="col"
                      aria-sort={
                        sortField === "status" ? sortDirection : undefined
                      }
                      className="min-w-32 border-b border-slate-800"
                    >
                      <button
                        type="button"
                        aria-describedby="sortable-col-hint"
                        onClick={() => handleSort("status", "Status")}
                        className="lead-sort-button"
                      >
                        <span>Status</span>
                        <SortChevron />
                      </button>
                    </th>
                    <th
                      scope="col"
                      className="min-w-44 border-b border-slate-800 px-4 py-3.5 text-right"
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {sortedLeads.map((lead) => {
                    const isSelected = selectedIds.has(lead.id);

                    return (
                      <tr
                        key={lead.id}
                        className={
                          isSelected
                            ? "bg-blue-950/25 transition hover:bg-blue-950/35"
                            : "transition hover:bg-slate-800/40"
                        }
                      >
                        <td data-label="Select" className="px-4 py-4 align-top">
                          <input
                            type="checkbox"
                            aria-label={`Select ${lead.company}`}
                            checked={isSelected}
                            onChange={() => handleToggleRow(lead.id)}
                            className="mt-1 h-4 w-4 rounded border-slate-600 accent-blue-500"
                          />
                        </td>

                        <th
                          scope="row"
                          className="px-4 py-4 text-left align-top font-normal"
                        >
                          <button
                            type="button"
                            onClick={() => setInspectedLeadId(lead.id)}
                            className="text-left font-semibold text-white transition hover:text-blue-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                          >
                            {lead.company}
                          </button>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                            <span>{lead.industry}</span>
                            {lead.website && (
                              <a
                                href={lead.website}
                                target="_blank"
                                rel="noreferrer"
                                className="truncate text-blue-400 hover:text-blue-300"
                              >
                                {lead.website.replace(/^https?:\/\//, "")}
                              </a>
                            )}
                          </div>
                        </th>

                        <td
                          data-label="Location"
                          className="px-4 py-4 align-top text-slate-300"
                        >
                          <div>
                            <p className="font-medium text-slate-200">
                              {lead.location}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-400">
                              {lead.zip
                                ? `${lead.zip} · ${lead.employeeRange} staff`
                                : `${lead.employeeRange} staff`}
                            </p>
                          </div>
                        </td>

                        <td
                          data-label="Contact"
                          className="px-4 py-4 align-top"
                        >
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <span className="font-medium text-slate-200">
                                {lead.contactName}
                              </span>
                              <span className="text-xs text-slate-400">
                                · {lead.contactRole}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <VerificationBadge
                                status={lead.verificationStatus}
                              />
                              {lead.email ? (
                                <button
                                  type="button"
                                  onClick={() => handleCopyEmail(lead)}
                                  title="Copy email address"
                                  className="max-w-48 truncate text-xs text-slate-300 underline decoration-slate-600 underline-offset-2 transition hover:text-blue-300"
                                >
                                  {copiedLeadId === lead.id
                                    ? "Copied email!"
                                    : lead.email}
                                </button>
                              ) : (
                                <span className="text-xs text-slate-500">
                                  No email extracted
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        <td
                          data-label="AI Score"
                          className="px-4 py-4 align-top"
                        >
                          <div className="flex flex-col gap-1.5">
                            <span className="font-semibold text-white">
                              {lead.aiScore}
                              <span className="text-xs font-normal text-slate-400">
                                /100
                              </span>
                            </span>
                            <div
                              aria-hidden="true"
                              className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-800"
                            >
                              <div
                                className={
                                  lead.aiScore >= 85
                                    ? "h-full rounded-full bg-emerald-400"
                                    : lead.aiScore >= 75
                                      ? "h-full rounded-full bg-blue-400"
                                      : "h-full rounded-full bg-amber-400"
                                }
                                style={{ width: `${lead.aiScore}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        <td
                          data-label="Status"
                          className="px-4 py-4 align-top"
                        >
                          <PipelineStatusBadge status={lead.status} />
                        </td>

                        <td
                          data-label="Actions"
                          className="px-4 py-4 text-right align-top"
                        >
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setInspectedLeadId(lead.id)}
                              className="rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:text-white"
                            >
                              Inspect
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateLeadStatus(
                                  lead.id,
                                  lead.status === "saved" ? "new" : "saved"
                                )
                              }
                              className="rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-blue-500/50 hover:text-blue-200"
                            >
                              {lead.status === "saved" ? "Saved" : "Save"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleQueueCampaign(lead)}
                              className="rounded-md bg-blue-600/20 px-2.5 py-1.5 text-xs font-semibold text-blue-300 transition hover:bg-blue-600 hover:text-white"
                            >
                              Queue
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      <LeadDetailDialog
        lead={inspectedLead}
        onClose={() => setInspectedLeadId(null)}
        onCopyEmail={handleCopyEmail}
        onUpdateStatus={handleUpdateLeadStatus}
        onQueueCampaign={handleQueueCampaign}
      />
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import LeadMap, { CityCluster } from "./LeadMap";

const MOCK_USER = {
  name: "Aarav Mehta",
  email: "aarav@company.com",
  location: "Bengaluru, India",
  plan: "PRO WORKSPACE",
};

const CITY_CLUSTERS: CityCluster[] = [
  {
    id: "delhi",
    city: "Delhi NCR",
    leads: 244,
    enriched: 189,
    replied: 29,
    avgFit: 86,
    lat: 28.6139,
    lng: 77.209,
    labelSide: "top",
    topIndustries: ["Manufacturing", "EdTech", "B2B SaaS"],
    topLead: {
      initials: "VM",
      name: "Vikram Malhotra",
      company: "Apex Manufacturing, Delhi",
      status: "Contacted",
    },
  },
  {
    id: "mumbai",
    city: "Mumbai",
    leads: 284,
    enriched: 215,
    replied: 36,
    avgFit: 89,
    lat: 19.076,
    lng: 72.8777,
    labelSide: "left",
    topIndustries: ["FinTech", "Healthcare", "Retail"],
    topLead: {
      initials: "AV",
      name: "Ananya Verma",
      company: "Bloom Dental Studio, Mumbai",
      status: "Replied",
    },
  },
  {
    id: "pune",
    city: "Pune",
    leads: 180,
    enriched: 148,
    replied: 24,
    avgFit: 88,
    lat: 18.5204,
    lng: 73.8567,
    labelSide: "right",
    topIndustries: ["Logistics", "IT Services", "Auto"],
    topLead: {
      initials: "RD",
      name: "Rohan Deshmukh",
      company: "Vertex Logistics, Pune",
      status: "Enriched",
    },
  },
  {
    id: "hyderabad",
    city: "Hyderabad",
    leads: 100,
    enriched: 78,
    replied: 14,
    avgFit: 85,
    lat: 17.385,
    lng: 78.4867,
    labelSide: "right",
    topIndustries: ["Pharma", "Cloud", "EdTech"],
    topLead: {
      initials: "SR",
      name: "Sneha Rao",
      company: "Zeta Tech Labs, Hyderabad",
      status: "Replied",
    },
  },
  {
    id: "bengaluru",
    city: "Bengaluru",
    leads: 342,
    enriched: 268,
    replied: 42,
    avgFit: 91,
    lat: 12.9716,
    lng: 77.5946,
    labelSide: "left",
    topIndustries: ["EdTech", "Logistics", "SaaS"],
    topLead: {
      initials: "PN",
      name: "Priya Nair",
      company: "Oakridge International, Bengaluru",
      status: "Enriched",
    },
  },
  {
    id: "chennai",
    city: "Chennai",
    leads: 134,
    enriched: 102,
    replied: 19,
    avgFit: 84,
    lat: 13.0827,
    lng: 80.2707,
    labelSide: "right",
    topIndustries: ["Education", "SaaS", "Manufacturing"],
    topLead: {
      initials: "KM",
      name: "Karthik M.",
      company: "Astra Edu Services, Chennai",
      status: "New",
    },
  },
];

export default function DashboardPage() {
  const [activeCityId, setActiveCityId] = useState("bengaluru");

  const activeCluster =
    CITY_CLUSTERS.find((item) => item.id === activeCityId) || CITY_CLUSTERS[4];

  const totalLeads = CITY_CLUSTERS.reduce((sum, item) => sum + item.leads, 0);
  const totalEnriched = CITY_CLUSTERS.reduce(
    (sum, item) => sum + item.enriched,
    0
  );
  const totalReplied = CITY_CLUSTERS.reduce(
    (sum, item) => sum + item.replied,
    0
  );

  return (
    <div className="min-h-screen bg-[#0B0F1A] text-slate-100 flex">
      {/* Pinned Left Sidebar */}
      <aside className="hidden sm:flex w-64 shrink-0 sticky top-0 h-screen flex-col justify-between border-r border-slate-800/80 bg-[#0E1322] p-5">
        <div>
          {/* Brand Logo */}
          <div className="flex items-center gap-3 px-2 mb-8">
            <div className="w-9 h-9 rounded-xl bg-[#6366F1] flex items-center justify-center text-white shadow-lg shadow-indigo-600/30">
              <svg
                viewBox="0 0 24 24"
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
              </svg>
            </div>
            <span className="text-lg font-bold tracking-tight">
              LeadFlow <span className="text-indigo-400">AI</span>
            </span>
          </div>

          {/* Primary Navigation */}
          <nav className="space-y-1.5 text-sm font-medium">
            {/* Active: Dashboard */}
            <Link
              href="/dashboard"
              className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#6366F1]/15 text-indigo-300 border border-indigo-500/25"
            >
              <span className="flex items-center gap-3">
                <svg
                  viewBox="0 0 24 24"
                  className="w-4 h-4 text-indigo-400"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <rect x="3" y="3" width="7" height="7" rx="1.5" />
                  <rect x="14" y="3" width="7" height="7" rx="1.5" />
                  <rect x="3" y="14" width="7" height="7" rx="1.5" />
                  <rect x="14" y="14" width="7" height="7" rx="1.5" />
                </svg>
                <span>Dashboard</span>
              </span>
              <span className="w-5 h-2.5 rounded-full bg-[#6366F1]" />
            </Link>

            {/* Contact Book */}
            <Link
              href="/contacts"
              className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 transition"
            >
              <span className="flex items-center gap-3">
                <svg
                  viewBox="0 0 24 24"
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <rect x="4" y="3" width="16" height="18" rx="2" />
                  <circle cx="12" cy="10" r="2.5" />
                  <path d="M8 17c.8-2 2.2-3 4-3s3.2 1 4 3" />
                </svg>
                <span>Contact Book</span>
              </span>
              <span className="text-xs bg-slate-800/90 text-slate-300 px-2.5 py-0.5 rounded-full border border-slate-700/60">
                {totalLeads.toLocaleString()}
              </span>
            </Link>

            {/* AI Campaigns */}
            <Link
              href="/campaigns"
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 transition"
            >
              <svg
                viewBox="0 0 24 24"
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 11l18-5v12L3 14v-3z" />
                <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" />
              </svg>
              <span>AI Campaigns</span>
            </Link>

            {/* Enrichment Queue */}
            <Link
              href="/enrichment"
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 transition"
            >
              <svg
                viewBox="0 0 24 24"
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
                <polyline points="16 7 22 7 22 13" />
              </svg>
              <span>Enrichment Queue</span>
            </Link>

            {/* Analytics */}
            <Link
              href="/analytics"
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 transition"
            >
              <svg
                viewBox="0 0 24 24"
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <line x1="18" y1="20" x2="18" y2="10" />
                <line x1="12" y1="20" x2="12" y2="4" />
                <line x1="6" y1="20" x2="6" y2="14" />
              </svg>
              <span>Analytics</span>
            </Link>

            {/* Settings */}
            <Link
              href="/settings"
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 transition"
            >
              <svg
                viewBox="0 0 24 24"
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
              <span>Settings</span>
            </Link>
          </nav>
        </div>

        {/* User Profile Card */}
        <div className="p-4 rounded-2xl bg-[#131A2B] border border-slate-800">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-xs text-slate-200 shrink-0">
              {MOCK_USER.name
                .split(" ")
                .map((n) => n[0])
                .join("")}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-semibold text-slate-100 truncate">
                {MOCK_USER.name}
              </p>
              <p className="text-xs text-slate-400 truncate">
                {MOCK_USER.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-2.5">
            <svg
              viewBox="0 0 24 24"
              className="w-3.5 h-3.5 text-slate-400 shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10z" />
              <circle cx="12" cy="11" r="2" />
            </svg>
            <span className="truncate">{MOCK_USER.location}</span>
          </div>

          <span className="inline-block text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-800/90 text-slate-300 border border-slate-700">
            {MOCK_USER.plan}
          </span>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 lg:p-8 max-w-7xl mx-auto w-full space-y-6">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-6 border-b border-slate-800/80">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-2">
              <span className="px-2.5 py-1 rounded-full bg-[#131A2B] border border-slate-800 text-indigo-300 font-medium">
                📍 {MOCK_USER.location}
              </span>
              <span>•</span>
              <span>{totalLeads.toLocaleString()} Total Leads</span>
              <span>•</span>
              <span className="text-[#10B981]">
                {totalEnriched.toLocaleString()} AI Enriched
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
              Welcome back, {MOCK_USER.name}
            </h1>
          </div>

          <Link
            href={`/contacts?city=${encodeURIComponent(activeCluster.city)}`}
            className="px-4 py-2.5 rounded-xl bg-[#6366F1] hover:bg-indigo-500 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition w-fit"
          >
            Open {activeCluster.city} Contacts ({activeCluster.leads}) →
          </Link>
        </header>

        {/* Top KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#131A2B] border border-slate-800 rounded-2xl p-5">
            <p className="text-xs uppercase tracking-wider text-slate-400">
              Total Leads
            </p>
            <p className="text-3xl font-bold text-white mt-2">
              {totalLeads.toLocaleString()}
            </p>
            <p className="text-xs text-[#10B981] mt-1.5">+14.2% this week</p>
          </div>

          <div className="bg-[#131A2B] border border-slate-800 rounded-2xl p-5">
            <p className="text-xs uppercase tracking-wider text-slate-400">
              AI Verified & Enriched
            </p>
            <p className="text-3xl font-bold text-indigo-400 mt-2">
              {totalEnriched.toLocaleString()}
            </p>
            <p className="text-xs text-slate-400 mt-1.5">
              77.8% verification rate
            </p>
          </div>

          <div className="bg-[#131A2B] border border-slate-800 rounded-2xl p-5">
            <p className="text-xs uppercase tracking-wider text-slate-400">
              Selected City Leads
            </p>
            <p className="text-3xl font-bold text-sky-400 mt-2">
              {activeCluster.leads}
            </p>
            <p className="text-xs text-slate-400 mt-1.5">
              Region: {activeCluster.city}
            </p>
          </div>

          <div className="bg-[#131A2B] border border-slate-800 rounded-2xl p-5">
            <p className="text-xs uppercase tracking-wider text-slate-400">
              Positive Replies
            </p>
            <p className="text-3xl font-bold text-[#10B981] mt-2">
              {totalReplied}
            </p>
            <p className="text-xs text-slate-400 mt-1.5">18.4% reply rate</p>
          </div>
        </section>

        {/* Geographic Map + Weekly Trend Section */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-[#131A2B] border border-slate-800 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold">Interactive Lead Map</h2>
                <p className="text-xs text-slate-400">
                  Drag, zoom, or click any city pin to inspect regional density
                </p>
              </div>
              <span className="text-xs px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                Contact Book Linked
              </span>
            </div>

            <LeadMap
              clusters={CITY_CLUSTERS}
              activeCityId={activeCityId}
              onSelectCity={setActiveCityId}
            />
          </div>

          {/* Weekly Lead Flow Card */}
          <div className="lg:col-span-4 bg-[#131A2B] border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-1">
                <h2 className="text-base font-bold">Weekly Lead Flow</h2>
                <span className="text-xs text-[#10B981] font-semibold">
                  +14.2%
                </span>
              </div>
              <p className="text-xs text-slate-400 mb-6">
                Enriched leads vs. positive replies
              </p>

              <svg viewBox="0 0 300 140" className="w-full h-44 overflow-visible">
                <defs>
                  <linearGradient id="indigoFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366F1" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#6366F1" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path
                  d="M0,110 Q45,95 90,82 T180,55 T300,25 L300,130 L0,130 Z"
                  fill="url(#indigoFill)"
                />
                <path
                  d="M0,110 Q45,95 90,82 T180,55 T300,25"
                  fill="none"
                  stroke="#6366F1"
                  strokeWidth="3"
                />
                <path
                  d="M0,122 Q50,115 100,104 T200,88 T300,68"
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="2.5"
                  strokeDasharray="4 4"
                />
              </svg>
              <div className="flex justify-between text-[11px] text-slate-500 mt-2">
                <span>Mon</span>
                <span>Tue</span>
                <span>Wed</span>
                <span>Thu</span>
                <span>Fri</span>
                <span>Sat</span>
                <span>Sun</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-4 mt-4 border-t border-slate-800">
              <div className="bg-[#0B0F1A] p-3 rounded-xl border border-slate-800">
                <p className="text-[11px] text-slate-400">Enriched</p>
                <p className="text-lg font-bold text-indigo-400">
                  {activeCluster.enriched}
                </p>
              </div>
              <div className="bg-[#0B0F1A] p-3 rounded-xl border border-slate-800">
                <p className="text-[11px] text-slate-400">Replies</p>
                <p className="text-lg font-bold text-[#10B981]">
                  {activeCluster.replied}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Location Performance Table */}
        <section className="bg-[#131A2B] border border-slate-800 rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold">
                Location Performance & Lead Feed
              </h2>
              <p className="text-xs text-slate-400">
                Click any row to highlight on the map or jump to its contacts
              </p>
            </div>
            <Link
              href="/contacts"
              className="text-xs font-semibold text-indigo-400 hover:text-indigo-300"
            >
              View All Contacts →
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-400 bg-[#0B0F1A]/50">
                  <th className="py-3.5 px-5">City</th>
                  <th className="py-3.5 px-5">Lead Density</th>
                  <th className="py-3.5 px-5">Avg AI Fit</th>
                  <th className="py-3.5 px-5">Top Recent Lead</th>
                  <th className="py-3.5 px-5 text-right">Contact Book</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {CITY_CLUSTERS.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => setActiveCityId(row.id)}
                    className={`cursor-pointer transition ${
                      row.id === activeCityId
                        ? "bg-indigo-600/10"
                        : "hover:bg-slate-800/40"
                    }`}
                  >
                    <td className="py-3.5 px-5 font-semibold text-slate-100">
                      📍 {row.city}
                    </td>
                    <td className="py-3.5 px-5 text-slate-300">
                      {row.leads} leads
                    </td>
                    <td className="py-3.5 px-5">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#10B981]/10 text-[#10B981] border border-[#10B981]/20">
                        {row.avgFit}%
                      </span>
                    </td>
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-2.5">
                        <span className="w-7 h-7 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-bold flex items-center justify-center">
                          {row.topLead.initials}
                        </span>
                        <div>
                          <p className="font-medium text-slate-200 leading-tight">
                            {row.topLead.name}
                          </p>
                          <p className="text-xs text-slate-400">
                            {row.topLead.company}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <Link
                        href={`/contacts?city=${encodeURIComponent(row.city)}`}
                        className="text-xs font-semibold text-indigo-400 hover:text-indigo-300"
                      >
                        Open →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
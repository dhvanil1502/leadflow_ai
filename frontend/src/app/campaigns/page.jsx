"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Users,
  Search,
  Send,
  Mail,
  MessageSquare,
  Plus,
  Calendar,
  Clock,
  Layers,
  Eye,
  Upload,
  FileText,
  Trash2,
  Edit3,
  CheckCircle2,
  X,
  Sparkles,
  Play,
  Pause,
  Save,
  Rocket,
  Link2,
  Check,
  AlertCircle,
} from "lucide-react";

const AUDIENCES = [
  {
    id: "aud-pune-schools",
    name: "Pune Schools — Principals & Directors",
    count: 86,
    sampleLead: {
      name: "Dr. Meera Kulkarni",
      role: "Principal",
      company: "Sunrise Public School",
      city: "Pune",
    },
  },
  {
    id: "aud-blr-logistics",
    name: "Bengaluru Courier & Logistics Firms",
    count: 142,
    sampleLead: {
      name: "Rohan Deshmukh",
      role: "Operations Head",
      company: "SwiftHaul Logistics",
      city: "Bengaluru",
    },
  },
  {
    id: "aud-coaching",
    name: "JEE / NEET Coaching Institutes",
    count: 64,
    sampleLead: {
      name: "Ankit Sharma",
      role: "Academic Director",
      company: "Apex Scholar Academy",
      city: "Kota",
    },
  },
  {
    id: "aud-clinics",
    name: "Multi-Specialty Dental & Skin Clinics",
    count: 53,
    sampleLead: {
      name: "Dr. Neha Verma",
      role: "Founder",
      company: "CarePlus Dental Studio",
      city: "Mumbai",
    },
  },
];

const INITIAL_TEMPLATES = [
  {
    id: "tpl-erp-intro",
    name: "School ERP Demo Intro",
    channel: "email",
    subject: "Quick question about admissions & fee tracking at {{company}}",
    body: `Hi {{name}},

I came across {{company}} in {{city}} and noticed your leadership as {{role}}.

We help schools streamline fee collection, parent communication, and attendance without replacing existing workflows. Would you be open to a brief 10-minute walkthrough next week?

Best regards,
LeadFlow Outreach Team`,
  },
  {
    id: "tpl-whatsapp-ping",
    name: "WhatsApp Short Intro",
    channel: "whatsapp",
    subject: "",
    body: `Hi {{name}}, greetings from LeadFlow AI! We noticed {{company}} in {{city}} and wanted to share a quick 2-minute overview of how similar teams automate client follow-ups. Can I send the short summary here?`,
  },
  {
    id: "tpl-followup",
    name: "Gentle 3-Day Follow-Up",
    channel: "email",
    subject: "Re: Quick question for {{company}}",
    body: `Hi {{name}},

Just bumping this up in case my earlier note got buried. Happy to send over a 1-page summary tailored for {{company}} if a call isn't convenient right now.

Thanks,
LeadFlow Outreach Team`,
  },
];

const INITIAL_CAMPAIGNS = [
  {
    id: "cmp-101",
    name: "Pune School ERP Demo",
    audienceId: "aud-pune-schools",
    channel: "email",
    templateId: "tpl-erp-intro",
    subject: "Quick question about admissions & fee tracking at {{company}}",
    message: INITIAL_TEMPLATES[0].body,
    scheduleDate: "2026-12-15",
    scheduleTime: "10:00",
    batchSize: 25,
    intervalMinutes: 15,
    status: "Active",
    sent: 62,
    total: 86,
    opened: 29,
    replied: 11,
  },
  {
    id: "cmp-102",
    name: "BLR Logistics WhatsApp Pilot",
    audienceId: "aud-blr-logistics",
    channel: "whatsapp",
    templateId: "tpl-whatsapp-ping",
    subject: "",
    message: INITIAL_TEMPLATES[1].body,
    scheduleDate: "2026-12-16",
    scheduleTime: "11:30",
    batchSize: 20,
    intervalMinutes: 10,
    status: "Scheduled",
    sent: 0,
    total: 142,
    opened: 0,
    replied: 0,
  },
  {
    id: "cmp-103",
    name: "Coaching Center Q1 Outreach",
    audienceId: "aud-coaching",
    channel: "email",
    templateId: "tpl-followup",
    subject: "Managing parent updates & test schedules at {{company}}",
    message: `Hi {{name}},\n\nHope things are going smoothly at {{company}}. Many institutes in {{city}} are simplifying student batch communication ahead of next term. Open to a quick chat?\n\nRegards,\nLeadFlow Team`,
    scheduleDate: "2026-12-18",
    scheduleTime: "09:30",
    batchSize: 15,
    intervalMinutes: 20,
    status: "Draft",
    sent: 0,
    total: 64,
    opened: 0,
    replied: 0,
  },
];

function renderMergedText(text, lead) {
  if (!text) return "";
  return text
    .replaceAll("{{name}}", lead.name)
    .replaceAll("{{role}}", lead.role)
    .replaceAll("{{company}}", lead.company)
    .replaceAll("{{city}}", lead.city);
}

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState(INITIAL_CAMPAIGNS);
  const [templates, setTemplates] = useState(INITIAL_TEMPLATES);

  // Connected email account state
  const [emailAccount, setEmailAccount] = useState({
    connected: true,
    email: "outreach@leadflow.local",
    provider: "Custom SMTP / IMAP",
  });
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailForm, setEmailForm] = useState({
    email: "outreach@leadflow.local",
    smtpHost: "smtp.gmail.com",
    smtpPort: "587",
    imapHost: "imap.gmail.com",
    appPassword: "",
  });

  // Campaign editor state
  const [editingId, setEditingId] = useState(null);
  const [campaignName, setCampaignName] = useState("");
  const [audienceId, setAudienceId] = useState(AUDIENCES[0].id);
  const [channel, setChannel] = useState("email");
  const [selectedTemplateId, setSelectedTemplateId] = useState(INITIAL_TEMPLATES[0].id);
  const [subject, setSubject] = useState(INITIAL_TEMPLATES[0].subject);
  const [message, setMessage] = useState(INITIAL_TEMPLATES[0].body);
  const [scheduleDate, setScheduleDate] = useState("2026-12-15");
  const [scheduleTime, setScheduleTime] = useState("10:30");
  const [batchSize, setBatchSize] = useState(25);
  const [intervalMinutes, setIntervalMinutes] = useState(15);

  // Template preview & upload state
  const [previewTemplateModal, setPreviewTemplateModal] = useState(null);
  const [statusFilter, setStatusFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [toast, setToast] = useState(null);

  const fileInputRef = useRef(null);
  const formSectionRef = useRef(null);

  const selectedAudience = useMemo(
    () => AUDIENCES.find((a) => a.id === audienceId) || AUDIENCES[0],
    [audienceId]
  );

  const selectedTemplate = useMemo(
    () => templates.find((t) => t.id === selectedTemplateId) || templates[0],
    [templates, selectedTemplateId]
  );

  const triggerToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  };

  const resetForm = () => {
    setEditingId(null);
    setCampaignName("");
    setAudienceId(AUDIENCES[0].id);
    setChannel("email");
    setSelectedTemplateId(templates[0].id);
    setSubject(templates[0].subject);
    setMessage(templates[0].body);
    setScheduleDate("2026-12-15");
    setScheduleTime("10:30");
    setBatchSize(25);
    setIntervalMinutes(15);
  };

  const handleApplyTemplate = (tplId) => {
    setSelectedTemplateId(tplId);
    const found = templates.find((t) => t.id === tplId);
    if (!found) return;
    if (found.channel) setChannel(found.channel);
    setSubject(found.subject || "");
    setMessage(found.body);
    triggerToast(`Applied template "${found.name}"`);
  };

  const handleInsertVariable = (variable) => {
    setMessage(
      (prev) =>
        `${prev}${prev.endsWith(" ") || prev.endsWith("\n") || !prev ? "" : " "}${variable}`
    );
  };

  const handleTemplateUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const raw = String(event.target?.result || "").trim();
      if (!raw) {
        triggerToast("Uploaded template file is empty.", "error");
        return;
      }

      let parsedSubject = "Outreach for {{company}}";
      let parsedBody = raw;

      if (file.name.endsWith(".json")) {
        try {
          const json = JSON.parse(raw);
          parsedSubject = json.subject || parsedSubject;
          parsedBody = json.body || json.message || raw;
        } catch {
          triggerToast("Invalid JSON format; loaded raw text instead.", "error");
        }
      } else {
        const lines = raw.split(/\r?\n/);
        if (lines[0]?.toLowerCase().startsWith("subject:")) {
          parsedSubject = lines[0].replace(/^subject:\s*/i, "").trim();
          parsedBody = lines.slice(1).join("\n").trim();
        }
      }

      const newTpl = {
        id: `tpl-${Date.now()}`,
        name: file.name.replace(/\.[^/.]+$/, ""),
        channel,
        subject: parsedSubject,
        body: parsedBody,
      };

      setTemplates((prev) => [newTpl, ...prev]);
      setSelectedTemplateId(newTpl.id);
      if (channel === "email") setSubject(newTpl.subject);
      setMessage(newTpl.body);
      triggerToast(`Uploaded & loaded "${file.name}"`);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleSaveCampaign = (targetStatus) => {
    if (!campaignName.trim()) {
      triggerToast("Please enter a campaign name first.", "error");
      return;
    }
    if (!message.trim()) {
      triggerToast("Message body cannot be empty.", "error");
      return;
    }
    if (channel === "email" && targetStatus !== "Draft" && !emailAccount.connected) {
      triggerToast("Connect an email account before launching an email campaign.", "error");
      return;
    }

    const existing = editingId ? campaigns.find((c) => c.id === editingId) : null;

    const payload = {
      id: editingId || `cmp-${Date.now()}`,
      name: campaignName.trim(),
      audienceId,
      channel,
      templateId: selectedTemplateId,
      subject: channel === "email" ? subject.trim() : "",
      message,
      scheduleDate,
      scheduleTime,
      batchSize: Math.max(1, Number(batchSize) || 1),
      intervalMinutes: Math.max(1, Number(intervalMinutes) || 1),
      status: targetStatus,
      sent: existing?.sent || 0,
      total: selectedAudience.count,
      opened: existing?.opened || 0,
      replied: existing?.replied || 0,
    };

    if (editingId) {
      setCampaigns((prev) => prev.map((c) => (c.id === editingId ? payload : c)));
      triggerToast(`Updated "${payload.name}" (${targetStatus})`);
    } else {
      setCampaigns((prev) => [payload, ...prev]);
      triggerToast(
        targetStatus === "Draft"
          ? `Saved "${payload.name}" as Draft`
          : `Launched "${payload.name}"`
      );
    }

    resetForm();
  };

  const handleEditCampaign = (cmp) => {
    setEditingId(cmp.id);
    setCampaignName(cmp.name);
    setAudienceId(cmp.audienceId);
    setChannel(cmp.channel);
    if (cmp.templateId && templates.some((t) => t.id === cmp.templateId)) {
      setSelectedTemplateId(cmp.templateId);
    }
    setSubject(cmp.subject || "");
    setMessage(cmp.message);
    setScheduleDate(cmp.scheduleDate);
    setScheduleTime(cmp.scheduleTime);
    setBatchSize(cmp.batchSize);
    setIntervalMinutes(cmp.intervalMinutes);
    formSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    triggerToast(`Editing "${cmp.name}"`);
  };

  const handleDeleteCampaign = (id) => {
    setCampaigns((prev) => prev.filter((c) => c.id !== id));
    if (editingId === id) resetForm();
    triggerToast("Campaign deleted.");
  };

  const handleTogglePause = (id) => {
    setCampaigns((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const nextStatus = c.status === "Paused" ? "Active" : "Paused";
        return { ...c, status: nextStatus };
      })
    );
  };

  const handleConnectEmail = (e) => {
    e.preventDefault();
    if (!emailForm.email.trim()) return;
    setEmailAccount({
      connected: true,
      email: emailForm.email.trim(),
      provider: emailForm.smtpHost,
    });
    setShowEmailModal(false);
    triggerToast(`Connected ${emailForm.email.trim()}`);
  };

  const filteredCampaigns = useMemo(() => {
    return campaigns.filter((c) => {
      const matchesStatus = statusFilter === "All" || c.status === statusFilter;
      const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesStatus && matchesSearch;
    });
  }, [campaigns, statusFilter, searchQuery]);

  const stats = useMemo(() => {
    return {
      total: campaigns.length,
      active: campaigns.filter((c) => c.status === "Active" || c.status === "Scheduled").length,
      drafts: campaigns.filter((c) => c.status === "Draft").length,
      sent: campaigns.reduce((acc, c) => acc + c.sent, 0),
    };
  }, [campaigns]);

  const safeBatchDisplay = Math.max(1, Number(batchSize) || 1);
  const safeIntervalDisplay = Math.max(1, Number(intervalMinutes) || 1);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col lg:flex-row">
      {/* Sidebar Navigation matching your 3 dashboard sections */}
      <aside className="w-full lg:w-64 bg-slate-900 border-b lg:border-b-0 lg:border-r border-slate-800 p-4 flex flex-col justify-between shrink-0">
        <div>
          <div className="flex items-center gap-2.5 px-2 py-2 mb-6">
            <div className="h-9 w-9 rounded-xl bg-indigo-600 flex items-center justify-center font-bold text-white shadow-lg shadow-indigo-600/20">
              LF
            </div>
            <div>
              <div className="font-semibold text-white leading-tight">LeadFlow AI</div>
              <div className="text-xs text-slate-400">Outbound Workspace</div>
            </div>
          </div>

          <nav className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-1.5">
            <Link
              href="/dashboard"
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm text-slate-400 hover:text-white hover:bg-slate-800/70 transition"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Dashboard</span>
            </Link>
            <Link
              href="/contacts"
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm text-slate-400 hover:text-white hover:bg-slate-800/70 transition"
            >
              <Users className="w-4 h-4" />
              <span>Contact Book</span>
            </Link>
            <Link
              href="/lead-engine"
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm text-slate-400 hover:text-white hover:bg-slate-800/70 transition"
            >
              <Search className="w-4 h-4" />
              <span>Lead Engine</span>
            </Link>
            <Link
              href="/campaigns"
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium bg-indigo-600/15 text-indigo-300 border border-indigo-500/30"
            >
              <Send className="w-4 h-4" />
              <span>Campaigns</span>
            </Link>
          </nav>
        </div>

        {/* Connect Email Status Box */}
        <div className="mt-6 lg:mt-0 pt-4 border-t border-slate-800">
          <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-medium text-slate-400">Sender Account</span>
              <span
                className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full ${
                  emailAccount.connected
                    ? "bg-emerald-500/15 text-emerald-300"
                    : "bg-amber-500/15 text-amber-300"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    emailAccount.connected ? "bg-emerald-400" : "bg-amber-400"
                  }`}
                />
                {emailAccount.connected ? "Connected" : "Disconnected"}
              </span>
            </div>
            <p className="text-xs text-slate-200 truncate mb-2.5">
              {emailAccount.connected ? emailAccount.email : "No SMTP inbox linked"}
            </p>
            <button
              type="button"
              onClick={() => setShowEmailModal(true)}
              className="w-full flex items-center justify-center gap-1.5 text-xs font-medium py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
            >
              <Link2 className="w-3.5 h-3.5" />
              {emailAccount.connected ? "Manage Connect Email" : "Connect Email"}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
        {/* Toast Banner */}
        {toast && (
          <div
            className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl border text-sm ${
              toast.type === "error"
                ? "bg-rose-950/95 border-rose-700 text-rose-200"
                : "bg-slate-900/95 border-indigo-500/50 text-slate-100"
            }`}
          >
            {toast.type === "error" ? (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <span>{toast.msg}</span>
          </div>
        )}

        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Campaign Dashboard</h1>
            <p className="text-sm text-slate-400 mt-0.5">
              Build personalized Email & WhatsApp sequences, preview templates, and schedule throttled outreach.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowEmailModal(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium bg-slate-900 border border-slate-700 hover:border-slate-600 text-slate-200 transition"
            >
              <Mail className="w-4 h-4 text-indigo-400" />
              Connect Email
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-500 text-white transition"
            >
              <Plus className="w-4 h-4" />
              New Campaign
            </button>
          </div>
        </header>

        {/* Summary KPI Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400">Total Campaigns</div>
            <div className="text-2xl font-bold text-white mt-1">{stats.total}</div>
          </div>
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400">Active / Scheduled</div>
            <div className="text-2xl font-bold text-emerald-400 mt-1">{stats.active}</div>
          </div>
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400">Saved Drafts</div>
            <div className="text-2xl font-bold text-amber-300 mt-1">{stats.drafts}</div>
          </div>
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400">Messages Dispatched</div>
            <div className="text-2xl font-bold text-indigo-400 mt-1">{stats.sent}</div>
          </div>
        </section>

        {/* Create / Edit Campaign Builder + Live Preview */}
        <section ref={formSectionRef} className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Left Column: Campaign Form */}
          <div className="xl:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  {editingId ? "Edit Campaign" : "Create New Campaign"}
                </h2>
                <p className="text-xs text-slate-400">
                  Configure audience, channel, template message, and throttling rules.
                </p>
              </div>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs text-slate-400 hover:text-white underline"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            {/* Campaign Name & Audience */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Campaign Name
                </label>
                <input
                  type="text"
                  value={campaignName}
                  onChange={(e) => setCampaignName(e.target.value)}
                  placeholder="e.g., Pune School ERP Outreach"
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Select Audience
                </label>
                <select
                  value={audienceId}
                  onChange={(e) => setAudienceId(e.target.value)}
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                >
                  {AUDIENCES.map((aud) => (
                    <option key={aud.id} value={aud.id}>
                      {aud.name} ({aud.count} leads)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Channel Selector: Email vs WhatsApp */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Outreach Channel
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setChannel("email")}
                  className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border text-sm font-medium transition ${
                    channel === "email"
                      ? "bg-indigo-600/20 border-indigo-500 text-indigo-200"
                      : "bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Mail className="w-4 h-4" />
                  Email (SMTP)
                </button>
                <button
                  type="button"
                  onClick={() => setChannel("whatsapp")}
                  className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border text-sm font-medium transition ${
                    channel === "whatsapp"
                      ? "bg-emerald-600/20 border-emerald-500 text-emerald-200"
                      : "bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <MessageSquare className="w-4 h-4" />
                  WhatsApp
                </button>
              </div>
            </div>

            {/* Template Picker + Upload + Preview */}
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <span className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-indigo-400" />
                  Template Message Library
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewTemplateModal(selectedTemplate)}
                    className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Template Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-200 transition"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Template Upload
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".txt,.html,.md,.json"
                    onChange={handleTemplateUpload}
                    className="hidden"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {templates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleApplyTemplate(tpl.id)}
                    className={`text-xs px-3 py-1.5 rounded-lg border transition ${
                      selectedTemplateId === tpl.id
                        ? "bg-indigo-600 text-white border-indigo-500"
                        : "bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    {tpl.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Message Editor */}
            <div className="space-y-3">
              {channel === "email" && (
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Email Subject Line
                  </label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Subject line with {{company}}..."
                    className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              )}

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs font-medium text-slate-300">Message Editor</label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-slate-500">Insert variable:</span>
                    {["{{name}}", "{{role}}", "{{company}}", "{{city}}"].map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => handleInsertVariable(tag)}
                        className="text-[11px] px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-indigo-300 font-mono"
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={6}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write your personalized message..."
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 p-3.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 leading-relaxed"
                />
              </div>
            </div>

            {/* Schedule Date & Time + Batch Size + Interval */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300 mb-1.5">
                  <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                  Schedule Date
                </label>
                <input
                  type="date"
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300 mb-1.5">
                  <Clock className="w-3.5 h-3.5 text-indigo-400" />
                  Schedule Time
                </label>
                <input
                  type="time"
                  value={scheduleTime}
                  onChange={(e) => setScheduleTime(e.target.value)}
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300 mb-1.5">
                  <Layers className="w-3.5 h-3.5 text-indigo-400" />
                  Batch Size
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={batchSize}
                  onChange={(e) => setBatchSize(e.target.value)}
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300 mb-1.5">
                  <Clock className="w-3.5 h-3.5 text-indigo-400" />
                  Interval (mins)
                </label>
                <input
                  type="number"
                  min={1}
                  max={1440}
                  value={intervalMinutes}
                  onChange={(e) => setIntervalMinutes(e.target.value)}
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Save Draft & Launch Campaign Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => handleSaveCampaign("Draft")}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
              >
                <Save className="w-4 h-4" />
                Save Draft
              </button>
              <button
                type="button"
                onClick={() => handleSaveCampaign("Active")}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/20 transition"
              >
                <Rocket className="w-4 h-4" />
                {editingId ? "Update & Launch" : "Launch Campaign"}
              </button>
            </div>
          </div>

          {/* Right Column: Live Message Preview */}
          <div className="xl:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-400" />
                  <h2 className="text-lg font-semibold text-white">Message Preview</h2>
                </div>
                <span className="text-xs px-2.5 py-1 rounded-full bg-slate-800 text-slate-300">
                  Sample: {selectedAudience.sampleLead.name}
                </span>
              </div>

              {channel === "email" ? (
                <div className="rounded-xl bg-slate-950 border border-slate-800 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-800 space-y-1 text-xs">
                    <div className="text-slate-400">
                      <span className="text-slate-500">From:</span>{" "}
                      {emailAccount.connected ? emailAccount.email : "Not connected"}
                    </div>
                    <div className="text-slate-400">
                      <span className="text-slate-500">To:</span>{" "}
                      {selectedAudience.sampleLead.name} ({selectedAudience.sampleLead.company})
                    </div>
                    <div className="text-slate-200 font-medium pt-1">
                      <span className="text-slate-500 font-normal">Subject:</span>{" "}
                      {renderMergedText(subject, selectedAudience.sampleLead) || "(No subject)"}
                    </div>
                  </div>
                  <div className="p-4 text-sm text-slate-200 whitespace-pre-wrap leading-relaxed min-h-[210px]">
                    {renderMergedText(message, selectedAudience.sampleLead) ||
                      "Start typing in the Message Editor to preview your email..."}
                  </div>
                  <div className="px-4 py-2.5 bg-slate-900/70 border-t border-slate-800 text-[11px] text-slate-500">
                    Compliance footer: Reply STOP or click unsubscribe to opt out of future emails.
                  </div>
                </div>
              ) : (
                <div className="rounded-xl bg-[#0b141a] border border-slate-800 p-4 space-y-3 min-h-[270px] flex flex-col justify-between">
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                    <div>
                      <div className="text-sm font-medium text-emerald-300">
                        {selectedAudience.sampleLead.name}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {selectedAudience.sampleLead.role} • {selectedAudience.sampleLead.company}
                      </div>
                    </div>
                    <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                      WhatsApp Preview
                    </span>
                  </div>

                  <div className="self-end max-w-[90%] rounded-2xl rounded-tr-sm bg-emerald-900/60 border border-emerald-700/40 px-4 py-3 text-sm text-slate-100 whitespace-pre-wrap leading-relaxed">
                    {renderMergedText(message, selectedAudience.sampleLead) ||
                      "Start typing in the Message Editor to preview your WhatsApp message..."}
                    <div className="text-[10px] text-emerald-300/70 text-right mt-1.5">
                      {scheduleTime || "10:30"} ✓✓
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Dispatch Pacing Summary */}
            <div className="mt-5 rounded-xl bg-slate-950 border border-slate-800 p-3.5 text-xs text-slate-400 space-y-1">
              <div className="font-medium text-slate-200">Delivery Pacing Summary</div>
              <p>
                Sending to <span className="text-white font-medium">{selectedAudience.count}</span>{" "}
                contacts in batches of{" "}
                <span className="text-white font-medium">{safeBatchDisplay}</span> every{" "}
                <span className="text-white font-medium">{safeIntervalDisplay} min</span>, starting{" "}
                <span className="text-white font-medium">
                  {scheduleDate} at {scheduleTime}
                </span>
                .
              </p>
            </div>
          </div>
        </section>

        {/* Campaign List */}
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-white">Campaign List</h2>
              <p className="text-xs text-slate-400">
                Monitor campaign status, edit configurations, or remove campaigns.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search campaigns..."
                className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
              {["All", "Active", "Scheduled", "Draft", "Paused"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition ${
                    statusFilter === st
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-950 text-slate-400 hover:text-white border border-slate-800"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="py-3 pr-4">Campaign Name</th>
                  <th className="py-3 px-3">Channel</th>
                  <th className="py-3 px-3">Audience</th>
                  <th className="py-3 px-3">Schedule & Pacing</th>
                  <th className="py-3 px-3">Campaign Status</th>
                  <th className="py-3 px-3">Progress</th>
                  <th className="py-3 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-sm">
                {filteredCampaigns.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500 text-sm">
                      No campaigns match your current filter.
                    </td>
                  </tr>
                ) : (
                  filteredCampaigns.map((cmp) => {
                    const aud = AUDIENCES.find((a) => a.id === cmp.audienceId);
                    const statusBadge = {
                      Active: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
                      Scheduled: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
                      Draft: "bg-amber-500/15 text-amber-300 border-amber-500/30",
                      Paused: "bg-slate-700/40 text-slate-300 border-slate-600/40",
                    }[cmp.status] || "bg-slate-800 text-slate-300";

                    return (
                      <tr key={cmp.id} className="hover:bg-slate-950/50 transition">
                        <td className="py-3.5 pr-4">
                          <div className="font-medium text-white">{cmp.name}</div>
                          {cmp.subject && (
                            <div className="text-xs text-slate-400 truncate max-w-[230px]">
                              {cmp.subject}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-3">
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full ${
                              cmp.channel === "email"
                                ? "bg-indigo-500/10 text-indigo-300"
                                : "bg-emerald-500/10 text-emerald-300"
                            }`}
                          >
                            {cmp.channel === "email" ? (
                              <Mail className="w-3 h-3" />
                            ) : (
                              <MessageSquare className="w-3 h-3" />
                            )}
                            {cmp.channel === "email" ? "Email" : "WhatsApp"}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-xs text-slate-300">
                          <div>{aud?.name || "Custom Audience"}</div>
                          <div className="text-slate-500">{cmp.total} leads</div>
                        </td>
                        <td className="py-3.5 px-3 text-xs text-slate-300">
                          <div>
                            {cmp.scheduleDate} • {cmp.scheduleTime}
                          </div>
                          <div className="text-slate-500">
                            Batch {cmp.batchSize} / {cmp.intervalMinutes}m
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${statusBadge}`}
                          >
                            {cmp.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-xs text-slate-300">
                          <div>
                            {cmp.sent}/{cmp.total} sent
                          </div>
                          <div className="text-slate-500">
                            {cmp.opened} opened • {cmp.replied} replied
                          </div>
                        </td>
                        <td className="py-3.5 pl-3">
                          <div className="flex items-center justify-end gap-1.5">
                            {(cmp.status === "Active" || cmp.status === "Paused") && (
                              <button
                                type="button"
                                onClick={() => handleTogglePause(cmp.id)}
                                title={cmp.status === "Paused" ? "Resume Campaign" : "Pause Campaign"}
                                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                              >
                                {cmp.status === "Paused" ? (
                                  <Play className="w-3.5 h-3.5 text-emerald-400" />
                                ) : (
                                  <Pause className="w-3.5 h-3.5 text-amber-300" />
                                )}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleEditCampaign(cmp)}
                              title="Edit Campaign"
                              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCampaign(cmp.id)}
                              title="Delete Campaign"
                              className="p-2 rounded-lg bg-slate-800 hover:bg-rose-950 text-rose-400 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Connect Email Modal */}
      {showEmailModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-indigo-400" />
                <h3 className="font-semibold text-white">Connect Email (SMTP / IMAP)</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowEmailModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConnectEmail} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Sender Email Address</label>
                <input
                  type="email"
                  required
                  value={emailForm.email}
                  onChange={(e) => setEmailForm({ ...emailForm, email: e.target.value })}
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-xs text-slate-400 mb-1">SMTP Host</label>
                  <input
                    type="text"
                    value={emailForm.smtpHost}
                    onChange={(e) => setEmailForm({ ...emailForm, smtpHost: e.target.value })}
                    className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Port</label>
                  <input
                    type="text"
                    value={emailForm.smtpPort}
                    onChange={(e) => setEmailForm({ ...emailForm, smtpPort: e.target.value })}
                    className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">IMAP Host (Reply Tracking)</label>
                <input
                  type="text"
                  value={emailForm.imapHost}
                  onChange={(e) => setEmailForm({ ...emailForm, imapHost: e.target.value })}
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">App Password</label>
                <input
                  type="password"
                  placeholder="Enter SMTP/IMAP app password"
                  value={emailForm.appPassword}
                  onChange={(e) => setEmailForm({ ...emailForm, appPassword: e.target.value })}
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white placeholder-slate-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowEmailModal(false)}
                  className="px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-800 text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white"
                >
                  <Check className="w-3.5 h-3.5" />
                  Save Connection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Template Preview Modal */}
      {previewTemplateModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-semibold text-white">
                  Template Preview: {previewTemplateModal.name}
                </h3>
                <p className="text-xs text-slate-400">
                  Rendered with sample lead ({selectedAudience.sampleLead.name})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewTemplateModal(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {previewTemplateModal.subject && (
              <div className="rounded-lg bg-slate-950 border border-slate-800 px-3.5 py-2 text-xs text-slate-200">
                <span className="text-slate-500">Subject:</span>{" "}
                {renderMergedText(previewTemplateModal.subject, selectedAudience.sampleLead)}
              </div>
            )}

            <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 text-sm text-slate-200 whitespace-pre-wrap leading-relaxed max-h-72 overflow-y-auto">
              {renderMergedText(previewTemplateModal.body, selectedAudience.sampleLead)}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPreviewTemplateModal(null)}
                className="px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-800 text-slate-300"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  handleApplyTemplate(previewTemplateModal.id);
                  setPreviewTemplateModal(null);
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white"
              >
                Use This Template
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

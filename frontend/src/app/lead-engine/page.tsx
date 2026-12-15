import type { Metadata } from "next";
import LeadEngineDashboard from "@/components/lead-engine/LeadEngineDashboard";
import "./lead-engine.css";

export const metadata: Metadata = {
  title: "Lead Engine | LeadFlow AI",
  description:
    "Discover, filter, verify, and manage B2B leads by location and industry.",
};

export default function LeadEnginePage() {
  return <LeadEngineDashboard />;
}

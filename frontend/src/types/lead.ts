export type VerificationStatus = "verified" | "risky" | "unverified";

export type LeadStatus = "new" | "saved" | "contacted" | "archived";

export type SortField = "company" | "location" | "aiScore" | "status";

export type SortDirection = "ascending" | "descending";

export interface Lead {
  id: string;
  company: string;
  industry: string;
  location: string;
  website: string | null;
  contactName: string;
  contactRole: string;
  contactType: string;
  email: string | null;
  emailStatusLabel: string;
  phone: string | null;
  countryCode: string;
  whatsappName: string;
  verificationStatus: VerificationStatus;
  aiScore: number;
  status: LeadStatus;
  rating: number;
  reviewCount: number;
  employeeRange: string;
  aiSummary: string;
  tags: string[];
  signals: string[];
  addressLine1: string;
  addressLine2: string;
  city: string;
  province: string;
  zip: string;
  country: string;
  sourceUrl: string;
  verificationDate: string;
  discoveredAt: string;
}

export interface LeadFilters {
  query: string;
  verification: "all" | VerificationStatus;
  minScore: number;
  status: "all" | LeadStatus;
  hasEmailOnly: boolean;
  hasWebsiteOnly: boolean;
}

export interface SearchPreset {
  id: string;
  label: string;
  location: string;
  industry: string;
}

export interface SearchStage {
  id: string;
  label: string;
  detail: string;
}

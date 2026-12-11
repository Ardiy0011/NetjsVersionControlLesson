/* Content for landing sections that are designed but not yet rendered (architecture
   modules, stats bar, integration marquees, pricing plans). Preserved here so it's
   ready to wire up when those sections get built — not currently imported anywhere. */
import {
  BarChart3,
  FileText,
  Headphones,
  Package,
  PieChart,
  ShieldCheck,
  Star,
  TrendingUp,
  UserRound,
  Users,
} from "lucide-react";
import type { IconType } from "./data";

export const archModules: {
  icon: IconType;
  color: string;
  badgeBg: string;
  label: string;
  desc: string;
}[] = [
  {
    icon: PieChart,
    color: "text-[#2563eb]",
    badgeBg: "bg-[#2563eb]/10",
    label: "Finance",
    desc: "Accounting, Budgeting & Reporting",
  },
  {
    icon: ShieldCheck,
    color: "text-[#16a34a]",
    badgeBg: "bg-[#16a34a]/10",
    label: "Insurance",
    desc: "Policy, Claims & Underwriting",
  },
  {
    icon: UserRound,
    color: "text-[#7c3aed]",
    badgeBg: "bg-[#7c3aed]/10",
    label: "CRM",
    desc: "Leads, Sales & Customer 360°",
  },
  {
    icon: Users,
    color: "text-[#e11d48]",
    badgeBg: "bg-[#e11d48]/10",
    label: "HR",
    desc: "Workforce, Talent & Employee Management",
  },
  {
    icon: FileText,
    color: "text-[#ea580c]",
    badgeBg: "bg-[#ea580c]/10",
    label: "Payroll",
    desc: "Payroll Processing & Compliance",
  },
  {
    icon: Package,
    color: "text-[#d97706]",
    badgeBg: "bg-[#d97706]/10",
    label: "Assets",
    desc: "Asset Lifecycle & Management",
  },
  {
    icon: BarChart3,
    color: "text-[#6366f1]",
    badgeBg: "bg-[#6366f1]/10",
    label: "BI & Analytics",
    desc: "Insights, Reports & Data Intelligence",
  },
];

export const stats: {
  icon: IconType;
  value: string;
  title: string;
  desc: string;
  badgeBg: string;
  badgeText: string;
  barColor: string;
}[] = [
  {
    icon: ShieldCheck,
    value: "99.9%",
    title: "System Uptime",
    desc: "Enterprise-grade reliability you can count on.",
    badgeBg: "bg-landing-blue/10",
    badgeText: "text-landing-blue",
    barColor: "bg-landing-blue",
  },
  {
    icon: Users,
    value: "100+",
    title: "Enterprise Clients",
    desc: "Trusted by forward-thinking organizations worldwide.",
    badgeBg: "bg-[#10b981]/10",
    badgeText: "text-[#10b981]",
    barColor: "bg-[#10b981]",
  },
  {
    icon: TrendingUp,
    value: "20M+",
    title: "Daily Transactions",
    desc: "High performance platform built for massive scale.",
    badgeBg: "bg-[#8b5cf6]/10",
    badgeText: "text-[#8b5cf6]",
    barColor: "bg-[#8b5cf6]",
  },
  {
    icon: Star,
    value: "20+",
    title: "Years Experience",
    desc: "Deep industry expertise and proven track record.",
    badgeBg: "bg-[#f59e0b]/10",
    badgeText: "text-[#f59e0b]",
    barColor: "bg-[#f59e0b]",
  },
  {
    icon: Headphones,
    value: "24/7",
    title: "Support Coverage",
    desc: "Always here. Always supporting your success.",
    badgeBg: "bg-landing-blue/10",
    badgeText: "text-landing-blue",
    barColor: "bg-landing-blue",
  },
];

/* Row A scrolls left, row B scrolls right — real brand marks, not icon stand-ins. */
export const integrationsRowA: { src: string; alt: string }[] = [
  { src: "/microsoft.svg", alt: "Microsoft" },
  { src: "/google-cloud.svg", alt: "Google Cloud" },
  { src: "/aws.svg", alt: "Amazon Web Services" },
  { src: "/azure.svg", alt: "Microsoft Azure" },
];

export const integrationsRowB: { src: string; alt: string }[] = [
  { src: "/microsoft-power-bi-wordmark.svg", alt: "Power BI" },
  { src: "/sap.svg", alt: "SAP" },
  { src: "/oracle.svg", alt: "Oracle" },
  { src: "/flutterio-wordmark.svg", alt: "Flutter" },
];

/* monthly: null = "Custom" (no toggle-driven price). Annual price is derived
   at render time (15% off monthly), not stored, so the two never drift apart. */
export const plans: {
  name: string;
  icon: IconType;
  description: string;
  monthly: number | null;
  features: string[];
  cta: string;
  ctaHref: string;
  highlighted?: boolean;
}[] = [
  {
    name: "Free",
    icon: Package,
    description: "For small teams getting started",
    monthly: 0,
    features: ["Up to 3 seats", "Core Finance & HR modules", "Community support"],
    cta: "Get started",
    ctaHref: "/login",
  },
  {
    name: "Plus",
    icon: Package,
    description: "For growing teams",
    monthly: 29,
    features: ["Unlimited seats", "Finance, HR & CRM modules", "Standard email support"],
    cta: "Get started",
    ctaHref: "/login",
  },
  {
    name: "Pro",
    icon: Package,
    description: "For scaling businesses",
    monthly: 59,
    features: [
      "Full app suite, incl. BI & Assets",
      "Role-based permissions",
      "Priority support & SLAs",
    ],
    cta: "Get started",
    ctaHref: "/login",
    highlighted: true,
  },
  {
    name: "Enterprise",
    icon: Package,
    description: "For large organizations",
    monthly: null,
    features: ["Unlimited apps & reporting", "SAML & SSO", "Dedicated success manager"],
    cta: "Talk to sales",
    ctaHref: "/help-center",
  },
];

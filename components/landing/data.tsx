import type { ComponentType } from "react";

/* Presentational icon type shared by the landing content arrays. */
export type IconType = ComponentType<{ className?: string; strokeWidth?: number }>;

/* ---- Content, in mock order. ---- */

export const navLinks: { label: string; href: string }[] = [
  { label: "Products", href: "#products" },
  { label: "Why Siba", href: "#why-siba" },
  { label: "FAQ", href: "#faq" },
  { label: "Contact", href: "#contact" },
];

export const partnerLogos: { src: string; alt: string; width: number; height: number }[] = [
  { src: "/logo-white.png", alt: "Partner", width: 150, height: 119 },
  { src: "/eic-insurance-white.png", alt: "EIC Insurance", width: 986, height: 317 },
  { src: "/star_assurance_logo-white.png", alt: "Star Assurance", width: 300, height: 63 },
  { src: "/nsia-logo.png", alt: "NSIA", width: 400, height: 199 },
  { src: "/saham.png", alt: "Saham", width: 197, height: 55 },
  { src: "/serene.png", alt: "Serene Insurance", width: 219, height: 87 },
  { src: "/primeee.png", alt: "Prime Insurance", width: 500, height: 83 },
  { src: "/cua-logo_1cua-logo.png", alt: "CUA", width: 127, height: 56 },
  { src: "/multi-insurance.png", alt: "Multi Insurance", width: 168, height: 56 },
];

export const whySiba: { iconSrc: string; title: string; desc: string }[] = [
  {
    iconSrc: "/connected.svg",
    title: "Connected",
    desc: "All your business applications work together seamlessly. One login. One platform. Unlimited possibilities.",
  },
  {
    iconSrc: "/shield-icon.svg",
    title: "Secure",
    desc: "Enterprise-grade security with role-based access, encryption and 24/7 threat monitoring.",
  },
  {
    iconSrc: "/trend-icon.svg",
    title: "Scalable",
    desc: "From startups to large enterprises, Siba grows with your business without limits or complexity.",
  },
];

/* Testimonial carousel data — each entry drives the featured card and the layered
   side cards. `tone` is the portrait-placeholder gradient (no real photos yet, so a
   monogram tile stands in — swap for an <Image> when customer portraits exist). */
/* `logo` is a white company mark (transparent PNG) shown on the purple card.
   width/height are the intrinsic sizes so next/image keeps the ratio. */
export const testimonials: {
  quote: string;
  name: string;
  role: string;
  logo: { src: string; width: number; height: number };
}[] = [
  {
    quote:
      "Siba has completely transformed how we operate. Everything we need lives in one place — connected, secure and always in sync across every team.",
    name: "Kwame Mensah",
    role: "CIO, Star Assurance",
    logo: { src: "/star_assurance_logo-white.png", width: 300, height: 63 },
  },
  {
    quote:
      "The automation and insights we get from Siba have helped us serve our customers faster and grow with real confidence. It just works.",
    name: "Abena Dapaah",
    role: "Managing Director, Saham",
    logo: { src: "/saham.png", width: 197, height: 55 },
  },
  {
    quote:
      "Siba's platform is scalable, reliable and backed by a support team that genuinely cares. Onboarding our whole organization took days, not months.",
    name: "John Addo",
    role: "IT Manager, Prime Insurance",
    logo: { src: "/primeee.png", width: 500, height: 83 },
  },
  {
    quote:
      "We replaced five disconnected tools with a single Siba workspace. Our reporting is now instant and our teams finally speak the same language.",
    name: "Ama Owusu",
    role: "COO, Serene Insurance",
    logo: { src: "/serene.png", width: 219, height: 87 },
  },
  {
    quote:
      "From finance to HR, everything is tied together beautifully. The move to Siba paid for itself within the first quarter — an easy decision to defend.",
    name: "Kofi Boateng",
    role: "Group CFO, NSIA",
    logo: { src: "/nsia-logo.png", width: 400, height: 199 },
  },
];


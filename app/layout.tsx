import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { GlobalConfirmationDialog } from "@/components/ui/global-confirmation-dialog";
import StyledComponentsRegistry from "@/lib/registry";
import { APPEARANCE_BOOTSTRAP_SCRIPT } from "@/lib/appearance";


// Inter — the system-wide typeface for Siba Apps.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Siba Apps",
  description: "Siba Apps – Multi-tenant platform for business management.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Restores the saved appearance before first paint — theme class, any
            custom surface colours, and the rail's collapse mode — so nothing is
            briefly wrong (no flash of the light theme, no rail snapping width). */}
        <script dangerouslySetInnerHTML={{ __html: APPEARANCE_BOOTSTRAP_SCRIPT }} />
        {/* Marks that scripting is available, before first paint. Effect-driven
            reveals (see .reveal-section in globals.css) hide their content only
            under this class, so anything that runs before hydration — or without
            JavaScript at all — renders visible instead of blank. */}
        <script dangerouslySetInnerHTML={{ __html: `document.documentElement.classList.add('js')` }} />
      </head>
      <body
        className={`${inter.variable} ${geistMono.variable} app-textured antialiased`}
        suppressHydrationWarning={true}
      >
        <StyledComponentsRegistry>{children}</StyledComponentsRegistry>
        <Toaster />
        <GlobalConfirmationDialog />
      </body>
    </html>
  );
}

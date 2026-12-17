import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Served as an IIS sub-application at mainsite/sibaapps — Next must know its
  // sub-path so routes, assets (/_next/*) and links resolve correctly.
  //
  // The client learns the same value from BASE_PATH in services/service.ts,
  // because fetch() is NOT auto-prefixed by Next and callers must prepend it
  // themselves. Keep the two in sync BY HAND — and server.js, which hardcodes
  // it a third time.
  //
  // Do NOT import it from services/service.ts. This file runs before the app
  // exists: Next transpiles it to next.config.compiled.js at server start, and
  // the deployment artifact ships only .next/, node_modules/, next.config.ts
  // and server.js — no source tree. The import survives transpilation as a
  // require() that cannot resolve, and the node process dies on boot with
  // "Cannot find module './services/service'".
  basePath: "/sibaapps",
  // Dev convenience: `next dev` advertises http://localhost:3000, but nothing is
  // served there — every route lives under basePath, so the bare root 404s into
  // /_not-found. Send it to the app instead.
  //
  // `basePath: false` is required and applies to BOTH source and destination:
  // without it Next prefixes the source to /sibaapps/, which then matches its own
  // destination and redirect-loops.
  //
  // Root only, deliberately. A catch-all (`/:path*`) would match the already-
  // prefixed /sibaapps/login and send it to /sibaapps/sibaapps/login — a loop.
  // So a typed /login still 404s; only / is rescued.
  //
  // Dev only: in production IIS owns / (it belongs to the parent site, not this
  // app) and server.js normalizes incoming URLs into basePath instead.
  async redirects() {
    // Also on Vercel, where nothing else owns / and the bare domain would 404.
    if (process.env.NODE_ENV !== "development" && !process.env.VERCEL) return [];
    return [
      { source: "/", destination: "/sibaapps", basePath: false, permanent: false },
    ];
  },
  // Enable the styled-components SWC transform: deterministic class names
  // (server === client, no hydration mismatch) and SSR style collection.
  // Works with the StyledComponentsRegistry in lib/registry.tsx.
  compiler: {
    styledComponents: true,
  },

  images: {
    /*
     * Hosts next/image is allowed to optimise.
     *
     * Admin-uploaded card art does NOT need an entry here: MediaController stores it
     * on the API and lib/landing.ts rewrites the path to /api/media/<file>, which is
     * same-origin. These entries exist only so an Application row can point
     * CardImageUrl straight at an external image while we evaluate the look.
     *
     * Adding a host lets anyone route that host's images through this app's optimiser,
     * so keep the list short and drop entries once the artwork is uploaded properly.
     */
    remotePatterns: [
      { protocol: "https", hostname: "www.berlinsbi.com" },
      { protocol: "https", hostname: "encrypted-tbn0.gstatic.com" },
    ],
  },
  eslint: {
    // Lint runs as its own CI step (`yarn lint`); don't fail the production
    // build on lint-only errors (e.g. no-explicit-any).
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;

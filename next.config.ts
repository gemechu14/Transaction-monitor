import type { NextConfig } from "next";

// scripts/deploy-test.sh builds with NEXT_OUTPUT=standalone: the app plus only the packages it
// uses, so the server needs nothing but Node.js. Images are served as they are there, since the
// image optimiser built on Windows has no Linux binary. The build folder is the root, so a
// lockfile in a parent folder can't nest the output.
const standalone = process.env.NEXT_OUTPUT === "standalone";

const nextConfig: NextConfig = {
  ...(standalone && {
    output: "standalone",
    outputFileTracingRoot: process.cwd(),
    turbopack: { root: process.cwd() },
    images: { unoptimized: true },
  }),
  async rewrites() {
    // Proxies every /api call to the TM backend (the frontend has no API routes of its
    // own) so the browser sees them as same-origin requests — sidesteps the backend's CORS gap entirely for
    // local dev (see FRONTEND_INTEGRATION.md). Only active when AUTH_BACKEND_URL
    // is set; leave unset once the backend is deployed behind the same origin.
    const authBackend = process.env.AUTH_BACKEND_URL;
    if (!authBackend) return [];

    return [{ source: "/api/:path*", destination: `${authBackend}/api/:path*` }];
  },
};

export default nextConfig;

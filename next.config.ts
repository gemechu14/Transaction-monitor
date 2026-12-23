import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async redirects() {
    return [
      { source: "/journal", destination: "/white-papers", permanent: true },
      { source: "/journal/:slug", destination: "/white-papers/:slug", permanent: true },
      // Canonical scenario routes moved from /decision-labs and /labs to /scenarios.
      // Keep old links (and the original DL-001 demo URL) working.
      { source: "/decision-labs", destination: "/scenarios", permanent: true },
      { source: "/labs/dl-001", destination: "/scenarios/dl-001-the-easy-tie", permanent: true },
      { source: "/labs/dl-001-the-easy-tie", destination: "/scenarios/dl-001-the-easy-tie", permanent: true },
      { source: "/labs/:slug", destination: "/scenarios/:slug", permanent: true },
    ];
  },
};

export default nextConfig;

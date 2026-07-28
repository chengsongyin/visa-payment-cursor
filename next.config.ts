import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standalone output for lean container images on AKS
  output: "standalone",
};

export default nextConfig;

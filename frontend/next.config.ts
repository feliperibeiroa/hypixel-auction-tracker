import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone", // gera um servidor mínimo para o Docker
};

export default nextConfig;

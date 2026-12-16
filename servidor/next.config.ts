import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // A pasta servidor é a raiz do servidor, mesmo com o package-lock da SPA na raiz do repositório.
  turbopack: { root: process.cwd() },
};

export default nextConfig;

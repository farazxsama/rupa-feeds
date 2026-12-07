/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // mysql2 uses Node APIs that must not be bundled into server chunks.
  serverExternalPackages: ["mysql2"],
};

export default nextConfig;

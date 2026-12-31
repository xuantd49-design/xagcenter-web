/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [{ source: "/reset", headers: [{ key: "Referrer-Policy", value: "no-referrer" }, { key: "Cache-Control", value: "no-store" }] }];
  },
  async redirects() {
    return [
      { source: "/admin/catalogue", destination: "/admin/catalog", permanent: false },
      { source: "/admin/versions", destination: "/admin/releases", permanent: false },
    ];
  },
};

export default nextConfig;

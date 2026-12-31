/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      { source: "/admin/catalogue", destination: "/admin/catalog", permanent: false },
      { source: "/admin/versions", destination: "/admin/releases", permanent: false },
    ];
  },
};

export default nextConfig;

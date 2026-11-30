import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "www.jamtorque.com",
        pathname: "/products/**",
      },
    ],
  },
  async redirects() {
    return [
      {
        source: "/products/pneumatic-torque-wrenches",
        destination: "/products/pneumatic-torque-guns",
        permanent: true,
      },
      {
        source: "/products/pumps-tensioners-rams",
        destination: "/products",
        permanent: true,
      },
      {
        source: "/products/torque-wrenches-specialty-tooling",
        destination: "/products",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;

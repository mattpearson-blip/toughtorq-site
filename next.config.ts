import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/BT-Series-Cut-Sheet.pdf",
        destination: "/BTORQ-Series-Cut-Sheet.pdf",
        permanent: true,
      },
      {
        source: "/TOUGH-TORQ-BT-GUN.png",
        destination: "/toughtorq-btorq-battery-torque-gun.png",
        permanent: true,
      },
      {
        source: "/battery-torque-gun.png",
        destination: "/toughtorq-btorq-battery-torque-gun.png",
        permanent: true,
      },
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

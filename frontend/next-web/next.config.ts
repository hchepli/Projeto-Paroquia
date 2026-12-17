import type { NextConfig } from "next";

// Lido no build: trocar de storage exige novo build.
const imageHosts = (process.env.IMAGE_HOSTS ?? "res.cloudinary.com").split(",").map((host) => host.trim());

const nextConfig: NextConfig = {
  images: {
    remotePatterns: imageHosts.map((hostname) => ({ protocol: "https", hostname })),
  },
};

export default nextConfig;

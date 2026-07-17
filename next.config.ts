import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
    // Garde les pages dynamiques 30 s dans le cache du routeur client :
    // revenir sur une page déjà visitée est instantané. Les server actions
    // purgent ce cache via revalidatePath après chaque écriture.
    staleTimes: {
      dynamic: 30,
    },
  },
};

export default nextConfig;

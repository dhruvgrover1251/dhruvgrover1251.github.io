/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  // Lets a build run while `next dev` is using .next (NEXT_DIST_DIR=.next-build npm run build).
  distDir: process.env.NEXT_DIST_DIR || ".next",
  images: {
    unoptimized: true,
  },
};

module.exports = nextConfig;

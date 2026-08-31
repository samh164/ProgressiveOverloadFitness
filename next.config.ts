import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  // Pins the workspace root to this project so Turbopack ignores an unrelated
  // package-lock.json in a parent directory outside this git repository.
  turbopack: {
    root: path.resolve(import.meta.dirname),
  },
};

export default nextConfig;

import type { NextConfig } from 'next';
import config from './config/default.json';
const nextConfig: NextConfig = { output: 'export', experimental: { cpus: 1, webpackBuildWorker: false }, trailingSlash: true, basePath: config.basePath, images: { unoptimized: true }, transpilePackages: ['@barber/core','@barber/design-system'], typescript: { tsconfigPath: 'tsconfig.json' } };
export default nextConfig;

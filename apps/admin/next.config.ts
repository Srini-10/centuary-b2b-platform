import type { NextConfig } from 'next';

const apiUrl = process.env.API_URL ?? 'http://localhost:4100';

const config: NextConfig = {
  agentRules: false,
  devIndicators: { position: 'bottom-right' },
  transpilePackages: ['@cz/ui'],
  rewrites() {
    return Promise.resolve([{ source: '/api/:path*', destination: `${apiUrl}/:path*` }]);
  },
};

export default config;

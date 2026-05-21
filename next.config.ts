import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  // Allow access to remote image placeholder.
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**', // This allows any path under the hostname
      },
    ],
  },
  output: 'standalone',
  transpilePackages: ['motion'],
  // Allow TradingView widgets and iframes
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://s3.tradingview.com https://s.tradingview.com https://www.tradingview.com https://*.tradingview.com",
              "frame-src https://www.tradingview.com https://s3.tradingview.com https://s.tradingview.com https://*.tradingview.com",
              "connect-src 'self' https://*.tradingview.com https://*.groww.in https://api.x.ai https://api.deepseek.com https://api.openai.com https://api.anthropic.com https://generativelanguage.googleapis.com https://query1.finance.yahoo.com https://api.binance.com",
              "img-src 'self' data: https://*.tradingview.com https://picsum.photos",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://*.tradingview.com",
              "font-src 'self' https://fonts.gstatic.com",
              "worker-src blob:",
            ].join('; '),
          },
        ],
      },
    ];
  },
  webpack: (config, {dev}) => {
    // HMR is disabled in AI Studio via DISABLE_HMR env var.
    // Do not modify file watching is disabled to prevent flickering during agent edits.
    if (dev && process.env.DISABLE_HMR === 'true') {
      config.watchOptions = {
        ignored: /.*/,
      };
    }
    return config;
  },
};

export default nextConfig;

/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    // Use environment variable for API URL, with fallbacks
    const apiUrl = process.env.NEXT_PUBLIC_HUMMINGBOT_API_URL
      || (process.env.NODE_ENV === 'development'
          ? 'http://localhost:8000'
          : 'http://localhost:8000') // Default to localhost if no env var set

    return [
      {
        source: '/api/hummingbot/:path*',
        destination: `${apiUrl}/:path*`,
      }
    ];
  },
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          { key: 'Access-Control-Allow-Credentials', value: 'true' },
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Access-Control-Allow-Methods', value: 'GET,OPTIONS,PATCH,DELETE,POST,PUT' },
          { key: 'Access-Control-Allow-Headers', value: 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization' },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
/** @type {import('next').NextConfig} */
const nextConfig = {
  // Exclude supabase folder from build
  webpack: (config) => {
    config.watchOptions = {
      ...config.watchOptions,
      ignored: ['**/supabase/**', '**/node_modules/**']
    }
    return config
  }
}

module.exports = nextConfig

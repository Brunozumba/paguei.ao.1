/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [
      { source: '/app/atividade', destination: '/app/recebimentos', permanent: false },
      {
        source: '/app/atividade/exportar',
        destination: '/app/recebimentos/exportar',
        permanent: false,
      },
      { source: '/app/carregar', destination: '/app/receber', permanent: false },
      { source: '/app/transferir', destination: '/app/receber', permanent: false },
    ]
  },
}

export default nextConfig

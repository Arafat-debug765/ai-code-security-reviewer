import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'AI Code Security Viewer',
    short_name: 'Security Viewer',
    description: 'AI-powered security review on every pull request.',
    start_url: '/',
    display: 'standalone',
    background_color: '#060A13',
    theme_color: '#060A13',
    icons: [
      { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
    ],
  };
}

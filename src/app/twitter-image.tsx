import OGImage, { alt, size, contentType } from './opengraph-image';

// `runtime` must be declared directly in this file — Next.js doesn't follow
// a re-export for the runtime config.
export const runtime = 'edge';
export { alt, size, contentType };
export default OGImage;

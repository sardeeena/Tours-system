export const HERO_IMAGE_URL = '/images/hero-white-island.webp';

export const OPTIMIZED_DESTINATION_IMAGE_BY_SOURCE: Record<string, string> = {
  'https://uvtbtpxtrrmaublrztgv.supabase.co/storage/v1/object/public/tour-media/tours/1794698747197-ym6i48-Boattrip098.webp': '/images/destinations/sharm-el-sheikh.webp',
  'https://uvtbtpxtrrmaublrztgv.supabase.co/storage/v1/object/public/tour-media/tours/1794698761078-i17pcl-Orange_Beach.webp': '/images/destinations/hurghada.webp',
  'https://uvtbtpxtrrmaublrztgv.supabase.co/storage/v1/object/public/tour-media/tours/1794699075326-7oloqr-luxorlandmarks.webp': '/images/destinations/luxor.webp',
  'https://uvtbtpxtrrmaublrztgv.supabase.co/storage/v1/object/public/tour-media/tours/1794698756992-oufv9t-Giza_890.webp': '/images/destinations/cairo.webp',
};

export function getOptimizedDestinationImage(source: string | null | undefined): string | undefined {
  if (!source) return undefined;
  return OPTIMIZED_DESTINATION_IMAGE_BY_SOURCE[source] || source;
}

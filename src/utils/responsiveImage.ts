export interface ResponsiveImageSource {
  src: string;
  srcSet?: string;
}

/**
 * Existing production tour-media objects have pre-generated 800px and 1600px
 * WebP derivatives. Keep external/legacy URLs unchanged; use responsive
 * candidates only after the production optimizer has created those files.
 */
export function getResponsiveImageSource(
  imageUrl: string | null | undefined,
  preferredWidth: 800 | 1600 = 800,
): ResponsiveImageSource {
  if (!imageUrl) return { src: '' };

  try {
    const parsed = new URL(imageUrl);
    if (parsed.hostname !== 'uvtbtpxtrrmaublrztgv.supabase.co') return { src: imageUrl };

    const marker = '/storage/v1/object/public/tour-media/optimized/';
    const markerIndex = parsed.pathname.indexOf(marker);
    if (markerIndex < 0) return { src: imageUrl };

    const relativePath = parsed.pathname.slice(markerIndex + marker.length).replace(/^(?:800|1600)\//, '');
    if (!relativePath || relativePath === parsed.pathname.slice(markerIndex + marker.length)) {
      return { src: imageUrl };
    }

    const forWidth = (width: 800 | 1600) => {
      const candidate = new URL(parsed.toString());
      candidate.pathname = parsed.pathname.slice(0, markerIndex) + marker + width + '/' + relativePath;
      return candidate.toString();
    };

    return {
      src: forWidth(preferredWidth),
      srcSet: forWidth(800) + ' 800w, ' + forWidth(1600) + ' 1600w',
    };
  } catch {
    return { src: imageUrl };
  }
}

import { Category, Tour } from '../types';
import { APP_CONFIG } from '../config/appConfig';
import { supabase, isSupabaseConfigured } from './supabaseClient';
import { readPublicDataCache, writePublicDataCache } from './publicDataCache';

export interface SeoMetadata {
  title: string;
  description: string;
  keywords?: string[];
  canonicalUrl?: string;
  ogType?: 'website' | 'article' | 'product';
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogImageAlt?: string;
  twitterCard?: 'summary' | 'summary_large_image';
  robotsIndex?: boolean;
  robotsFollow?: boolean;
  schemaJsonLd?: Record<string, unknown> | null;
}

const DEFAULT_TITLE = 'Awesome Adventure Tours | Boat Trips, Island Tours & Safaris';
const DEFAULT_DESCRIPTION = 'Discover boat trips, island experiences, snorkeling, diving and desert safaris across Egypt. Compare tour details and book with confidence.';
const DEFAULT_IMAGE = 'https://awesomeadventure.tours/logo.png';
const SITE_NAME = 'Awesome Adventure Tours';

/**
 * Updates or creates a <meta> element in the document head
 */
function setMetaTag(attribute: 'name' | 'property', attrValue: string, content: string): void {
  if (typeof document === 'undefined') return;

  let element = document.head.querySelector(`meta[${attribute}="${attrValue}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, attrValue);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

/**
 * Updates or creates a canonical <link> element
 */
function setCanonicalUrl(url: string): void {
  if (typeof document === 'undefined') return;

  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

/**
 * Injects or updates Schema.org JSON-LD structured data in the document head
 */
function setSchemaJsonLd(schemaData?: Record<string, unknown> | null): void {
  if (typeof document === 'undefined') return;

  const SCRIPT_ID = 'rse-schema-jsonld';
  let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;

  if (!schemaData) {
    if (script) script.remove();
    return;
  }

  if (!script) {
    script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }

  script.textContent = JSON.stringify(schemaData, null, 2);
}

/**
 * Loads optional SEO overrides saved by Admin > SEO & Meta Tags.
 * Page records are keyed by page_slug; entity records use their UUID entity_id.
 */
let refreshingSeoCache = new Set<string>();

export async function getStoredSeoMetadata(
  entityType: string,
  identifier: string,
  usePageSlug = false,
  forceRefresh = false
): Promise<Partial<SeoMetadata> | null> {
  const cacheKey = `seo:${entityType}:${usePageSlug ? 'slug' : 'id'}:${identifier}`;
  if (!forceRefresh) {
    const cached = readPublicDataCache<Partial<SeoMetadata> | null>(cacheKey);
    if (cached) {
      if (!cached.isFresh && !refreshingSeoCache.has(cacheKey)) {
        refreshingSeoCache.add(cacheKey);
        void getStoredSeoMetadata(entityType, identifier, usePageSlug, true)
          .catch((error) => console.warn('Background SEO metadata refresh failed:', error))
          .finally(() => refreshingSeoCache.delete(cacheKey));
      }
      return cached.data;
    }
  }
  if (!isSupabaseConfigured()) return null;

  try {
    let query = supabase
      .from('seo_metadata')
      .select('seo_title, meta_description, seo_keywords, canonical_url, og_title, og_description, og_image, robots_index, robots_follow, structured_data')
      .eq('entity_type', entityType);

    query = usePageSlug
      ? query.eq('page_slug', identifier)
      : query.eq('entity_id', identifier);

    const { data, error } = await query.maybeSingle();
    if (error) {
      console.warn('Could not load saved SEO metadata:', error);
      return null;
    }
    if (!data) {
      writePublicDataCache(cacheKey, null);
      return null;
    }

    const schema = data.structured_data;
    const metadata: Partial<SeoMetadata> = {};

    if (data.seo_title) metadata.title = data.seo_title;
    if (data.meta_description) metadata.description = data.meta_description;
    if (data.canonical_url) {
      try {
        const candidate = new URL(data.canonical_url, 'https://awesomeadventure.tours');
        if (candidate.protocol === 'https:' && candidate.hostname.toLowerCase() === 'awesomeadventure.tours') {
          metadata.canonicalUrl = candidate.toString();
        }
      } catch {
        // Ignore invalid or off-domain canonical overrides; the route self-canonical remains.
      }
    }
    if (data.og_title) metadata.ogTitle = data.og_title;
    if (data.og_description) metadata.ogDescription = data.og_description;
    if (data.og_image) metadata.ogImage = data.og_image;
    if (Array.isArray(data.seo_keywords) && data.seo_keywords.length > 0) {
      metadata.keywords = data.seo_keywords;
    }
    if (data.robots_index !== null && data.robots_index !== undefined) {
      metadata.robotsIndex = data.robots_index;
    }
    if (data.robots_follow !== null && data.robots_follow !== undefined) {
      metadata.robotsFollow = data.robots_follow;
    }
    if (schema && typeof schema === 'object' && !Array.isArray(schema)) {
      metadata.schemaJsonLd = schema as Record<string, unknown>;
    }

    writePublicDataCache(cacheKey, metadata);
    return metadata;
  } catch (err) {
    console.warn('Saved SEO metadata lookup failed:', err);
    return null;
  }
}

/**
 * Dynamic Meta-Tag Generator Service
 * Updates titles, meta descriptions, OpenGraph, Twitter Cards, canonical URLs, and Schema.org JSON-LD
 */
export const seoService = {
  /**
   * Applies metadata configuration dynamically to the document head
   */
  apply(meta: SeoMetadata): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    // 1. Browser Title
    document.title = meta.title || DEFAULT_TITLE;

    // 2. Standard Meta Description
    setMetaTag('name', 'description', meta.description || DEFAULT_DESCRIPTION);

    // 3. Keywords
    if (meta.keywords && meta.keywords.length > 0) {
      setMetaTag('name', 'keywords', meta.keywords.join(', '));
    } else {
      document.head.querySelector('meta[name="keywords"]')?.remove();
    }

    // 4. Canonical URL
    const hostname = window.location.hostname.toLowerCase();
    const canonicalOrigin = hostname === 'awesomeadventure.tours' || hostname === 'www.awesomeadventure.tours'
      ? 'https://awesomeadventure.tours'
      : window.location.origin;
    const canonical = meta.canonicalUrl || `${canonicalOrigin}${window.location.pathname}`;
    setCanonicalUrl(canonical);

    // 5. Robots directives
    const robots = `${meta.robotsIndex === false ? 'noindex' : 'index'}, ${meta.robotsFollow === false ? 'nofollow' : 'follow'}`;
    setMetaTag('name', 'robots', robots);

    // 6. OpenGraph Tags
    const ogTitle = meta.ogTitle || meta.title || DEFAULT_TITLE;
    const ogDescription = meta.ogDescription || meta.description || DEFAULT_DESCRIPTION;
    setMetaTag('property', 'og:title', ogTitle);
    setMetaTag('property', 'og:description', ogDescription);
    setMetaTag('property', 'og:url', canonical);
    setMetaTag('property', 'og:site_name', SITE_NAME);
    setMetaTag('property', 'og:type', meta.ogType || 'website');

    const ogImg = meta.ogImage || DEFAULT_IMAGE;
    setMetaTag('property', 'og:image', ogImg);
    if (meta.ogImageAlt) {
      setMetaTag('property', 'og:image:alt', meta.ogImageAlt);
    }

    // 7. Twitter / X Cards
    setMetaTag('name', 'twitter:card', meta.twitterCard || 'summary_large_image');
    setMetaTag('name', 'twitter:title', ogTitle);
    setMetaTag('name', 'twitter:description', ogDescription);
    setMetaTag('name', 'twitter:image', ogImg);

    // 7. Schema.org JSON-LD
    // Keep the server-rendered route schema during hydration when a route's
    // client metadata does not define a replacement. Removing it here makes
    // otherwise indexable SSR pages lose their structured data after hydration.
    if (meta.schemaJsonLd !== undefined) setSchemaJsonLd(meta.schemaJsonLd);
  },

  /**
   * Generates tailored SEO metadata for an Excursion Detail Page
   */
  generateTourSeo(tour: Tour): SeoMetadata {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://awesomeadventure.tours';
    const tourUrl = `${origin}/excursions/${tour.slug}`;
    const formattedPrice = `€${tour.priceEur}`;

    const title = `${tour.title} (${tour.destination}) | Direct Booking`;
    const description = `Book ${tour.title} in ${tour.destination}. ${tour.durationLabel}. Check this excursion's pickup details, inclusions, and cancellation terms before booking. From ${formattedPrice}/person.`;

    const schemaJsonLd: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'TouristTrip',
      name: tour.title,
      description: tour.shortDescription,
      image: [tour.primaryImage, ...(tour.galleryImages || [])],
      touristType: ['Snorkelers', 'Couples', 'Families', 'Divers'],
      offers: {
        '@type': 'Offer',
        price: tour.priceEur,
        priceCurrency: 'EUR',
        url: tourUrl,
        seller: {
          '@type': 'TravelAgency',
          name: SITE_NAME,
          telephone: APP_CONFIG.SUPPORT_PHONE,
        },
      },
      provider: {
        '@type': 'TravelAgency',
        name: SITE_NAME,
        telephone: APP_CONFIG.SUPPORT_PHONE,
        url: origin,
      },
      itinerary: {
        '@type': 'ItemList',
        itemListElement: (tour.itinerary || []).map((item, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: `${item.time} - ${item.title}`,
          description: item.description || '',
        })),
      },
    };

    if (tour.reviewCount > 0 && tour.rating > 0) {
      schemaJsonLd.aggregateRating = {
        '@type': 'AggregateRating',
        ratingValue: tour.rating.toFixed(1),
        reviewCount: tour.reviewCount,
        bestRating: '5',
        worstRating: '1',
      };
    }

    return {
      title,
      description,
      keywords: [
        tour.title,
        tour.destination,
        tour.category,
        'Egypt coastal tours',
        'Hurghada boat trip',
      ],
      canonicalUrl: tourUrl,
      ogType: 'product',
      ogImage: tour.primaryImage,
      ogImageAlt: tour.title,
      twitterCard: 'summary_large_image',
      schemaJsonLd,
    };
  },

  /**
   * Generates tailored SEO metadata for Category & Filter Views
   */
  generateCategorySeo(categoryName: string, tourCount: number, matchingTours: Tour[] = [], category?: Category): SeoMetadata {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://awesomeadventure.tours';
    const isAll = categoryName === 'All' || !categoryName;

    const title = category?.seoTitle?.trim() || (isAll
      ? 'Boat Trips & Island Tours in Egypt | Awesome Adventure Tours'
      : `${categoryName} Tours in Egypt | Awesome Adventure Tours`);

    const description = category?.seoDescription?.trim() || (isAll
      ? `Compare ${tourCount} Red Sea boat trips, island cruises, snorkeling reefs, and desert safaris. Review pickup details, inclusions, and cancellation terms for each excursion.`
      : `Explore ${tourCount} ${categoryName.toLowerCase()} in Hurghada and the Red Sea. Compare departure details, inclusions, and pickup arrangements for each excursion.`);

    const schemaJsonLd: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: isAll ? 'Awesome Adventure Tours Experiences' : `${categoryName} Tours | Awesome Adventure Tours`,
      description,
      numberOfItems: tourCount,
      itemListElement: matchingTours.slice(0, 10).map((t, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: t.title,
        url: `${origin}/excursions/${t.slug}`,
      })),
    };

    return {
      title,
      description,
      keywords: [
        ...(category?.seoKeywords || []).filter((keyword) => typeof keyword === 'string' && keyword.trim().length > 0),
        categoryName,
        'Egypt boat trips and island tours',
        'Hurghada boat trips',
        'Giftun island',
        'snorkeling reefs',
        'desert safari',
      ],
      canonicalUrl: `${origin}/excursions`,
      ogType: 'website',
      ogImage: matchingTours[0]?.primaryImage || DEFAULT_IMAGE,
      ogImageAlt: title,
      twitterCard: 'summary_large_image',
      schemaJsonLd,
    };
  },

  /**
   * Generates tailored SEO metadata for Destination Views
   */
  generateDestinationSeo(destinationName: string, tourCount: number): SeoMetadata {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://awesomeadventure.tours';
    const title = `${destinationName} Excursions & Boat Tours | Red Sea Direct Booking`;
    const description = `Discover ${tourCount} excursions departing directly from ${destinationName}. Island cruises, coral reef snorkeling, PADI diving, and desert quad safaris.`;

    return {
      title,
      description,
      canonicalUrl: `${origin}/excursions`,
      ogType: 'website',
      ogImage: DEFAULT_IMAGE,
      ogImageAlt: title,
      twitterCard: 'summary_large_image',
    };
  },

  /**
   * Default Homepage SEO & Organization Schema
   */
  generateDefaultSeo(): SeoMetadata {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://awesomeadventure.tours';

    const schemaJsonLd: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'TravelAgency',
      name: SITE_NAME,
      alternateName: 'Awesome Adventure Tours',
      description: DEFAULT_DESCRIPTION,
      url: origin,
      telephone: APP_CONFIG.SUPPORT_PHONE,
      priceRange: '€€',
      currenciesAccepted: 'EUR, USD, GBP, EGP',
      paymentAccepted: 'Cash, Credit Card, Pay at Pickup',
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Hurghada',
        addressRegion: 'Red Sea Governorate',
        addressCountry: 'EG',
      },
      geo: {
        '@type': 'GeoCoordinates',
        latitude: '27.2579',
        longitude: '33.8116',
      },
      openingHoursSpecification: {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: [
          'Monday',
          'Tuesday',
          'Wednesday',
          'Thursday',
          'Friday',
          'Saturday',
          'Sunday',
        ],
        opens: '06:00',
        closes: '22:00',
      },
    };

    return {
      title: DEFAULT_TITLE,
      description: DEFAULT_DESCRIPTION,
      canonicalUrl: origin,
      ogType: 'website',
      ogImage: DEFAULT_IMAGE,
      ogImageAlt: SITE_NAME,
      twitterCard: 'summary_large_image',
      schemaJsonLd,
    };
  },
};

export {
  SEO_DEFAULTS,
  HOMEPAGE_FAQS,
  generateHomeJsonLd,
  generateTourJsonLd,
  generateDestinationJsonLd,
  generateBreadcrumbsJsonLd,
  STATIC_ROUTE_SEO,
  getPageSeo,
} from './seoConfig';

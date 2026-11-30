import React from 'react';
import { SearchModule } from './SearchModule';
import { Destination, Category } from '../../types';
import { HERO_IMAGE_URL } from '../../config/media';
import { getResponsiveImageSource } from '../../utils/responsiveImage';

interface HeroProps {
  onSearch: (filters: { destination: string; category: string; date: string; guests: number }) => void;
  resultCount?: number;
  destinations?: Destination[];
  categories?: Category[];
}

export const Hero: React.FC<HeroProps> = ({ onSearch, resultCount, destinations, categories }) => {
  const heroImageSource = getResponsiveImageSource(HERO_IMAGE_URL, 1600);
  return (
  <section className="relative z-10 w-full overflow-hidden bg-gradient-to-b from-[#E2F1F3] via-[#EFF7F8] to-[#FAF8F5] text-stone-900 dark:bg-[#0E1B2A] dark:text-white">
    {/* One optimized hero image: no rotating slides, hidden preloads or background image swaps. */}
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      <img
        src={heroImageSource.src}
        srcSet={heroImageSource.srcSet}
        sizes="100vw"
        alt=""
        aria-hidden="true"
        loading="eager"
        fetchPriority="high"
        decoding="async"
        className="h-full w-full object-cover object-center"
      />
    </div>

    <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-[#0E1B2A]/10 via-[#0E1B2A]/[0.04] to-[#FAF8F5]/45 dark:from-[#0E1B2A]/35 dark:via-[#0E1B2A]/20 dark:to-[#0E1B2A]/75" />
    <div className="absolute inset-0 pointer-events-none bg-gradient-to-r from-[#FAF8F5]/10 via-transparent to-[#FAF8F5]/10 dark:from-black/10 dark:via-transparent dark:to-black/10" />

    <div className="relative mx-auto max-w-7xl px-4 pb-8 pt-8 sm:px-8 sm:pb-10 sm:pt-12">
      <div className="mb-5 ml-0 mr-auto min-h-[100px] max-w-3xl rounded-2xl border border-white/35 bg-white/30 px-4 py-4 text-left shadow-lg shadow-black/10 backdrop-blur-sm sm:mb-6 sm:rounded-3xl sm:px-6 sm:py-5 [direction:ltr] dark:bg-[#0E1B2A]/40">
        <h1 className="mb-3 text-left font-display text-3xl font-normal leading-[1.12] tracking-tight text-stone-900 drop-shadow-[0_1px_1px_rgba(255,255,255,0.12)] sm:text-5xl lg:text-6xl dark:text-white [text-wrap:balance]">
          Orange Bay &amp;{' '}
          <span className="bg-gradient-to-r from-[#0A6C74] via-[#0D838C] to-[#0A6C74] bg-clip-text font-serif italic text-transparent dark:from-[#60C3CC] dark:via-[#91E4EB] dark:to-[#A3E8ED]">
            Giftun Island
          </span>
        </h1>
        <p className="ml-0 mr-auto max-w-2xl text-left text-sm font-medium leading-relaxed text-stone-800 drop-shadow-sm sm:text-base lg:text-lg dark:text-white">
          Visit Orange Bay and Paradise Island, swim in clear water and snorkel over Red Sea reefs. Dolphins live here too, but sightings are never guaranteed.
        </p>
      </div>

      <div className="relative z-20 ml-0 mr-auto mt-6 w-full max-w-5xl pb-1 hero-search-enter sm:mt-8">
        <SearchModule onSearch={onSearch} resultCount={resultCount} destinations={destinations} categories={categories} />
      </div>
    </div>
  </section>
  );
};

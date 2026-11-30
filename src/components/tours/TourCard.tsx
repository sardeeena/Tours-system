import React from 'react';
import { motion } from 'motion/react';
import { Star, Clock, MapPin, ArrowRight, Heart, Eye, Scale, Sparkles, Compass } from 'lucide-react';
import { Tour, CurrencyConfig } from '../../types';
import { formatPrice } from '../../data/toursData';
import { getTourAdultRateEur } from '../../services/pricingService';
import { useWishlist } from '../../contexts/WishlistContext';
import { useComparison } from '../../contexts/ComparisonContext';
import { getResponsiveImageSource } from '../../utils/responsiveImage';

interface TourCardProps {
  tour: Tour;
  currency: CurrencyConfig;
  onViewTour: (tour: Tour) => void;
  onBookNow?: (tour: Tour) => void;
  onQuickView?: (tour: Tour) => void;
}

export const TourCard: React.FC<TourCardProps> = ({
  tour,
  currency,
  onViewTour,
  onBookNow,
  onQuickView,
}) => {
  const { isFavorite, toggleFavorite } = useWishlist();
  const { isCompared, toggleCompare } = useComparison();

  const favorite = isFavorite(tour.slug);
  const compared = isCompared(tour.slug);
  const primaryImageSource = getResponsiveImageSource(tour.primaryImage);

  return (
    <motion.article 
      whileHover={{ y: -6 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className="bg-white/85 dark:bg-[#132235]/85 backdrop-blur-xl rounded-2xl border border-white/70 dark:border-white/10 shadow-md overflow-hidden flex flex-col hover:border-[#0A6C74]/50 hover:shadow-xl transition-all duration-300 group h-full relative"
    >
      {/* Photo with smooth zoom and vignette */}
      <div className="tour-card-media relative overflow-hidden bg-stone-100 shrink-0">
        <button type="button" onClick={() => onViewTour(tour)} aria-label={`View ${tour.title} details`} className="absolute inset-0 z-0 h-full w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0A6C74]">
          {tour.primaryImage ? (
            <img src={primaryImageSource.src} srcSet={primaryImageSource.srcSet} sizes="(max-width: 768px) 100vw, 33vw" alt="" className="h-full w-full object-cover group-hover:scale-108 transition-transform duration-700 ease-out" loading="lazy" decoding="async" />
          ) : (
            <span className="flex h-full w-full flex-col items-center justify-center bg-stone-200 text-stone-500">
              <Compass className="mb-1 h-8 w-8 text-[#0A6C74]" aria-hidden="true" />
              <span className="text-[10px] font-medium uppercase tracking-wide">Photo Coming Soon</span>
            </span>
          )}
        </button>
        {/* Cinematic gradient vignette */}
        <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-t from-black/60 via-transparent to-black/30" />

        {/* Badge */}
        {tour.badge && (
          <div className="absolute top-2 left-2 sm:top-3 sm:left-3 bg-white/95 dark:bg-[#0E1B2A]/90 backdrop-blur-md text-stone-900 dark:text-white text-[10px] font-bold px-2.5 py-1 rounded-full tracking-wider uppercase border border-stone-200/60 dark:border-white/10 shadow-sm flex items-center space-x-1">
            <Sparkles className="w-3 h-3 text-[#0A6C74] dark:text-[#60C3CC]" />
            <span>{tour.badge}</span>
          </div>
        )}

        {/* Quick View Button on Image Hover */}
        {onQuickView && (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickView(tour);
            }}
            className="absolute inset-0 m-auto w-32 h-10 rounded-full bg-white/95 text-stone-900 text-xs font-semibold shadow-xl flex items-center justify-center space-x-1.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-all duration-200 hover:bg-white z-10 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A6C74]"
          >
            <Eye className="w-3.5 h-3.5 text-[#0A6C74]" />
            <span>Quick View</span>
          </motion.button>
        )}

        {/* Wishlist Heart Button with Bouncy Tap Feedback */}
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.8 }}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(tour.slug, tour.title);
          }}
          className={`absolute top-2 right-2 sm:top-3 sm:right-3 p-2 sm:p-2.5 rounded-full backdrop-blur-md transition-all duration-200 z-20 cursor-pointer ${
            favorite
              ? 'bg-rose-50 text-rose-600 shadow-md scale-105'
              : 'bg-black/40 text-white hover:bg-white hover:text-stone-900'
          }`}
          title={favorite ? 'Remove from saved' : 'Save to wishlist'}
          aria-label={favorite ? 'Remove from saved' : 'Save to wishlist'}
        >
          <Heart className={`w-4 h-4 ${favorite ? 'fill-current text-rose-600' : ''}`} />
        </motion.button>

      </div>

      {/* Content */}
      <div className="p-3 sm:p-5 flex-1 flex flex-col justify-between space-y-2.5 sm:space-y-3 min-w-0">
        <div>
          {/* Unboxed Metadata Line */}
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[9px] sm:text-[11px] text-stone-500 font-medium mb-1.5 min-w-0">
            <span className="flex items-center text-[#0A6C74] font-semibold">
              <MapPin className="w-3 h-3 mr-1 shrink-0" />
              {tour.destination}
            </span>
            <span aria-hidden="true" className="text-stone-300 hidden sm:inline">·</span>
            <span className="truncate max-w-[120px] text-stone-600 hidden sm:inline">{tour.category}</span>
            <span aria-hidden="true" className="text-stone-300 hidden sm:inline">·</span>
            <span className="flex items-center text-stone-600 shrink-0">
              <Clock className="w-3 h-3 mr-1 text-stone-400 shrink-0" />
              {tour.durationHours}h
            </span>
          </div>

          {/* Tour Title */}
          <h3 className="mb-1.5 font-display text-sm font-bold leading-snug text-[#0E1B2A] dark:text-white sm:mb-2 sm:min-h-[44px] sm:text-base">
            <button type="button" onClick={() => onViewTour(tour)} title={tour.title} className="line-clamp-2 text-left transition-colors hover:text-[#0A6C74] focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A6C74] dark:hover:text-[#2dd4bf]">
              {tour.title}
            </button>
          </h3>

          {/* Short description */}
          <p className="text-[11px] sm:text-xs text-stone-600 dark:text-slate-300 line-clamp-2 leading-relaxed mb-2 sm:mb-3 sm:min-h-[36px]">
            {tour.shortDescription}
          </p>

          {/* Rating */}
          <div className="flex items-center flex-wrap gap-x-1.5 mb-2 text-xs">
            {tour.reviewCount > 0 ? (
              <>
                <div className="flex text-amber-400">
                  {[...Array(5)].map((_, i) => (
                    <Star 
                      key={i} 
                      className={`w-3.5 h-3.5 ${i < Math.floor(tour.rating) ? 'fill-current' : 'fill-current opacity-25'}`} 
                    />
                  ))}
                </div>
                <span className="font-bold text-stone-900 text-xs font-mono">{tour.rating.toFixed(1)}</span>
                <span className="text-stone-400">·</span>
                <span className="text-stone-500 text-[11px]">({tour.reviewCount} reviews)</span>
              </>
            ) : (
              <span className="text-stone-500 text-[11px] font-medium">No reviews yet</span>
            )}
          </div>

          {/* Pickup info */}
          <div className="hidden sm:flex text-[11px] text-stone-500 items-center">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 shrink-0" />
            <span className="truncate">{tour.pickupInfo}</span>
          </div>
        </div>

        {/* Compare Checkbox & Pricing Row */}
        <div className="pt-2 sm:pt-3 border-t border-stone-100 space-y-2 sm:space-y-2.5">
          {/* Quick comparison toggle button */}
          <div className="hidden sm:flex items-center justify-between text-[11px]">
            <button
              type="button"
              onClick={() => toggleCompare(tour.slug, tour.title)}
              className={`flex items-center space-x-1.5 font-medium transition-colors cursor-pointer ${
                compared
                  ? 'text-[#0A6C74] font-semibold'
                  : 'text-stone-400 hover:text-stone-700'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              <span>{compared ? 'In Comparison' : 'Compare'}</span>
            </button>

            {onQuickView && (
              <button
                type="button"
                onClick={() => onQuickView(tour)}
                className="text-stone-400 hover:text-[#0A6C74] font-medium transition-colors cursor-pointer"
              >
                Quick details
              </button>
            )}
          </div>

          {/* Pricing & Primary Action */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="block text-[10px] uppercase font-bold text-stone-400 tracking-wider">From</span>
              <div className="flex items-baseline space-x-1">
                <span className="text-base sm:text-lg font-bold text-[#0E1B2A] font-mono">
                  {formatPrice(getTourAdultRateEur(tour), currency)}
                </span>
                <span className="text-[11px] text-stone-500 font-medium">/ person</span>
              </div>
            </div>

            <div className="flex items-center space-x-1.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => onViewTour(tour)}
                className="flex-1 sm:flex-none min-h-10 px-2.5 sm:px-3 py-2 sm:py-2 text-xs font-semibold text-stone-700 hover:text-stone-900 bg-stone-100 hover:bg-stone-200/80 rounded-xl transition-all cursor-pointer"
              >
                Details
              </button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={() => (onBookNow ? onBookNow(tour) : onViewTour(tour))}
                className="flex-1 sm:flex-none min-h-10 justify-center px-2.5 sm:px-3.5 py-2 sm:py-2 text-xs font-semibold text-white bg-gradient-to-r from-[#0A6C74] to-[#0D838C] hover:from-[#08565C] hover:to-[#0A6C74] rounded-xl transition-all shadow-xs flex items-center space-x-1 group/btn cursor-pointer"
              >
                <span>Book</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
              </motion.button>
            </div>
          </div>
        </div>
      </div>
    </motion.article>
  );
};

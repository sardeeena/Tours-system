export type EuropeanLocaleCode = 'en' | 'de' | 'it' | 'ru' | 'fr' | 'nl' | 'pl' | 'es';
export type AdditionalManagedLocaleCode = 'ar';
export type LanguageCode = EuropeanLocaleCode | AdditionalManagedLocaleCode;

export interface LanguageConfig {
  code: LanguageCode;
  name: string;
  localName: string;
  flag: string;
  direction?: 'ltr' | 'rtl';
}

export const SUPPORTED_LANGUAGES: Record<LanguageCode, LanguageConfig> = {
  en: { code: 'en', name: 'English', localName: 'English', flag: '🇬🇧' },
  de: { code: 'de', name: 'German', localName: 'Deutsch', flag: '🇩🇪' },
  fr: { code: 'fr', name: 'French', localName: 'Français', flag: '🇫🇷' },
  it: { code: 'it', name: 'Italian', localName: 'Italiano', flag: '🇮🇹' },
  ar: { code: 'ar', name: 'Arabic', localName: 'العربية', flag: '🇪🇬', direction: 'rtl' },
  ru: { code: 'ru', name: 'Russian', localName: 'Русский', flag: '🇷🇺' },
  es: { code: 'es', name: 'Spanish', localName: 'Español', flag: '🇪🇸' },
  pl: { code: 'pl', name: 'Polish', localName: 'Polski', flag: '🇵🇱' },
  nl: { code: 'nl', name: 'Dutch', localName: 'Nederlands', flag: '🇳🇱' },
};

export interface LocaleRolloutConfig {
  code: LanguageCode;
  englishName: string;
  nativeName: string;
  region: 'europe' | 'mena';
  rollout: 'active' | 'planned';
  direction: 'ltr' | 'rtl';
}

/** Active means a source dictionary exists; it never means publicly published. */
export const EUROPEAN_LOCALE_ROLLOUT: readonly LocaleRolloutConfig[] = [
  { code: 'en', englishName: 'English', nativeName: 'English', region: 'europe', rollout: 'active', direction: 'ltr' },
  { code: 'de', englishName: 'German', nativeName: 'Deutsch', region: 'europe', rollout: 'active', direction: 'ltr' },
  { code: 'fr', englishName: 'French', nativeName: 'Français', region: 'europe', rollout: 'planned', direction: 'ltr' },
  { code: 'it', englishName: 'Italian', nativeName: 'Italiano', region: 'europe', rollout: 'active', direction: 'ltr' },
  { code: 'ar', englishName: 'Arabic', nativeName: 'العربية', region: 'mena', rollout: 'planned', direction: 'rtl' },
  { code: 'ru', englishName: 'Russian', nativeName: 'Русский', region: 'europe', rollout: 'active', direction: 'ltr' },
  { code: 'es', englishName: 'Spanish', nativeName: 'Español', region: 'europe', rollout: 'planned', direction: 'ltr' },
  { code: 'pl', englishName: 'Polish', nativeName: 'Polski', region: 'europe', rollout: 'planned', direction: 'ltr' },
  { code: 'nl', englishName: 'Dutch', nativeName: 'Nederlands', region: 'europe', rollout: 'planned', direction: 'ltr' },
] as const;

export const isEuropeanLocaleCode = (value: string): value is EuropeanLocaleCode =>
  EUROPEAN_LOCALE_ROLLOUT.some((locale) => locale.code === value && locale.region === 'europe');

export const getLocaleRollout = (value: string): LocaleRolloutConfig | undefined =>
  EUROPEAN_LOCALE_ROLLOUT.find((locale) => locale.code === value);

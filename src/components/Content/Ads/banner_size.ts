/**
 * Banner images are 5:1. Mirrors src/ads/banner-size.ts in the backend, which rejects anything else.
 * Keep in sync with the other portal's copy.
 */
export const BANNER_RATIO = 5;
export const BANNER_MIN_WIDTH = 1000;
export const BANNER_MIN_HEIGHT = 200;
/** Larger crops are scaled down to this width; phones never show a banner wider. */
export const BANNER_MAX_WIDTH = 2000;
/** Use on any box that shows a banner image, so it looks the way it will in the app. */
export const BANNER_ASPECT_CLASS = "aspect-[5/1]";

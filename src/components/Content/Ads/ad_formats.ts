/**
 * Which asset types each ad type takes.
 * Mirrors src/ads/ad-formats.ts in the backend, which rejects any other combination.
 */
export type AssetType = "image" | "video";

export const AD_TYPE_OPTIONS = [
    { label: "Banner", value: "banner" },
    // { label: "Interstitial", value: "interstitial" },
    { label: "Reward Video", value: "reward_video" },
    // { label: "Native", value: "native" },
    { label: "Pop Ups", value: "pop_ups" },
] as const;

export const adTypeLabel = (type: string) => AD_TYPE_OPTIONS.find((o) => o.value === type)?.label ?? type;

export const AD_TYPE_ASSETS: Record<string, readonly AssetType[]> = {
    banner: ["image"],
    // interstitial: ["image", "video"],
    reward_video: ["video"],
    // native: ["image", "video"],
    pop_ups: ["image"],
};

export const ASSET_TYPE_LABELS: Record<AssetType, string> = {
    image: "Image",
    video: "Video",
};

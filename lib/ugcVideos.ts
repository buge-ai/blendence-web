/**
 * Short creator loops shown in the UGC band. Each entry needs `<name>.mp4` and a
 * matching `<name>.jpg` poster (first frame) under UGC_BASE.
 *
 * `line` lets other pages reuse the list per product family (e.g. only Reset
 * clips on the Reset pages).
 */

import { blob } from '@/lib/blob';

// Hosted on Vercel Blob (not in git). Browsers cache these for a year, so a re-cut clip
// must go to a new folder or file name (ugc/v2/…), never overwrite an existing one.
export const UGC_BASE = blob('ugc/v1');

export type UgcVideo = {
    name: string;
    product: 'KidGrow' | 'KidRise' | 'TeenFocus' | 'Reset Balance' | 'Reset Intense';
    line: 'stages' | 'reset';
    /** Disclosure shown on the card. */
    tag: 'collab' | 'ai';
};

export const UGC_VIDEOS: UgcVideo[] = [
    // Order: no two clips of the same product side by side (also across the loop's wrap).
    { name: 'kidgrow-meyveli-sut', product: 'KidGrow', line: 'stages', tag: 'collab' },
    { name: 'reset-balance-gunluk', product: 'Reset Balance', line: 'reset', tag: 'collab' },
    { name: 'kidrise-beslenme-cantasi', product: 'KidRise', line: 'stages', tag: 'collab' },
    { name: 'reset-intense-sabah', product: 'Reset Intense', line: 'reset', tag: 'collab' },
    { name: 'kidgrow-kendi-hazirliyor', product: 'KidGrow', line: 'stages', tag: 'collab' },
    { name: 'reset-balance-ofis', product: 'Reset Balance', line: 'reset', tag: 'collab' },
    { name: 'kidrise-kendi-hazirliyor', product: 'KidRise', line: 'stages', tag: 'collab' },
    { name: 'kidgrow-hazirlanis', product: 'KidGrow', line: 'stages', tag: 'collab' },
    { name: 'reset-intense-keskin', product: 'Reset Intense', line: 'reset', tag: 'collab' },
    { name: 'teenfocus-ders-masasi', product: 'TeenFocus', line: 'stages', tag: 'collab' },
    { name: 'kidgrow-oyun', product: 'KidGrow', line: 'stages', tag: 'collab' },
    { name: 'reset-balance-hazirlanis', product: 'Reset Balance', line: 'reset', tag: 'collab' },
    { name: 'kidrise-okula-gidiyor-2', product: 'KidRise', line: 'stages', tag: 'collab' },
];

/** Card caption, always "<range> | <product>": "Stages | KidGrow", "Reset | Balance". */
export const ugcCaption = (v: UgcVideo) => ({
    line: v.line === 'stages' ? 'Stages' : 'Reset',
    name: v.product.replace(/^Reset /, ''),
});

/* ---- Product pages: "how is it prepared?" ------------------------------------------------ */

export type HowToProduct = 'kidgrow' | 'kidrise' | 'teenfocus' | 'reset-balance' | 'reset-intense';

/** Key of each product in the `howTo.products` translations (name + usage note).
 *  A product without a note shows none — TeenFocus must NOT suggest milk, kefir etc. */
export const HOW_TO_COPY_KEY = {
    kidgrow: 'kidgrow',
    kidrise: 'kidrise',
    teenfocus: 'teenfocus',
    'reset-balance': 'resetBalance',
    'reset-intense': 'resetIntense',
} as const;

// Same Blob folder as the band (names are distinct). Never overwrite a file: browsers cache them for a year.
export const HOW_TO_BASE = UGC_BASE;

/**
 * Clip "sets" per product (max 3). Set '' is the first video, then b, c, d… (KidGrow's b was replaced by d).
 * Every step plays its own list set after set, then starts over; a product with a single set simply loops.
 */
export const HOW_TO_SETS: Record<HowToProduct, string[]> = {
    kidgrow: ['', 'c', 'd'],
    kidrise: ['', 'b', 'c'],
    teenfocus: [''],
    'reset-balance': ['', 'b', 'c'],
    'reset-intense': ['', 'b'],
};

/** For step 1, 2, 3: the clip names to play in order. */
export const howToSteps = (product: HowToProduct): string[][] =>
    [1, 2, 3].map((step) => HOW_TO_SETS[product].map((set) => `adim-${product}${set ? `-${set}` : ''}-${step}`));

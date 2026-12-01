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
    { name: 'kidgrow-hazirlanis', product: 'KidGrow', line: 'stages', tag: 'collab' },
    { name: 'reset-balance-gunluk', product: 'Reset Balance', line: 'reset', tag: 'collab' },
    { name: 'kidrise-beslenme-cantasi', product: 'KidRise', line: 'stages', tag: 'collab' },
    { name: 'reset-balance-hazirlanis', product: 'Reset Balance', line: 'reset', tag: 'collab' },
    { name: 'kidgrow-oyun', product: 'KidGrow', line: 'stages', tag: 'collab' },
];

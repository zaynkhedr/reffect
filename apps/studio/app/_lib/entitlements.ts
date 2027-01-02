import { getSession } from './session';

/** What the current visitor gets from an export. */
export interface Entitlements {
  /** A small Diamotion mark in a corner of every exported frame. */
  watermark: boolean;
  /** The export card may show an ad while it works (see ads.ts). */
  ads: boolean;
}

/**
 * Everyone is on the free plan until there are accounts and plans to tell otherwise: the signed-in session will carry
 * the plan, and a paid one gets neither. `NEXT_PUBLIC_EXPORT_WATERMARK=off` and `NEXT_PUBLIC_EXPORT_ADS=off` switch
 * them off, for development and for a deployment that is not free-tier.
 */
export function getEntitlements(): Entitlements {
  const free = getSession() === null; // later: the plan of the session
  return {
    watermark: free && process.env.NEXT_PUBLIC_EXPORT_WATERMARK !== 'off',
    ads: free && process.env.NEXT_PUBLIC_EXPORT_ADS !== 'off',
  };
}

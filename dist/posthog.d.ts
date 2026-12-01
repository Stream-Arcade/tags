import type { PresetOptions, Tag } from './core.js';
export interface PostHogOptions extends PresetOptions {
    /** Where the SDK sends to and loads from: PostHog's ingestion host or a proxy like `'/ingest'`. */
    apiHost: string;
    /** The PostHog app, e.g. `'https://eu.posthog.com'`. Needed when `apiHost` is a proxy. */
    uiHost?: string;
}
/** The `<html>` attribute naming the app; sent with every event as the `app` property. */
export declare const APP_ATTRIBUTE = "data-app";
/**
 * PostHog, e.g. `posthog('phc_…', { apiHost: 'https://eu.i.posthog.com' })`. Loads once the
 * visitor allows analytics. Withdrawing the consent opts the SDK out for the rest of the page
 * (and, through PostHog's own storage, until the visitor allows it again); allowing it again
 * on the same page opts it back in.
 */
export declare function posthog(token: string, options: PostHogOptions): Tag[];
/**
 * Sends an event, e.g. `track('hint_used', { stage: 2 })`. Does nothing without analytics
 * consent or on the server. Never put personal data in `properties`. For the events all games
 * share, use the helpers in events.ts (`gameStarted` …) instead.
 *
 * `instant` sends it right away by beacon, for an event while the page goes away.
 */
export declare function track(event: string, properties?: Record<string, unknown>, { instant }?: {
    instant?: boolean;
}): void;
/**
 * Ties the visitor's events to a signed-in account, by its stable id from the auth service
 * (never an email address). Call after sign-in and on every page load while signed in.
 */
export declare function identify(userId: string, properties?: Record<string, unknown>): void;
/** Forgets the signed-in account. Call on sign-out, not on an anonymous page load. */
export declare function resetIdentity(): void;

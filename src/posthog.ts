import type { PresetOptions, Tag } from './core.js';

export interface PostHogOptions extends PresetOptions {
  /** Where the SDK sends to and loads from: PostHog's ingestion host or a proxy like `'/ingest'`. */
  apiHost: string;
  /** The PostHog app, e.g. `'https://eu.posthog.com'`. Needed when `apiHost` is a proxy. */
  uiHost?: string;
}

/** The `<html>` attribute naming the app; sent with every event as the `app` property. */
export const APP_ATTRIBUTE = 'data-app';

// PostHog's loader snippet, verbatim (https://posthog.com/docs/libraries/js).
const LOADER =
  '!function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],Object.defineProperty(u,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e}}),Object.defineProperty(u.people,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(){return u.toString(1)+".people (stub)"}}),o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagResult isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);';

/**
 * PostHog, e.g. `posthog('phc_…', { apiHost: 'https://eu.i.posthog.com' })`. Loads once the
 * visitor allows analytics. Withdrawing the consent opts the SDK out for the rest of the page
 * (and, through PostHog's own storage, until the visitor allows it again); allowing it again
 * on the same page opts it back in.
 */
export function posthog(token: string, options: PostHogOptions): Tag[] {
  const config =
    `{api_host:${JSON.stringify(options.apiHost)},` +
    (options.uiHost ? `ui_host:${JSON.stringify(options.uiHost)},` : '') +
    "defaults:'2026-08-30'," +
    // Every event says which app it came from. Read when sending, so it is never a stale
    // value that PostHog kept from another app on the origin.
    `before_send:function(e){var a=document.documentElement.getAttribute(${JSON.stringify(APP_ATTRIBUTE)});` +
    'if(e&&a)e.properties.app=a;return e},' +
    // An opt-out from a withdrawn consent outlives the page; this load means consent again.
    'loaded:function(p){if(p.has_opted_out_capturing())p.opt_in_capturing()}}';
  return [
    {
      id: 'posthog',
      element: 'script',
      category: options.category ?? 'analytics',
      // Inserted again after a withdrawal on the same page: the SDK is there already.
      content:
        'if(window.__saPosthog){window.posthog.opt_in_capturing()}else{window.__saPosthog=1;' +
        `${LOADER}posthog.init(${JSON.stringify(token)},${config})}`,
      revoke: 'window.posthog&&window.posthog.opt_out_capturing()',
    },
  ];
}

interface PostHogGlobal {
  capture(
    event: string,
    properties?: Record<string, unknown>,
    options?: { send_instantly?: boolean; transport?: 'sendBeacon' },
  ): void;
  identify(distinctId: string, properties?: Record<string, unknown>): void;
  reset(): void;
}

function sdk(): PostHogGlobal | undefined {
  return typeof window === 'undefined'
    ? undefined
    : (window as unknown as { posthog?: PostHogGlobal }).posthog;
}

/**
 * Sends an event, e.g. `track('hint_used', { stage: 2 })`. Does nothing without analytics
 * consent or on the server. Never put personal data in `properties`. For the events all games
 * share, use the helpers in events.ts (`gameStarted` …) instead.
 *
 * `instant` sends it right away by beacon, for an event while the page goes away.
 */
export function track(
  event: string,
  properties?: Record<string, unknown>,
  { instant = false }: { instant?: boolean } = {},
): void {
  sdk()?.capture(
    event,
    properties,
    instant ? { send_instantly: true, transport: 'sendBeacon' } : undefined,
  );
}

/**
 * Ties the visitor's events to a signed-in account, by its stable id from the auth service
 * (never an email address). Call after sign-in and on every page load while signed in.
 */
export function identify(userId: string, properties?: Record<string, unknown>): void {
  sdk()?.identify(userId, properties);
}

/** Forgets the signed-in account. Call on sign-out, not on an anonymous page load. */
export function resetIdentity(): void {
  sdk()?.reset();
}

// src/posthog.ts
/** The `<html>` attribute naming the app; sent with every event as the `app` property. */
var APP_ATTRIBUTE = "data-app";
var LOADER = "!function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(\".\");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement(\"script\")).type=\"text/javascript\",p.crossOrigin=\"anonymous\",p.async=!0,p.src=s.api_host.replace(\".i.posthog.com\",\"-assets.i.posthog.com\")+\"/static/array.js\",(r=t.getElementsByTagName(\"script\")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a=\"posthog\",u.people=u.people||[],Object.defineProperty(u,\"toString\",{configurable:!0,enumerable:!0,writable:!0,value:function(t){var e=\"posthog\";return\"posthog\"!==a&&(e+=\".\"+a),t||(e+=\" (stub)\"),e}}),Object.defineProperty(u.people,\"toString\",{configurable:!0,enumerable:!0,writable:!0,value:function(){return u.toString(1)+\".people (stub)\"}}),o=\"init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagResult isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug\".split(\" \"),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);";
/**
* PostHog, e.g. `posthog('phc_…', { apiHost: 'https://eu.i.posthog.com' })`. Loads once the
* visitor allows analytics. Withdrawing the consent opts the SDK out for the rest of the page
* (and, through PostHog's own storage, until the visitor allows it again); allowing it again
* on the same page opts it back in.
*/
function posthog(token, options) {
	const config = `{api_host:${JSON.stringify(options.apiHost)},` + (options.uiHost ? `ui_host:${JSON.stringify(options.uiHost)},` : "") + `defaults:'2026-08-30',before_send:function(e){var a=document.documentElement.getAttribute(${JSON.stringify(APP_ATTRIBUTE)});if(e&&a)e.properties.app=a;return e},loaded:function(p){if(p.has_opted_out_capturing())p.opt_in_capturing()}}`;
	return [{
		id: "posthog",
		element: "script",
		category: options.category ?? "analytics",
		content: `if(window.__saPosthog){window.posthog.opt_in_capturing()}else{window.__saPosthog=1;${LOADER}posthog.init(${JSON.stringify(token)},${config})}`,
		revoke: "window.posthog&&window.posthog.opt_out_capturing()"
	}];
}
function sdk() {
	return typeof window === "undefined" ? void 0 : window.posthog;
}
/**
* Sends an event, e.g. `track('hint_used', { stage: 2 })`. Does nothing without analytics
* consent or on the server. Never put personal data in `properties`. For the events all games
* share, use the helpers in events.ts (`gameStarted` …) instead.
*
* `instant` sends it right away by beacon, for an event while the page goes away.
*/
function track(event, properties, { instant = false } = {}) {
	sdk()?.capture(event, properties, instant ? {
		send_instantly: true,
		transport: "sendBeacon"
	} : void 0);
}
/**
* Ties the visitor's events to a signed-in account, by its stable id from the auth service
* (never an email address). Call after sign-in and on every page load while signed in.
*/
function identify(userId, properties) {
	sdk()?.identify(userId, properties);
}
/** Forgets the signed-in account. Call on sign-out, not on an anonymous page load. */
function resetIdentity() {
	sdk()?.reset();
}
export { APP_ATTRIBUTE, identify, posthog, resetIdentity, track };

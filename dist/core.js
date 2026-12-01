import { posthog } from "./posthog.js";
// src/core.ts
/** Marks the elements this package put into the `<head>`. */
var TAG_ID_ATTRIBUTE = "data-sat-id";
/** `name` of the `<meta>` that says which version of this package is on the page. */
var VERSION_META_NAME = "app-tag";
/** This package's version as its release tag, e.g. `v1.1.2` (from package.json at build). */
var TAGS_VERSION = `v1.1.3`;
/** Google Tag Manager, e.g. `googleTagManager('GTM-XXXXXXX')`. */
function googleTagManager(containerId, options = {}) {
	const category = options.category ?? "analytics";
	return [{
		id: "gtm-init",
		element: "script",
		category,
		content: "window.dataLayer=window.dataLayer||[];window.dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});"
	}, {
		id: "gtm",
		element: "script",
		category,
		attrs: {
			async: true,
			src: `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(containerId)}`
		}
	}];
}
/** Google Analytics 4, e.g. `googleAnalytics('G-XXXXXXXXXX')`. */
function googleAnalytics(measurementId, options = {}) {
	const category = options.category ?? "analytics";
	return [{
		id: "ga4",
		element: "script",
		category,
		attrs: {
			async: true,
			src: `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`
		}
	}, {
		id: "ga4-init",
		element: "script",
		category,
		content: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(measurementId)});`
	}];
}
/** Plausible, e.g. `plausible('streamarcade.example')`. */
function plausible(domain, options = {}) {
	return [{
		id: "plausible",
		element: "script",
		category: options.category ?? "analytics",
		attrs: {
			defer: true,
			"data-domain": domain,
			src: options.src ?? "https://plausible.io/js/script.js"
		}
	}];
}
/**
* The tags every StreamArcade app loads. This list is the one place to add a
* platform-wide tag; apps pick it up with the next release.
*/
var defaultTags = [...posthog("phc_qwAHHtbmUiJaQBgaVcXKNainq7utfEqeiTn8LuMFMmMC", {
	apiHost: "/ingest",
	uiHost: "https://eu.posthog.com"
})];
/** The tags whose category is covered by `consent`. */
function selectTags(tags, consent) {
	return tags.filter((tag) => {
		const category = tag.category ?? "necessary";
		if (category === "necessary" || consent === true) return true;
		return typeof consent === "object" && consent[category] === true;
	});
}
/**
* The `<meta name="app-tag">` in the `<head>`, added if missing. The tags are inserted
* right after it.
*/
function versionMeta() {
	const found = document.head.querySelector(`meta[name="${VERSION_META_NAME}"]`);
	if (found) return found;
	const meta = document.createElement("meta");
	meta.name = VERSION_META_NAME;
	meta.content = TAGS_VERSION;
	document.head.appendChild(meta);
	return meta;
}
/** The last tag after the version meta, so new ones keep the order of the list. */
function insertionPoint() {
	let last = versionMeta();
	while (last.nextElementSibling?.hasAttribute(TAG_ID_ATTRIBUTE)) last = last.nextElementSibling;
	return last;
}
function runInline(code) {
	const script = document.createElement("script");
	script.textContent = code;
	document.head.appendChild(script);
	script.remove();
}
/**
* Inserts one tag into the `<head>`, after the version meta and the tags before it. Returns `null` if a tag with
* its id is already in the document (e.g. rendered by the server).
*/
function insertTag(tag) {
	if (document.head.querySelector(`[data-sat-id="${CSS.escape(tag.id)}"]`)) return null;
	const el = document.createElement(tag.element);
	el.setAttribute(TAG_ID_ATTRIBUTE, tag.id);
	for (const [name, value] of Object.entries(tag.attrs ?? {})) if (value !== false) el.setAttribute(name, value === true ? "" : value);
	if (el instanceof HTMLScriptElement && el.src && tag.attrs?.async !== true) el.async = false;
	if (tag.content != null) el.textContent = tag.content;
	insertionPoint().after(el);
	return el;
}
/** Takes an inserted tag out again; with `revoke`, its `revoke` code runs too. */
function removeTag(el, tag, { revoke = false } = {}) {
	el.remove();
	if (revoke && tag.revoke) runInline(tag.revoke);
}
/**
* Inserts the allowed tags into the `<head>` and returns a function that removes them
* again. A tag whose id is already in the document (e.g. rendered by the server) is skipped.
*/
function applyTags(tags, consent) {
	const added = [];
	for (const tag of selectTags(tags, consent)) {
		const el = insertTag(tag);
		if (el) added.push([el, tag]);
	}
	return () => added.forEach(([el, tag]) => removeTag(el, tag));
}
function escapeAttribute(value) {
	return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}
/**
* The version meta and the allowed tags as HTML, for a server that fills the `<head>` of
* `index.html` itself.
*/
function tagsToHtml(tags, consent) {
	const meta = `<meta name="${VERSION_META_NAME}" content="${TAGS_VERSION}" />`;
	const html = selectTags(tags, consent).map((tag) => {
		const all = {
			[TAG_ID_ATTRIBUTE]: tag.id,
			...tag.attrs
		};
		const attrs = Object.entries(all).filter(([, value]) => value !== false).map(([name, value]) => value === true ? name : `${name}="${escapeAttribute(String(value))}"`).join(" ");
		if (tag.element !== "script") return `<${tag.element} ${attrs} />`;
		return `<script ${attrs}>${(tag.content ?? "").replace(/<\/(script)/gi, "<\\/$1")}<\/script>`;
	}).join("\n");
	return html ? `${meta}\n${html}` : meta;
}
export { TAGS_VERSION, TAG_ID_ATTRIBUTE, VERSION_META_NAME, applyTags, defaultTags, googleAnalytics, googleTagManager, insertTag, plausible, removeTag, selectTags, tagsToHtml, versionMeta };

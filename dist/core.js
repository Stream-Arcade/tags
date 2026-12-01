import { posthog } from "./posthog.js";
// src/core.ts
/** Marks the elements this package put into the `<head>`. */
var TAG_ID_ATTRIBUTE = "data-sat-id";
/** Text of the HTML comments that enclose the tags in the `<head>`. */
var TAG_MARKERS = {
	start: " @stream-arcade/tags ",
	end: " /@stream-arcade/tags "
};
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
function findMarker(text) {
	for (const node of document.head.childNodes) if (node.nodeType === Node.COMMENT_NODE && node.data === text) return node;
}
/** The comment that closes the tags in the `<head>`; both comments are added if missing. */
function endMarker() {
	const found = findMarker(TAG_MARKERS.end);
	if (found) return found;
	const start = findMarker(TAG_MARKERS.start);
	const end = document.createComment(TAG_MARKERS.end);
	if (start) start.after(end);
	else document.head.append(document.createComment(TAG_MARKERS.start), end);
	return end;
}
/** Drops the comments once no tag is left in the `<head>`. */
function removeEmptyMarkers() {
	if (document.head.querySelector(`[data-sat-id]`)) return;
	findMarker(TAG_MARKERS.start)?.remove();
	findMarker(TAG_MARKERS.end)?.remove();
}
function runInline(code) {
	const script = document.createElement("script");
	script.textContent = code;
	document.head.appendChild(script);
	script.remove();
}
/**
* Inserts one tag between the marker comments in the `<head>`. Returns `null` if a tag with
* its id is already in the document (e.g. rendered by the server).
*/
function insertTag(tag) {
	if (document.head.querySelector(`[data-sat-id="${CSS.escape(tag.id)}"]`)) return null;
	const el = document.createElement(tag.element);
	el.setAttribute(TAG_ID_ATTRIBUTE, tag.id);
	for (const [name, value] of Object.entries(tag.attrs ?? {})) if (value !== false) el.setAttribute(name, value === true ? "" : value);
	if (el instanceof HTMLScriptElement && el.src && tag.attrs?.async !== true) el.async = false;
	if (tag.content != null) el.textContent = tag.content;
	endMarker().before(el);
	return el;
}
/** Takes an inserted tag out again; with `revoke`, its `revoke` code runs too. */
function removeTag(el, tag, { revoke = false } = {}) {
	el.remove();
	if (revoke && tag.revoke) runInline(tag.revoke);
	removeEmptyMarkers();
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
/** The allowed tags as HTML, for a server that fills the `<head>` of `index.html` itself. */
function tagsToHtml(tags, consent) {
	const selected = selectTags(tags, consent);
	if (selected.length === 0) return "";
	const html = selected.map((tag) => {
		const all = {
			[TAG_ID_ATTRIBUTE]: tag.id,
			...tag.attrs
		};
		const attrs = Object.entries(all).filter(([, value]) => value !== false).map(([name, value]) => value === true ? name : `${name}="${escapeAttribute(String(value))}"`).join(" ");
		if (tag.element !== "script") return `<${tag.element} ${attrs} />`;
		return `<script ${attrs}>${(tag.content ?? "").replace(/<\/(script)/gi, "<\\/$1")}<\/script>`;
	}).join("\n");
	return `<!--${TAG_MARKERS.start}-->\n${html}\n<!--${TAG_MARKERS.end}-->`;
}
export { TAG_ID_ATTRIBUTE, TAG_MARKERS, applyTags, defaultTags, googleAnalytics, googleTagManager, insertTag, plausible, removeTag, selectTags, tagsToHtml };

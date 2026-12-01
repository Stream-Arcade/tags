import { useEffect, useRef } from "react";
import { defaultTags, insertTag, removeTag, selectTags, versionMeta } from "./core.js";
import { APP_ATTRIBUTE } from "./posthog.js";
// src/Tags.tsx
/** Renders nothing; keeps the `<head>` in sync with the tag list and the consent. */
function Tags({ tags = defaultTags, extra, consent, disabled = false, app }) {
	const active = disabled ? [] : selectTags(extra ? [...tags, ...extra] : tags, consent);
	const key = JSON.stringify(active);
	const inserted = useRef(/* @__PURE__ */ new Map());
	useEffect(() => {
		versionMeta();
	}, []);
	useEffect(() => {
		if (app) document.documentElement.setAttribute(APP_ATTRIBUTE, app);
	}, [app]);
	useEffect(() => {
		const next = JSON.parse(key);
		const ids = new Set(next.map((tag) => tag.id));
		for (const [id, [el, tag]] of inserted.current) {
			if (ids.has(id)) continue;
			removeTag(el, tag, { revoke: true });
			inserted.current.delete(id);
		}
		for (const tag of next) {
			if (inserted.current.has(tag.id)) continue;
			const el = insertTag(tag);
			if (el) inserted.current.set(tag.id, [el, tag]);
		}
	}, [key]);
	useEffect(() => {
		const current = inserted.current;
		return () => {
			for (const [el, tag] of current.values()) removeTag(el, tag);
			current.clear();
		};
	}, []);
	return null;
}
export { Tags };

import { useEffect, useRef } from 'react';
import {
  defaultTags,
  insertTag,
  removeTag,
  selectTags,
  versionMeta,
  type Tag,
  type TagConsent,
} from './core.js';
import { APP_ATTRIBUTE } from './posthog.js';

export interface TagsProps {
  /** Replaces the default tag list. */
  tags?: Tag[];
  /** Tags loaded in addition to the list, e.g. one that only this app needs. */
  extra?: Tag[];
  /** Which categories the visitor allowed. Without it only `'necessary'` tags load. */
  consent?: TagConsent;
  /** Loads nothing, e.g. `disabled={import.meta.env.DEV}`. */
  disabled?: boolean;
  /** The app's id, e.g. the game id `'geogrid'`. Analytics sends it with every event as `app`. */
  app?: string;
}

/** Renders nothing; keeps the `<head>` in sync with the tag list and the consent. */
export function Tags({ tags = defaultTags, extra, consent, disabled = false, app }: TagsProps) {
  const active = disabled ? [] : selectTags(extra ? [...tags, ...extra] : tags, consent);
  // Lists are usually built inline, so compare by content instead of identity.
  const key = JSON.stringify(active);
  // What this component put into the <head>, by tag id.
  const inserted = useRef(new Map<string, [Element, Tag]>());

  // Says which version of the tags is on the page, with or without consent.
  useEffect(() => {
    versionMeta();
  }, []);

  useEffect(() => {
    if (app) document.documentElement.setAttribute(APP_ATTRIBUTE, app);
  }, [app]);

  // Only the difference is applied, so a script that stays allowed doesn't run again.
  useEffect(() => {
    const next = JSON.parse(key) as Tag[];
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

  // Leaving the page is no withdrawal: the tags go, their scripts aren't revoked.
  useEffect(() => {
    const current = inserted.current;
    return () => {
      for (const [el, tag] of current.values()) removeTag(el, tag);
      current.clear();
    };
  }, []);

  return null;
}

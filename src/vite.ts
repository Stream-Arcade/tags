import { TAGS_VERSION, VERSION_META_NAME } from './core.js';

/**
 * Vite plugin that writes `<meta name="app-tag" content="vX.Y.Z">` into index.html, so the
 * page source says which version of the tags the app was built with. `<Tags />` finds it
 * and inserts the tags right after it; without the plugin it adds the meta itself.
 *
 * ```ts
 * import { tagsVersionMeta } from '@stream-arcade/tags/vite';
 * export default defineConfig({ plugins: [tagsVersionMeta()] });
 * ```
 */
export function tagsVersionMeta() {
  return {
    name: 'stream-arcade-tags-version',
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: { name: VERSION_META_NAME, content: TAGS_VERSION },
        injectTo: 'head' as const,
      },
    ],
  };
}

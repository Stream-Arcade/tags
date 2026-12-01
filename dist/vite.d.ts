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
export declare function tagsVersionMeta(): {
    name: string;
    transformIndexHtml: () => {
        tag: string;
        attrs: {
            name: string;
            content: string;
        };
        injectTo: "head";
    }[];
};

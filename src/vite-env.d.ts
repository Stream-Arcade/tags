// Replaced with the values from .env when the package is built (vite.config.ts).
interface ImportMetaEnv {
  readonly VITE_POSTHOG_KEY?: string;
  readonly VITE_POSTHOG_HOST?: string;
  readonly VITE_POSTHOG_UI_HOST?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/** package.json's version, replaced at build (vite.config.ts). */
declare const __TAGS_VERSION__: string;

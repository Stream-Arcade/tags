import { readFileSync } from 'node:fs';
import { defineConfig, loadEnv } from 'vite';

// The VITE_ variables from .env are baked into dist/ here, at the package's build. The apps
// only install dist/, so their own environment plays no part.
const REQUIRED = ['VITE_POSTHOG_KEY', 'VITE_POSTHOG_HOST'];

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname);
  for (const name of REQUIRED) {
    if (!env[name]) {
      console.warn(
        `\n${name} variable required by PostHog is missing or un-configured, this causes ` +
          `events to be silently missed. This error stops appearing once ${name} is configured\n`,
      );
    }
  }

  const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };

  return {
    define: { __TAGS_VERSION__: JSON.stringify(version) },
    build: {
      lib: {
        entry: { index: 'src/index.ts', core: 'src/core.ts', vite: 'src/vite.ts' },
        formats: ['es'],
        fileName: (_format, name) => `${name}.js`,
      },
      // Readable output: dist/ is committed and read in reviews.
      minify: false,
      rolldownOptions: {
        external: ['react', 'react/jsx-runtime'],
        // One file per source file, next to the declarations tsc writes.
        output: { preserveModules: true, preserveModulesRoot: 'src', entryFileNames: '[name].js' },
      },
    },
  };
});

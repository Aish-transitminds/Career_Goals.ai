import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

/** VITE_* values are compiled into public JavaScript, so provider secrets must never use that prefix. */
const FORBIDDEN_PUBLIC_SECRETS = ['VITE_GROQ_API_KEY', 'VITE_GEMINI_API_KEY'];

const isRealValue = (value: string | undefined): value is string =>
  Boolean(value?.trim()) && !value!.trim().startsWith('your-');

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  const leaked = FORBIDDEN_PUBLIC_SECRETS.filter((name) => isRealValue(env[name]));
  if (leaked.length > 0) {
    throw new Error(
      `${leaked.join(', ')} would be exposed to every visitor in the browser bundle. ` +
      'Remove it from your environment. For local Groq use, set GROQ_API_KEY (no VITE_ prefix).'
    );
  }

  // Dev only: the Vite server attaches the key, so the browser never receives it.
  const groqKey = env.GROQ_API_KEY;
  const groqProxyEnabled = command === 'serve' && isRealValue(groqKey);

  return {
    plugins: [react()],
    define: {
      __GROQ_PROXY_ENABLED__: JSON.stringify(groqProxyEnabled),
    },
    server: {
      port: 3000,
      // Localhost only while the proxy holds a key, so other devices on the network can't spend it.
      host: !groqProxyEnabled,
      proxy: groqProxyEnabled
        ? {
            '/api/groq': {
              target: 'https://api.groq.com',
              changeOrigin: true,
              rewrite: () => '/openai/v1/chat/completions',
              headers: { Authorization: `Bearer ${groqKey.trim()}` },
            },
          }
        : undefined,
    },
    preview: {
      port: 3000,
      host: true,
    },
    build: {
      target: 'es2022',
      outDir: 'dist',
      sourcemap: true,
      chunkSizeWarningLimit: 650,
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (id.includes('node_modules')) {
              if (id.includes('firebase')) {
                return 'vendor-firebase';
              }
              if (id.includes('lucide-react')) {
                return 'vendor-icons';
              }
              if (id.includes('react')) {
                return 'vendor-react';
              }
              return 'vendor-libs';
            }
          },
        },
      },
    },
  };
});

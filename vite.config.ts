import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relativ base gör att appen fungerar både på GitHub Pages (/codequest-cpp-academy/)
// och lokalt. Routing sker med hash (#/...), så ingen serverkonfiguration behövs.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { target: 'es2020', chunkSizeWarningLimit: 900 },
  test: { testTimeout: 60000 },
});

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/Nationalwide-Restaurant-Atlas/',
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
  },
});

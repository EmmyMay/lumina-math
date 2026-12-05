import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { tutorDevBridgePlugin } from './vite-tutor-plugin';

export default defineConfig({
  plugins: [react(), tutorDevBridgePlugin()],
  build: {
    target: 'esnext',
  },
});

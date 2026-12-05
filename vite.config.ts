import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { tutorDevBridgePlugin } from './vite-tutor-plugin';
import { surfaceTexture } from './surface-texture.postcss';

export default defineConfig({
  plugins: [react(), tutorDevBridgePlugin()],
  css: {
    postcss: {
      plugins: [surfaceTexture()],
    },
  },
  build: {
    target: 'esnext',
  },
});

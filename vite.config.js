import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/three/')) return 'three-vendor';
          if (id.includes('/node_modules/gsap/')) return 'animation-vendor';
          if (id.includes('/node_modules/lenis/')) return 'scroll-vendor';
        },
      },
    },
  },
});

import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

const ofbizProxyTarget = process.env.VITE_OFBIZ_PROXY_TARGET ?? 'https://localhost:8443';

export default defineConfig({
  plugins: [vue()],
  server: {
    proxy: {
      '/rest': {
        target: ofbizProxyTarget,
        changeOrigin: true,
        secure: false,
      },
    },
  },
});


import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins:[react()],
  publicDir:false,
  server:{port:5173,fs:{allow:['..']}},
  build:{rollupOptions:{output:{manualChunks(id){
    if (/\/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react';
    if (/\/node_modules\/three\//.test(id)) return 'three';
    if (/\/catalog\/parts\//.test(id)) return 'catalog';
  }}}}
});

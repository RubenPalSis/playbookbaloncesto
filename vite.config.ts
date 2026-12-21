import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({base:'/playbookbaloncesto/',plugins:[react()],
 build:{rollupOptions:{output:{manualChunks(id){
  if(id.includes('/src/content/'))return 'catalogo';
  if(/node_modules\/(react|react-dom|scheduler)\//.test(id))return 'react';
  if(id.includes('/node_modules/zod/'))return 'validacion';
 }}}}});

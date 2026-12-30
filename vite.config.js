import {defineConfig} from 'vite'
const SITE=process.env.SITE||'/'
export default defineConfig({base:'./',build:{outDir:'docs',emptyOutDir:false,chunkSizeWarningLimit:900,target:'es2022',rollupOptions:{input:['index.html','make.html']}},plugins:[{name:'abs',transformIndexHtml:h=>h.replaceAll('%BASE%',SITE)}]})

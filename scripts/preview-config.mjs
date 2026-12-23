// Exercise the exact GitHub Pages deployment path as well as the default root build.
export const previewOptions=port=>({
  ...(process.env.DURY_PAGES==='1'?{base:'/Dury/',build:{outDir:'dist-pages'}}:{}),
  preview:{host:'127.0.0.1',port,strictPort:true}
})

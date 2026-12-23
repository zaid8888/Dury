import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  build: {
    cssTarget: 'chrome87',
    rolldownOptions: {output: {codeSplitting: {groups: [
      {name:'supabase',test:/node_modules[\\/]@supabase/},
      {name:'react',test:/node_modules[\\/](react|react-dom|scheduler)[\\/]/}
    ]}}}
  },
  plugins: [react()],
})

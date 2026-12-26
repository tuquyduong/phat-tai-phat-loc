// Bài thử tự động. `npm run build` luôn chạy bài thử trước (prebuild): bài nào hỏng thì KHÔNG dựng được bản mới,
// Render giữ nguyên bản đang chạy. Bài thử dùng Supabase giả, không bao giờ chạm dữ liệu thật.
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    include: ['bai_thu/**/*.test.{js,jsx}'],
    environment: 'jsdom',
    setupFiles: ['bai_thu/chuan_bi.js'],
    testTimeout: 20000,
    css: false,
    env: { TZ: 'Asia/Ho_Chi_Minh', VITE_SUPABASE_URL: 'https://gia.invalid', VITE_SUPABASE_ANON_KEY: 'khoa-gia' },
  },
})

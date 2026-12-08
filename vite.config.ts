import { defineConfig } from 'vite'
import angular from '@analogjs/vite-plugin-angular'

export default defineConfig({
  base: './',
  plugins: [
    angular({
      tsconfig: './tsconfig.json',
    }),
  ],
  resolve: {
    dedupe: ['@angular/core', '@angular/common', '@angular/platform-browser', 'rxjs'],
  },
  server: {
    host: true,
    port: 5174,
  },
})

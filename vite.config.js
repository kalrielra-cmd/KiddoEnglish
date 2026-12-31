import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8'));

const pad = (n) => String(n).padStart(2, '0');
const now = new Date();
const buildNumber = `${String(now.getFullYear()).slice(-2)}${pad(now.getMonth() + 1)}${pad(now.getDate())}.${pad(now.getHours())}${pad(now.getMinutes())}`;

// GitHub Pages 서브 경로(/<repo>/)와 로컬/루트 도메인(/) 모두 호환되도록 설정
const githubRepo = process.env.GITHUB_REPOSITORY ? process.env.GITHUB_REPOSITORY.split('/')[1] : '';
const base = process.env.GITHUB_ACTIONS && githubRepo ? `/${githubRepo}/` : './';

export default defineConfig({
  base,
  plugins: [react()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version || '1.0.0'),
    __BUILD_NUMBER__: JSON.stringify(buildNumber)
  },
  server: {
    host: true,
    port: 5173
  }
});

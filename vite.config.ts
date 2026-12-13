import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import mdx from '@mdx-js/rollup';
import { searchIndexPlugin } from './scripts/search-index';

export default defineConfig({
  plugins: [
    // MDX → JSX 変換は React プラグインより先に行う
    { enforce: 'pre', ...mdx({ providerImportSource: '@mdx-js/react' }) },
    react({ include: /\.(mdx|js|jsx|ts|tsx)$/ }),
    // サイト内検索の索引（virtual:search-index）
    searchIndexPlugin(),
  ],
  worker: { format: 'es' },
});

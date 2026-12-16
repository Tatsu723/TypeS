/**
 * 検索エンジン向けのファイルをビルドの最後に書き出す Vite プラグイン。
 *
 * - 章ごとの HTML（dist/learn/<編>/<章>.html）
 *   中身は index.html と同じ画面だが、<title>・説明文・canonical・OGP・パンくずの構造化データを章ごとに入れておく。
 *   JavaScript を動かす前から「何のページか」が分かるので、検索結果のタイトルと説明文が章ごとになる。
 *   Cloudflare の静的アセットは /learn/ts/ch01 へのアクセスに ch01.html を返す（末尾の / へは飛ばさない）。
 * - 利用規約・プライバシーポリシーの HTML（dist/terms.html・dist/privacy.html）
 * - dist/sitemap.xml（すべてのページの一覧。Search Console に登録する）
 *
 * 章の名前と説明は src/content/curriculum.ts の行（[番号, '章名', '説明']）から読む。
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Plugin } from 'vite';

export const SITE_URL = 'https://types-tips.app';
const SITE_NAME = 'TSugite';
const SITE_TITLE_SUFFIX = 'TSugite（つぎて）';

type Page = { path: string; title: string; description: string; crumbs?: { name: string; path: string }[] };

export function seoPlugin(): Plugin {
  let outDir = 'dist';
  return {
    name: 'seo-pages',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      const root = process.cwd();
      const indexHtml = readFileSync(join(root, outDir, 'index.html'), 'utf8');
      const pages = collectPages(readFileSync(join(root, 'src/content/curriculum.ts'), 'utf8'));
      for (const page of pages) {
        const file = join(root, outDir, `${page.path.slice(1)}.html`);
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, renderPage(indexHtml, page));
      }
      const today = new Date().toISOString().slice(0, 10);
      const urls = ['/', ...pages.map((p) => p.path)];
      const sitemap =
        '<?xml version="1.0" encoding="UTF-8"?>\n' +
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        urls.map((u) => `  <url><loc>${SITE_URL}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n') +
        '\n</urlset>\n';
      writeFileSync(join(root, outDir, 'sitemap.xml'), sitemap);
    },
  };
}

/** curriculum.ts から章の一覧を読む（編は「id: 'extra'」より前が TypeScript 編） */
export function collectPages(source: string): Page[] {
  const split = source.indexOf("id: 'extra'");
  const parts = [
    { edition: 'ts', prefix: 'ch', label: 'TypeScript編', text: source.slice(0, split) },
    { edition: 'extra', prefix: 'x', label: '周辺知識編', text: source.slice(split) },
  ];
  const pages: Page[] = [];
  for (const { edition, prefix, label, text } of parts) {
    for (const m of text.matchAll(/\[(\d+), '([^']*)', '([^']*)'(?:, '([^']*)')?\]/g)) {
      const [, num, title, goal, fixedId] = m;
      const id = fixedId ?? `${prefix}${num.padStart(2, '0')}`;
      const description =
        edition === 'ts'
          ? `${goal}TypeScript を、ブラウザだけで書きながら学べる無料の教材「TSugite」の「${title}」の章です。`
          : `${title}（${goal}）を学びます。TypeScript から始めるアプリ開発の無料教材「TSugite」の周辺知識編です。`;
      pages.push({
        path: `/learn/${edition}/${id}`,
        title: `${title}｜${label}`,
        description,
        crumbs: [
          { name: SITE_NAME, path: '/' },
          { name: label, path: `/learn/${edition}/${prefix}${edition === 'ts' ? '00' : '01'}` },
          { name: title, path: `/learn/${edition}/${id}` },
        ],
      });
    }
  }
  pages.push(
    { path: '/terms', title: '利用規約', description: 'TSugite（つぎて）の利用規約です。' },
    { path: '/privacy', title: 'プライバシーポリシー', description: 'TSugite（つぎて）で取り扱う情報と、その利用目的についての説明です。' },
  );
  return pages;
}

function escapeHtml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** index.html の title・説明文・URL を、そのページのものに差し替える */
export function renderPage(indexHtml: string, page: Page) {
  const url = `${SITE_URL}${page.path}`;
  const title = escapeHtml(`${page.title}｜${SITE_TITLE_SUFFIX}`);
  const desc = escapeHtml(page.description);
  let html = indexHtml
    .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, `$1${desc}$2`)
    .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${title}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${desc}$2`)
    .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`)
    .replace(/(<meta property="og:type" content=")[^"]*(")/, '$1article$2');
  if (page.crumbs) {
    const ld = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: page.crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: `${SITE_URL}${c.path}` })),
    };
    html = html.replace('</head>', `    <script type="application/ld+json">${JSON.stringify(ld)}</script>\n  </head>`);
  }
  return html;
}

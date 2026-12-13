import { useEffect } from 'react';

const DEFAULT_TITLE = 'TSugite（つぎて）｜TypeScriptから始めるアプリ開発のTips';

/**
 * ページの <title> と説明文を、そのページのものにする（離れたら元に戻す）。
 * ビルド時に書き出す章ごとの HTML（scripts/seo.ts）と同じ書き方にそろえる。
 */
export function usePageMeta(title: string | null, description?: string) {
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const before = { title: document.title, description: meta?.content };
    document.title = title ? `${title}｜TSugite（つぎて）` : DEFAULT_TITLE;
    if (meta && description) meta.content = description;
    return () => {
      document.title = before.title;
      if (meta && before.description !== undefined) meta.content = before.description;
    };
  }, [title, description]);
}

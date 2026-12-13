import { MDXProvider } from '@mdx-js/react';
import { Suspense, lazy, useEffect, useMemo, useRef, useState, type ComponentType, type RefObject } from "react";
import { Link, useLocation, useParams } from 'react-router';
import { ChapterContext } from '../components/ChapterContext';
import { ExerciseCard } from '../components/ExerciseCard';
import { mdxComponents } from '../components/mdx';
import { chapterPath, findChapter } from '../content/curriculum';
import type { ChapterMeta } from '../content/types';
import { progress, useProgress } from '../progress/store';
import type { SearchNavState } from './Search';
import { usePageMeta } from './usePageMeta';

export default function ChapterPage() {
  const { edition, chapterId } = useParams();
  const found = findChapter(edition, chapterId);

  useEffect(() => {
    if (found?.chapter.load) progress.visit(found.chapter.id);
    window.scrollTo(0, 0);
  }, [found?.chapter]);

  if (!found) {
    return (
      <div className="not-found">
        <h1>章が見つかりません</h1>
        <Link to="/">トップへ戻る</Link>
      </div>
    );
  }
  return <ChapterView key={found.chapter.id} {...found} />;
}

type ViewProps = { chapter: ChapterMeta; prev: ChapterMeta | null; next: ChapterMeta | null };

function ChapterView({ chapter, prev, next }: ViewProps) {
  const p = useProgress();
  const articleRef = useRef<HTMLElement>(null);
  const Body = useMemo(() => (chapter.load ? lazy(chapter.load as () => Promise<{ default: ComponentType }>) : null), [chapter]);
  const solvedCount = chapter.exercises.filter((e) => p.solved[e.id]).length;
  useScrollToSearchHeading(articleRef);
  usePageMeta(`${chapter.title}｜${chapter.edition === 'ts' ? 'TypeScript編' : '周辺知識編'}`, chapter.goal);

  return (
    <ChapterContext.Provider value={{ chapterId: chapter.id }}>
      <div className="chapter-layout">
        <article className="chapter" ref={articleRef}>
          {/* 1. 章のタイトルと、この章でできるようになること */}
          <header className="chapter-header">
            <h1>{chapter.title}</h1>
            <p className="chapter-goal">{chapter.goal}</p>
          </header>

          {Body ? (
            <>
              {/* 2〜3. 概念ごとの節、TypeScriptならではのポイント */}
              <MDXProvider components={mdxComponents}>
                <Suspense fallback={<div className="loading">読み込み中…</div>}>
                  <Body />
                </Suspense>
              </MDXProvider>

              {/* 4. 演習問題 */}
              {chapter.exercises.length > 0 ? (
                <section className="exercises">
                  <h2>演習問題</h2>
                  <p className="exercises-progress">
                    {solvedCount} / {chapter.exercises.length} 問 正解
                    {solvedCount === chapter.exercises.length && ' · この章は完了です'}
                  </p>
                  {chapter.exercises.map((ex, i) => (
                    <ExerciseCard key={ex.id} exercise={ex} index={i} />
                  ))}
                </section>
              ) : (
                <div className="read-done">
                  <button
                    className={`btn ${p.readDone[chapter.id] ? 'ghost' : 'primary'}`}
                    onClick={() => progress.markRead(chapter.id, !p.readDone[chapter.id])}
                  >
                    {p.readDone[chapter.id] ? '読み終えました（取り消す）' : 'この章を読み終えた'}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="callout note">
              <div className="callout-title">準備中</div>
              <div className="callout-body">
                <p>この章は現在執筆中です。TypeScript編を先に進めましょう。</p>
              </div>
            </div>
          )}

          {/* 5. 前後の章へのナビゲーション */}
          <nav className="chapter-nav" aria-label="前後の章">
            {prev ? (
              <Link to={chapterPath(prev)} className="prev">
                <span>前の章</span>
                {prev.title}
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link to={chapterPath(next)} className="next">
                <span>次の章</span>
                {next.title}
              </Link>
            ) : (
              <span />
            )}
          </nav>
        </article>
        <PageToc articleRef={articleRef} />
      </div>
    </ChapterContext.Provider>
  );
}

/**
 * 検索結果から来たときは、本文の読み込みを待ってから目的の見出しまでスクロールし、
 * どこに着いたかわかるよう見出しを少しの間だけ強調する
 */
function useScrollToSearchHeading(articleRef: RefObject<HTMLElement | null>) {
  const location = useLocation();
  const target = (location.state as SearchNavState | null)?.searchHeading;

  useEffect(() => {
    const el = articleRef.current;
    if (!el || target === undefined) return;
    const clean = (t: string | null) => (t ?? '').replace(/\s+/g, ' ').trim();
    const find = () =>
      target === null
        ? el.querySelector<HTMLElement>('.chapter-header')
        : [...el.querySelectorAll<HTMLElement>('h2, h3')].find((h) => clean(h.textContent) === clean(target));
    let done = false;
    const tryScroll = () => {
      const h = find();
      if (!h || done) return;
      done = true;
      mo.disconnect();
      requestAnimationFrame(() => {
        h.scrollIntoView({ block: 'start' });
        h.classList.remove('search-target');
        void h.offsetWidth;
        h.classList.add('search-target');
      });
    };
    const mo = new MutationObserver(tryScroll);
    mo.observe(el, { childList: true, subtree: true });
    tryScroll();
    const timer = setTimeout(() => mo.disconnect(), 8000);
    return () => {
      mo.disconnect();
      clearTimeout(timer);
    };
  }, [articleRef, location.key, target]);
}

type TocItem = { id: string; text: string; level: number };

/** 右側のページ内目次。本文の h2 / h3 を拾って作る */
function PageToc({ articleRef }: { articleRef: RefObject<HTMLElement | null> }) {
  const [items, setItems] = useState<TocItem[]>([]);

  useEffect(() => {
    const el = articleRef.current;
    if (!el) return;
    const collect = () => {
      const headings = [...el.querySelectorAll<HTMLHeadingElement>(':scope > h2, :scope > section > h2, :scope > h3')];
      // 本文は遅れて読み込まれるので、先に id を振った見出し（演習問題など）と重ならないようにする
      const used = new Set(headings.map((h) => h.id).filter(Boolean));
      let n = 0;
      const next = headings.map((h) => {
        if (!h.id) {
          do n++;
          while (used.has(`sec-${n}`));
          h.id = `sec-${n}`;
          used.add(h.id);
        }
        return { id: h.id, text: h.textContent ?? '', level: h.tagName === 'H2' ? 2 : 3 };
      });
      setItems((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    };
    collect();
    const mo = new MutationObserver(collect);
    mo.observe(el, { childList: true, subtree: false });
    return () => mo.disconnect();
  }, [articleRef]);

  const active = useActiveHeading(items);
  const tocRef = useRef<HTMLElement>(null);

  // 目次が長くてスクロールしているときは、今いる項目が見える位置まで動かす
  useEffect(() => {
    tocRef.current?.querySelector<HTMLElement>('li.active')?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  if (!items.length) return <aside className="page-toc" />;
  return (
    <aside className="page-toc" aria-label="ページ内の目次" ref={tocRef}>
      <div className="page-toc-title">このページの内容</div>
      <ul>
        {items.map((it) => (
          <li key={it.id} className={`level-${it.level} ${it.id === active ? 'active' : ''}`}>
            <a
              href={`#${it.id}`}
              aria-current={it.id === active ? 'location' : undefined}
              onClick={(e) => {
                e.preventDefault();
                document.getElementById(it.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            >
              {it.text}
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}

/**
 * 今読んでいる見出しの id を返す。
 * ヘッダーのすぐ下（画面の上から 120px あたり）を通り過ぎた見出しのうち、いちばん下のものを「今いる場所」とする。
 * ページの一番下までスクロールしたときは、最後の見出しにする
 */
function useActiveHeading(items: TocItem[]) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    if (!items.length) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = 120;
      let current: string | null = null;
      for (const it of items) {
        const h = document.getElementById(it.id);
        if (h && h.getBoundingClientRect().top <= line) current = it.id;
      }
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom) current = items[items.length - 1].id;
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [items]);

  return active;
}

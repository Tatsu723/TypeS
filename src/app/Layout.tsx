import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useParams } from 'react-router';
import { allChapters, chapterPath, editions } from '../content/curriculum';
import type { ChapterMeta, ChapterStatus } from '../content/types';
import { chapterStatus, progress, useProgress } from '../progress/store';
import { toggleTheme, useTheme } from '../theme/store';
import { SearchBox } from './Search';
import { AccountButton } from './Account';
import { Logo } from './Logo';
import { useAuth } from '../progress/sync';

const SIDEBAR_HIDDEN_KEY = 'ts-app-daizen:sidebar-hidden';

function loadHidden(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_HIDDEN_KEY) === '1';
  } catch {
    return false;
  }
}

/** compactFooter：LP のように画面1つに収めるページでは、フッターを1行にする（省略時はサイドバーのないページで1行） */
export function Layout({ sidebar = true, compactFooter = !sidebar }: { sidebar?: boolean; compactFooter?: boolean }) {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(loadHidden);
  const location = useLocation();
  const signedIn = useAuth().status === 'signed-in';
  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_HIDDEN_KEY, hidden ? '1' : '0');
    } catch {
      /* 保存できなくても動作には影響しない */
    }
  }, [hidden]);

  return (
    <div className="app">
      <header className="app-header">
        {sidebar && (
          <button className="menu-button" aria-label="目次を開く" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            <Icon name="menu" />
          </button>
        )}
        <Link to={signedIn ? '/dashboard' : '/'} className="brand" aria-label="TSugite（つぎて） トップへ">
          <Logo variant="header" className="brand-logo" />
        </Link>
        <EditionSwitcher className="header-nav" />
        <OverallProgress />
        <ThemeToggle />
        <AccountButton />
        <SearchBox />
      </header>
      <div className="app-body">
        {sidebar && (
          <>
            <aside className={`sidebar ${open ? 'open' : ''} ${hidden ? 'hidden' : ''}`}>
              <button className="sidebar-expand" onClick={() => setHidden(false)} aria-label="サイドバーを開く" title="サイドバーを開く">
                <Icon name="sidebar" />
              </button>
              <div className="sidebar-scroll">
                {/* 狭い画面ではヘッダーに編の切り替えを置けないので、引き出しの先頭に出す */}
                <EditionSwitcher className="sidebar-editions" />
                <Sidebar />
              </div>
              <button className="sidebar-collapse" onClick={() => setHidden(true)} aria-label="サイドバーを閉じる" title="サイドバーを閉じる">
                <Icon name="sidebar" />
              </button>
            </aside>
            {open && <div className="sidebar-backdrop" onClick={() => setOpen(false)} />}
          </>
        )}
        <main className="app-main">
          <div className="app-content">
            <Outlet />
          </div>
        </main>
      </div>
      {/* フッターは本文の列ではなく画面幅いっぱいに置き、サイドバーの下まで広げる */}
      <Footer compact={compactFooter} />
    </div>
  );
}

export function useTsProgress() {
  const p = useProgress();
  const ts = allChapters.filter((c) => c.edition === 'ts');
  const done = ts.filter((c) => chapterStatus(p, c) === 'done').length;
  return { done, total: ts.length, percent: Math.round((done / ts.length) * 100) };
}

/** HIG の Progress indicators：何の進み具合かがわかるラベルを添えた、確定的な進捗バー */
function OverallProgress() {
  const { done, total, percent } = useTsProgress();
  return (
    <div className="header-progress" title={`TypeScript編：${total}章中${done}章完了`}>
      <span className="header-progress-label">TypeScript編</span>
      <div
        className="bar"
        role="progressbar"
        aria-label="TypeScript編の進捗"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <div style={{ width: `${percent}%` }} />
      </div>
      <span className="header-progress-value">{percent}%</span>
    </div>
  );
}

function ThemeToggle() {
  const theme = useTheme();
  const label = theme === 'dark' ? 'ライトモードにする' : 'ダークモードにする';
  return (
    <button className="theme-toggle" onClick={toggleTheme} aria-label={label} title={label}>
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
    </button>
  );
}

/**
 * apple.com のフッターに倣い、グレーの背景に小さな補足・リンク・著作権表示を区切り線で分けて並べる。
 * LP（compact）は画面1つに収めるため、補足と著作権表示だけを1行で出す
 */
function Footer({ compact }: { compact: boolean }) {
  const p = useProgress();
  const auth = useAuth();
  const signedIn = auth.status === 'signed-in';
  const started = Object.keys(p.visited).length > 0 || Object.keys(p.solved).length > 0;
  const firstOf = (id: string) => allChapters.find((c) => c.edition === id && c.load);
  const reset = started && (
    <button
      type="button"
      className="footer-reset"
      onClick={() =>
        window.confirm(signedIn ? '進捗と保存したコードを、アカウントからもすべて消しますか？' : '進捗と保存したコードをすべて消しますか？') &&
        progress.reset()
      }
    >
      進捗をリセット
    </button>
  );
  if (compact) {
    const compactNote = signedIn ? '学習の進捗と書きかけのコードは、アカウントに保存されます。' : note(auth.status);
    return (
      <footer className="app-footer compact">
        <div className="footer-inner">
          {/* LP のフッターは、ログイン状態で文の長さが変わっても高さが変わらないよう 1 行に収める（入りきらない分は … で省略） */}
          <p className="footer-note">
            <span className="footer-note-text" title={compactNote}>
              {compactNote}
            </span>
            {reset}
          </p>
          <p className="footer-legal">
            <Link to="/terms">利用規約</Link>
            <Link to="/privacy">プライバシーポリシー</Link>
            <span>
              <span className="footer-copyright-word">Copyright </span>© {new Date().getFullYear()} Tatsu723
            </span>
          </p>
        </div>
      </footer>
    );
  }
  return (
    <footer className="app-footer">
      <div className="footer-inner">
        <p className="footer-note">
          {signedIn ? '学習の進捗と書きかけのコードは、Google アカウントに保存され、ほかの端末でも続きから学べます。' : note(auth.status)}
          {reset}
        </p>
        <nav className="footer-links" aria-label="フッター">
          <Link to="/">トップ</Link>
          {editions.map((ed) => {
            const first = firstOf(ed.id);
            return (
              first && (
                <Link key={ed.id} to={chapterPath(first)}>
                  {ed.title}を始める
                </Link>
              )
            );
          })}
          <Link to="/terms">利用規約</Link>
          <Link to="/privacy">プライバシーポリシー</Link>
        </nav>
        <p className="footer-legal">Copyright © {new Date().getFullYear()} Tatsu723</p>
      </div>
    </footer>
  );
}

function note(status: ReturnType<typeof useAuth>['status']) {
  return status === 'guest'
    ? '学習の進捗と書きかけのコードは、このブラウザ内に保存されます。ログインすると、ほかの端末でも続きから学べます。'
    : '学習の進捗と書きかけのコードは、このブラウザ内（localStorage）にのみ保存されます。';
}

/** 編を切り替えるタブ。開いている編を強調し、別の編へは前回の続き（なければ最初の章）へ移動する */
function EditionSwitcher({ className }: { className: string }) {
  const { edition: currentEdition } = useParams();
  const p = useProgress();
  return (
    <nav className={className} aria-label="編の切り替え">
      {editions.map((ed) => {
        const chapters = ed.parts.flatMap((part) => part.chapters);
        const target = chapters.find((c) => c.id === p.lastChapter) ?? chapters.find((c) => c.load) ?? chapters[0];
        const active = currentEdition === ed.id;
        return (
          target && (
            <Link key={ed.id} to={chapterPath(target)} className={active ? 'active' : ''} aria-current={active ? 'page' : undefined}>
              {ed.title}
            </Link>
          )
        );
      })}
    </nav>
  );
}

/** 開いている編だけの 部 → 章 の目次（編の切り替えはヘッダーで行う）。見た目は ut.code(); Learn（Docusaurus）のサイドバーに合わせる */
function Sidebar() {
  const { edition: currentEdition, chapterId } = useParams();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const toggle = (key: string, now: boolean) => setExpanded((s) => ({ ...s, [key]: !now }));
  const ed = editions.find((e) => e.id === currentEdition) ?? editions[0];

  return (
    <nav className="toc" aria-label={`${ed.title}の目次`}>
      <EditionHeading edition={ed} />
      <ul className="toc-list toc-parts">
        {ed.parts.map((part, i) => {
          const key = `${ed.id}/${part.title}`;
          const partActive = part.chapters.some((c) => c.id === chapterId);
          // 開いている章を含む部だけを最初から開く（ページがないときは最初の部）
          const partOpen = expanded[key] ?? (partActive || (!chapterId && i === 0));
          return (
            <li key={part.title}>
              <Category level="part" label={part.title} open={partOpen} active={partActive} onToggle={() => toggle(key, partOpen)} />
              {partOpen && (
                <ul className="toc-list toc-sub toc-chapters">
                  {part.chapters.map((ch) => (
                    <li key={ch.id}>
                      <ChapterLink ch={ch} />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
      {/* 目次の下に、サイトについてのページへのリンクを小さく置く */}
      <ul className="toc-list toc-about" aria-label="このサイトについて">
        <li>
          <NavLink to="/terms" className={({ isActive }) => `toc-link toc-about-link ${isActive ? 'active' : ''}`}>
            利用規約
          </NavLink>
        </li>
        <li>
          <NavLink to="/privacy" className={({ isActive }) => `toc-link toc-about-link ${isActive ? 'active' : ''}`}>
            プライバシーポリシー
          </NavLink>
        </li>
      </ul>
    </nav>
  );
}

const EDITION_ICON: Record<string, keyof typeof ICON_PATHS> = { ts: 'code', extra: 'layers' };

/** サイドバー上部の見出し：アイコンと編の名前（HIG のサイドバーのヘッダーに倣う） */
function EditionHeading({ edition: ed }: { edition: (typeof editions)[number] }) {
  return (
    <div className="toc-heading">
      <span className="toc-heading-icon" aria-hidden="true">
        <Icon name={EDITION_ICON[ed.id] ?? 'layers'} size={20} />
      </span>
      <span className="toc-heading-text">
        <span className="toc-heading-title">{ed.title}</span>
      </span>
    </div>
  );
}

function Category({
  level,
  label,
  open,
  active,
  onToggle,
}: {
  level: 'part';
  label: string;
  open: boolean;
  active: boolean;
  onToggle: () => void;
}) {
  return (
    <button className={`toc-category toc-${level} ${active ? 'active' : ''}`} aria-expanded={open} onClick={onToggle}>
      <span className="toc-category-label">{label}</span>
      <Icon name="chevron" className={`toc-caret ${open ? 'open' : ''}`} />
    </button>
  );
}

function ChapterLink({ ch }: { ch: ChapterMeta }) {
  const ready = !!ch.load;
  return (
    <NavLink to={chapterPath(ch)} className={({ isActive }) => `toc-link ${isActive ? 'active' : ''} ${ready ? '' : 'pending'}`}>
      <span className="toc-title">{ch.title}</span>
      {!ready && <span className="toc-soon">準備中</span>}
    </NavLink>
  );
}

const STATUS_TEXT: Record<ChapterStatus, string> = { todo: '未着手', learning: '学習中', done: '完了' };

/** 進捗の丸。色は CSS 変数（.status-icon.*）で決める */
export function StatusIcon({ status, size = 16 }: { status: ChapterStatus; size?: number }) {
  return (
    <svg className={`status-icon icon ${status}`} width={size} height={size} viewBox="0 0 16 16" role="img" aria-label={STATUS_TEXT[status]}>
      <title>{STATUS_TEXT[status]}</title>
      <circle cx="8" cy="8" r="6.5" fill="var(--status-fill)" stroke="var(--status-ring)" strokeWidth="1.6" />
      {status === 'done' && (
        <path d="M5 8.2l2 2 4-4.2" fill="none" stroke="var(--status-check)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}

const ICON_PATHS = {
  menu: 'M4 7h16M4 12h16M4 17h16',
  moon: 'M20 13.2A8 8 0 1 1 10.8 4a6.2 6.2 0 0 0 9.2 9.2z',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  sidebar: 'M4.5 5h15a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM9.5 5v14',
  chevron: 'M9.5 6l6 6-6 6',
  code: 'M8.5 7.5L4 12l4.5 4.5M15.5 7.5L20 12l-4.5 4.5M13.5 5.5l-3 13',
  layers: 'M12 4l8.5 4.5L12 13 3.5 8.5 12 4zM3.5 12.5L12 17l8.5-4.5M3.5 16.5L12 21l8.5-4.5',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.3 15.3L20 20',
} as const;

/** 線画のアイコン（SF Symbols 風）。色は文字色を引き継ぐ */
export function Icon({ name, size = 20, className = '' }: { name: keyof typeof ICON_PATHS; size?: number; className?: string }) {
  return (
    <svg className={`icon ${className}`} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICON_PATHS[name]} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export { STATUS_TEXT };

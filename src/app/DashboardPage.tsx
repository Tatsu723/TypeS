import { Navigate, Link } from 'react-router';
import { allChapters, chapterPath, editions } from '../content/curriculum';
import type { ChapterMeta, ChapterStatus, EditionId } from '../content/types';
import { chapterStatus, useProgress, type ProgressState } from '../progress/store';
import { useAuth, type SyncStatus } from '../progress/sync';
import { FieldIllustration } from './FieldIllustration';
import { Icon, STATUS_TEXT } from './Layout';
import { usePageMeta } from './usePageMeta';

const SYNC_TEXT: Record<SyncStatus, string> = {
  idle: '進捗はアカウントに保存されます',
  saving: '進捗を保存しています…',
  saved: 'アカウントに保存済み',
  error: '保存できませんでした。通信を確かめてください',
};

/**
 * ログインした人のホーム（ダッシュボード）。
 * TypeScript編と周辺知識の9分野をタイル（Bento）に並べ、全体の地図として章ごとの進み具合を一度に見渡せるようにする。
 * PC では画面1つに収める。ログインしていない人は LP（/）へ戻す。
 */
export default function DashboardPage() {
  usePageMeta('ダッシュボード');
  const auth = useAuth();
  const p = useProgress();

  if (auth.status === 'loading') return <div className="loading">読み込み中…</div>;
  if (auth.status !== 'signed-in') return <Navigate to="/" replace />;

  const groups = buildGroups(p);
  const ts = groups[0];
  const extras = groups.slice(1);
  const all = groups.flatMap((g) => g.chapters);
  const done = all.filter((c) => c.status === 'done').length;
  const learning = all.filter((c) => c.status === 'learning').length;
  const exercises = exerciseStats(p);
  const resume = resumeChapter(p);
  const started = Object.keys(p.visited).length > 0 || exercises.solved > 0;

  return (
    <div className="dashboard">
      {/* 上の帯：あいさつ・全体の数字・続きから */}
      <header className="dash-top">
        <div className="dash-hello">
          <h1 className="dash-title">{started ? `おかえりなさい、${auth.user.name}さん` : `ようこそ、${auth.user.name}さん`}</h1>
          <p className={`dash-sync ${auth.sync}`}>
            <span className="dash-sync-dot" aria-hidden="true" />
            {SYNC_TEXT[auth.sync]}
          </p>
        </div>

        <dl className="dash-stats">
          <div className="dash-stat">
            <dt>全体の学習進捗</dt>
            <dd>
              <span className="dash-stat-value">{pct(done, all.length)}%</span>
              <Bar value={pct(done, all.length)} label="全体の進捗" />
            </dd>
          </div>
          <div className="dash-stat">
            <dt>完了した章</dt>
            <dd>
              <span className="dash-stat-value">{done}</span>
              <span className="dash-stat-unit">/ {all.length}</span>
            </dd>
          </div>
          <div className="dash-stat">
            <dt>学習中の章</dt>
            <dd>
              <span className="dash-stat-value">{learning}</span>
            </dd>
          </div>
          <div className="dash-stat">
            <dt>練習問題</dt>
            <dd>
              <span className="dash-stat-value">{exercises.solved}</span>
              <span className="dash-stat-unit">/ {exercises.total}問</span>
            </dd>
          </div>
        </dl>

        <Link className="dash-resume-link" to={chapterPath(resume)}>
          <span className="dash-resume-text">
            <span className="dash-resume-label">
              {started ? '続きから' : 'はじめから'}・{editionTitle(resume.edition)} {chapterLabel(resume)}
            </span>
            <span className="dash-resume-title">{resume.title}</span>
          </span>
          <Icon name="chevron" size={16} />
        </Link>
      </header>

      {/* 全体の地図：TypeScript編を大きく、周辺知識の9分野をそのまわりに */}
      <div className="dash-bento">
        <FieldCard group={ts} resumeId={resume.id} large />
        {extras.map((g) => (
          <FieldCard key={g.key} group={g} resumeId={resume.id} />
        ))}
      </div>
    </div>
  );
}

/* ---------- 部品 ---------- */

/** 分野ごとのアイコン（SF Symbols 風の線画）。key は buildGroups の key ではなく分野名で引く */
const FIELD_ICONS: Record<string, string[]> = {
  TypeScript編: ['M8 8l-4 4 4 4', 'M16 8l4 4-4 4', 'M13.5 5l-3 14'],
  開発の土台: ['M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z', 'M7 10l3 2-3 2', 'M12.5 15H17'],
  Webの基礎: [
    'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
    'M3 12h18',
    'M12 3c2.4 2.6 3.6 5.6 3.6 9s-1.2 6.4-3.6 9c-2.4-2.6-3.6-5.6-3.6-9S9.6 5.6 12 3z',
  ],
  デザイン: [
    'M12 3a9 9 0 1 0 0 18c1 0 1.6-.7 1.6-1.6 0-.9-.7-1.3-.7-2.1 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5C21 6.4 17 3 12 3z',
    'M7.5 11.5h.01',
    'M10 7.5h.01',
    'M14.5 7.5h.01',
  ],
  Webアプリ: ['M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', 'M3 9h18', 'M6 6.5h.01', 'M8.5 6.5h.01'],
  データベース: [
    'M12 3c3.9 0 7 1.3 7 3s-3.1 3-7 3-7-1.3-7-3 3.1-3 7-3z',
    'M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6',
    'M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3',
  ],
  公開と運用: ['M7 18a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 9.5a4 4 0 0 1-.5 8.5', 'M12 12v8', 'M9 15l3-3 3 3'],
  ネイティブアプリ: ['M9 2.5h6a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2z', 'M11 18.5h2'],
  コンピュータの基礎知識: [
    'M8.5 7h7A1.5 1.5 0 0 1 17 8.5v7a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 15.5v-7A1.5 1.5 0 0 1 8.5 7z',
    'M10 10h4v4h-4z',
    'M9.5 3v4M14.5 3v4M9.5 17v4M14.5 17v4M3 9.5h4M3 14.5h4M17 9.5h4M17 14.5h4',
  ],
  AIの活用: ['M11 3l1.8 4.7 4.7 1.8-4.7 1.8L11 16l-1.8-4.7L4.5 9.5l4.7-1.8z', 'M18.5 14l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z'],
};
const FALLBACK_ICON = ['M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z', 'M5 17a3 3 0 0 1 3-3h11'];

function FieldIcon({ title, size = 18 }: { title: string; size?: number }) {
  return (
    <svg className="dash-field-icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      {(FIELD_ICONS[title] ?? FALLBACK_ICON).map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

/** タイルの「何をやるのか」のひと言 */
const FIELD_SUMMARY: Record<string, string> = {
  開発の土台: 'ターミナルと Git で、開発の道具をそろえる',
  Webの基礎: 'HTML・CSS とブラウザの仕組みを知る',
  デザイン: '使いやすい画面を考え、Figma で形にする',
  Webアプリ: '画面とサーバーをつないで、Webアプリを作る',
  データベース: 'データを保存して、TypeScript から使う',
  公開と運用: 'アプリを世界に公開し、安全に運用する',
  ネイティブアプリ: 'Tauri でパソコンとスマホのアプリを作る',
  コンピュータの基礎知識: 'CPU・OS・ネットワークの仕組みを知る',
  AIの活用: 'AI と相談しながら、アプリを作り広げる',
};

function FieldCard({ group, resumeId, large = false }: { group: Group; resumeId: string; large?: boolean }) {
  const total = group.chapters.length;
  const status: ChapterStatus = group.done === total ? 'done' : group.done > 0 || group.learning > 0 ? 'learning' : 'todo';
  const titleId = `dash-field-${group.key}`;
  // タイルを押したら、その分野の続き（まだ終わっていない最初の章）へ
  const next = group.chapters.find((c) => c.ch.id === resumeId) ?? group.chapters.find((c) => c.status !== 'done') ?? group.chapters[0];
  const action = status === 'done' ? '復習する' : status === 'learning' ? '続ける' : '始める';
  return (
    <section
      className={`dash-card dash-field ${status}${large ? ' large' : ''}`}
      aria-labelledby={titleId}
      title={large ? undefined : FIELD_SUMMARY[group.title]}
    >
      <Link className="dash-field-link" to={chapterPath(next.ch)} aria-describedby={`${titleId}-sum`}>
        <span className="dash-field-art">
          <FieldIllustration title={group.title} />
        </span>
        <span className="dash-field-text">
          <span className="dash-field-head">
            <span className="dash-field-badge">
              <FieldIcon title={group.title} size={large ? 18 : 14} />
            </span>
            <h2 id={titleId} className="dash-field-title" title={group.title}>
              {group.title}
            </h2>
            <span className="dash-field-action">
              {action}
              <Icon name="chevron" size={12} />
            </span>
          </span>
          <span id={`${titleId}-sum`} className="dash-field-summary">
            {large ? group.description : (FIELD_SUMMARY[group.title] ?? '')}
          </span>
        </span>
      </Link>
      {large ? (
        <ul className="dash-parts">
          {group.sections.map((section) => (
            <li key={section.title} className="dash-part">
              <span className="dash-part-title">{section.title}</span>
              <Dots entries={section.chapters} resumeId={resumeId} />
              <span className="dash-field-count">
                {section.chapters.filter((c) => c.status === 'done').length}/{section.chapters.length}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="dash-field-progress">
          <Dots entries={group.chapters} resumeId={resumeId} />
          <span className="dash-field-count">
            <strong>{group.done}</strong>/{total}章
          </span>
        </div>
      )}
    </section>
  );
}

/** 章ごとの進み具合を、名前を出さずに小さな印で並べる（押すとその章へ。章名は読み上げとツールチップで出す） */
function Dots({ entries, resumeId }: { entries: Entry[]; resumeId: string }) {
  return (
    <ol className="dash-dots">
      {entries.map(({ ch, status }) => {
        const label = `${ch.edition === 'ts' ? '第' : ''}${ch.number}${ch.edition === 'ts' ? '章' : ''} ${ch.title}（${STATUS_TEXT[status]}）`;
        return (
          <li key={ch.id}>
            <Link
              to={chapterPath(ch)}
              className={`dash-dot ${status}${ch.id === resumeId ? ' current' : ''}`}
              aria-label={label}
              title={label}
              aria-current={ch.id === resumeId ? 'step' : undefined}
            />
          </li>
        );
      })}
    </ol>
  );
}

function Bar({ value, label }: { value: number; label: string }) {
  return (
    <div className="dash-bar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
      <div style={{ width: `${value}%` }} />
    </div>
  );
}

/* ---------- 計算 ---------- */

type Entry = { ch: ChapterMeta; status: ChapterStatus };
type Group = {
  key: string;
  title: string;
  description: string;
  chapters: Entry[];
  /** 右側の一覧の区切り。TypeScript編は部ごとに分け、周辺知識の分野は区切りなし（title が空） */
  sections: { title: string; chapters: Entry[] }[];
  done: number;
  learning: number;
};

/** 左側に並べる単位：TypeScript編まるごと1つと、周辺知識編の分野（部）ごと */
function buildGroups(p: ProgressState): Group[] {
  const entry = (ch: ChapterMeta): Entry => ({
    ch,
    status: chapterStatus(p, ch),
  });
  const make = (key: string, title: string, description: string, sections: { title: string; chapters: Entry[] }[]): Group => {
    const chapters = sections.flatMap((s) => s.chapters);
    return {
      key,
      title,
      description,
      chapters,
      sections,
      done: chapters.filter((c) => c.status === 'done').length,
      learning: chapters.filter((c) => c.status === 'learning').length,
    };
  };
  const ts = editions.find((e) => e.id === 'ts');
  const extra = editions.find((e) => e.id === 'extra');
  return [
    make(
      'ts',
      ts?.title ?? 'TypeScript編',
      ts?.description ?? '',
      (ts?.parts ?? []).map((part) => ({
        title: part.title,
        chapters: part.chapters.map(entry),
      })),
    ),
    ...(extra?.parts ?? []).map((part, i) =>
      make(`x${i + 1}`, part.title, `周辺知識編の「${part.title}」の分野です。`, [{ title: '', chapters: part.chapters.map(entry) }]),
    ),
  ];
}

/** 最後に開いた章（完了していれば、同じ編のその次の未完了の章）。何もなければ TypeScript編の最初の未完了の章 */
function resumeChapter(p: ProgressState): ChapterMeta {
  const last = allChapters.find((c) => c.id === p.lastChapter);
  if (last && chapterStatus(p, last) !== 'done') return last;
  const edition = last?.edition ?? 'ts';
  const sameEdition = allChapters.filter((c) => c.edition === edition && c.load);
  const from = last ? sameEdition.indexOf(last) + 1 : 0;
  return (
    sameEdition.slice(from).find((c) => chapterStatus(p, c) !== 'done') ??
    allChapters.find((c) => c.load && chapterStatus(p, c) !== 'done') ??
    allChapters[0]
  );
}

function exerciseStats(p: ProgressState) {
  const all = allChapters.flatMap((c) => c.exercises);
  const solved = all.filter((e) => p.solved[e.id]);
  return {
    total: all.length,
    solved: solved.length,
    noHint: solved.filter((e) => !p.hintsSeen[e.id]).length,
  };
}

function chapterLabel(ch: ChapterMeta) {
  const part = editions.flatMap((e) => e.parts).find((x) => x.chapters.includes(ch))?.title;
  return ch.edition === 'ts' || !part ? `第${ch.number}章` : `${part}・第${ch.number}章`;
}

function editionTitle(id: EditionId) {
  return editions.find((e) => e.id === id)?.title ?? '';
}

function pct(n: number, total: number) {
  return total === 0 ? 0 : Math.round((n / total) * 100);
}

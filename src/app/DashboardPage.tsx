import { Navigate, Link } from 'react-router';
import { allChapters, chapterPath, editions } from '../content/curriculum';
import type { ChapterMeta, ChapterStatus, EditionId } from '../content/types';
import { chapterStatus, useProgress, type ProgressState } from '../progress/store';
import { useAuth, type SyncStatus } from '../progress/sync';
import { Icon, StatusIcon, STATUS_TEXT } from './Layout';
import { usePageMeta } from './usePageMeta';

const SYNC_TEXT: Record<SyncStatus, string> = {
  idle: '進捗はアカウントに保存されます',
  saving: '進捗を保存しています…',
  saved: '進捗はアカウントに保存されています',
  error: '進捗を保存できませんでした。通信を確かめてください',
};

/**
 * ログインした人のホーム（ダッシュボード）。学習の進み具合をまとめて確かめ、続きの章へすぐ移動できる。
 * ログインしていない人は LP（/）へ戻す。
 */
export default function DashboardPage() {
  usePageMeta('ダッシュボード');
  const auth = useAuth();
  const p = useProgress();

  if (auth.status === 'loading') return <div className="loading">読み込み中…</div>;
  if (auth.status !== 'signed-in') return <Navigate to="/" replace />;

  const ts = summarize(p, 'ts');
  const extra = summarize(p, 'extra');
  const resume = resumeChapter(p);
  const next = upcoming(p, resume, 3);
  const exercises = exerciseStats(p);
  const started = Object.keys(p.visited).length > 0 || exercises.solved > 0;

  return (
    <div className="dashboard">
      <header className="dash-header">
        <div>
          <h1 className="dash-title">{started ? `おかえりなさい、${auth.user.name}さん` : `ようこそ、${auth.user.name}さん`}</h1>
          <p className={`dash-sync ${auth.sync}`}>{SYNC_TEXT[auth.sync]}</p>
        </div>
      </header>

      {/* 続きから学ぶ：いちばん大事な操作なので、最初に大きく置く */}
      <section className="dash-card dash-resume" aria-labelledby="dash-resume-title">
        <p className="dash-eyebrow">{started ? '続きから学ぶ' : '最初の章から始める'}</p>
        <div className="dash-resume-body">
          <div className="dash-resume-text">
            <p className="dash-resume-edition">
              {editionTitle(resume.edition)}・{partTitle(resume)}
            </p>
            <h2 id="dash-resume-title" className="dash-resume-title">
              {resume.title}
            </h2>
            <p className="dash-resume-goal">{resume.goal}</p>
          </div>
          <Link className="btn primary big" to={chapterPath(resume)}>
            {started ? '続きから学ぶ' : '学びはじめる'}
            <Icon name="chevron" size={16} />
          </Link>
        </div>
      </section>

      {/* 数字のまとめ */}
      <section className="dash-stats" aria-label="学習のまとめ">
        <StatTile label="TypeScript編" value={`${ts.percent}%`} sub={`${ts.total}章中 ${ts.done}章完了`} percent={ts.percent} />
        <StatTile label="周辺知識編" value={`${extra.percent}%`} sub={`${extra.total}章中 ${extra.done}章完了`} percent={extra.percent} />
        <StatTile
          label="練習問題"
          value={`${exercises.solved}`}
          unit={`/ ${exercises.total}問`}
          sub={exercises.solved > 0 ? `うちヒントなしで ${exercises.noHint}問` : 'まだ解いた問題はありません'}
          percent={pct(exercises.solved, exercises.total)}
        />
        <StatTile
          label="学習中の章"
          value={`${ts.learning + extra.learning}`}
          unit="章"
          sub="開いたけれど、まだ完了していない章"
        />
      </section>

      <div className="dash-columns">
        <div className="dash-main">
          <EditionProgress title="TypeScript編" summary={ts} />
          <EditionProgress title="周辺知識編" summary={extra} />
        </div>

        <aside className="dash-side">
          <section className="dash-card" aria-labelledby="dash-next-title">
            <h2 id="dash-next-title" className="dash-section-title">
              次に取り組む章
            </h2>
            {next.length === 0 ? (
              <p className="dash-muted">すべての章を完了しました。おつかれさまでした！</p>
            ) : (
              <ol className="dash-next">
                {next.map((ch) => (
                  <li key={ch.id}>
                    <Link to={chapterPath(ch)} className="dash-next-link">
                      <StatusIcon status={chapterStatus(p, ch)} />
                      <span>
                        <span className="dash-next-title">{ch.title}</span>
                        <span className="dash-next-goal">{ch.goal}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className="dash-card" aria-labelledby="dash-legend-title">
            <h2 id="dash-legend-title" className="dash-section-title">
              表示の見かた
            </h2>
            <ul className="dash-legend">
              {(['done', 'learning', 'todo'] as const).map((s) => (
                <li key={s}>
                  <span className={`dash-cell ${s}`} aria-hidden="true" />
                  {STATUS_TEXT[s]}
                </li>
              ))}
            </ul>
            <p className="dash-muted small">
              練習問題のある章は、すべての問題に正解すると「完了」になります。練習問題のない章は、章の最後の「読み終えた」で完了になります。
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}

/* ---------- 部品 ---------- */

function StatTile({ label, value, unit, sub, percent }: { label: string; value: string; unit?: string; sub: string; percent?: number }) {
  return (
    <div className="dash-card dash-stat">
      <p className="dash-stat-label">{label}</p>
      <div className="dash-stat-row">
        <p className="dash-stat-value">
          {value}
          {unit && <span className="dash-stat-unit">{unit}</span>}
        </p>
        {percent !== undefined && <Ring percent={percent} />}
      </div>
      <p className="dash-stat-sub">{sub}</p>
    </div>
  );
}

/** HIG の Gauge に倣った、円形の進捗表示（数字は横に出すので、ここは飾りとして読み上げない） */
function Ring({ percent }: { percent: number }) {
  const r = 18;
  const c = 2 * Math.PI * r;
  return (
    <svg className="dash-ring" width="48" height="48" viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r={r} className="dash-ring-track" />
      <circle
        cx="24"
        cy="24"
        r={r}
        className="dash-ring-value"
        strokeDasharray={`${(c * percent) / 100} ${c}`}
        transform="rotate(-90 24 24)"
      />
    </svg>
  );
}

function EditionProgress({ title, summary }: { title: string; summary: EditionSummary }) {
  return (
    <section className="dash-card" aria-label={`${title}の進み具合`}>
      <div className="dash-section-head">
        <h2 className="dash-section-title">{title}</h2>
        <span className="dash-muted">
          {summary.done} / {summary.total} 章
        </span>
      </div>
      <ul className="dash-parts">
        {summary.parts.map((part) => (
          <li key={part.title} className="dash-part">
            <div className="dash-part-head">
              <span className="dash-part-title">{part.title}</span>
              <span className="dash-part-count">
                {part.done} / {part.chapters.length}
              </span>
            </div>
            <div
              className="bar"
              role="progressbar"
              aria-label={`${part.title}の進捗`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct(part.done, part.chapters.length)}
            >
              <div style={{ width: `${pct(part.done, part.chapters.length)}%` }} />
            </div>
            {/* 章ごとの小さなマス。押すとその章へ */}
            <div className="dash-cells">
              {part.chapters.map(({ ch, status }) => (
                <Link
                  key={ch.id}
                  to={chapterPath(ch)}
                  className={`dash-cell ${status}`}
                  title={`${ch.title}（${STATUS_TEXT[status]}）`}
                  aria-label={`${ch.title}：${STATUS_TEXT[status]}`}
                />
              ))}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------- 計算 ---------- */

type EditionSummary = {
  done: number;
  learning: number;
  total: number;
  percent: number;
  parts: { title: string; done: number; chapters: { ch: ChapterMeta; status: ChapterStatus }[] }[];
};

function summarize(p: ProgressState, id: EditionId): EditionSummary {
  const edition = editions.find((e) => e.id === id);
  const parts = (edition?.parts ?? []).map((part) => {
    const chapters = part.chapters.map((ch) => ({ ch, status: chapterStatus(p, ch) }));
    return { title: part.title, done: chapters.filter((c) => c.status === 'done').length, chapters };
  });
  const all = parts.flatMap((part) => part.chapters);
  const done = all.filter((c) => c.status === 'done').length;
  const learning = all.filter((c) => c.status === 'learning').length;
  return { done, learning, total: all.length, percent: pct(done, all.length), parts };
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

/** 「続きから」の章のあとに続く、まだ完了していない章 */
function upcoming(p: ProgressState, resume: ChapterMeta, count: number): ChapterMeta[] {
  const list = allChapters.filter((c) => c.edition === resume.edition && c.load);
  const after = list.slice(list.indexOf(resume) + 1).filter((c) => chapterStatus(p, c) !== 'done');
  return after.slice(0, count);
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

function partTitle(ch: ChapterMeta) {
  return editions.flatMap((e) => e.parts).find((part) => part.chapters.includes(ch))?.title ?? '';
}

function editionTitle(id: EditionId) {
  return editions.find((e) => e.id === id)?.title ?? '';
}

function pct(n: number, total: number) {
  return total === 0 ? 0 : Math.round((n / total) * 100);
}

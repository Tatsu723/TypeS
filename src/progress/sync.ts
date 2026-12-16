/**
 * Google ログインと、進捗のアカウントへの保存（サーバーは server/index.ts）。
 *
 * - 起動時に /api/me でログイン中かを調べる。API がない環境（vite だけの開発サーバー）では
 *   ログインの UI を出さず、これまでどおり localStorage だけで動く
 * - ログインしていたら、アカウントの進捗とこのブラウザの進捗を合わせて（和集合）、両方に保存する
 * - その後は、進捗やコードが変わるたびに少し待ってからまとめて送る
 * - ほかの端末で進めた分は、このタブに戻ってきたときに取り込む
 */
import { useSyncExternalStore } from 'react';
import { progressSync, type ProgressState, type Snapshot } from './store';

export type AuthUser = { id: number; email: string; name: string; picture: string | null };
export type SyncStatus = 'idle' | 'saving' | 'saved' | 'error';
export type AuthState =
  | { status: 'loading' }
  /** ログインの仕組みがない環境 */
  | { status: 'unavailable' }
  | { status: 'guest'; loginFailed: boolean }
  | { status: 'signed-in'; user: AuthUser; sync: SyncStatus };

const API = `${import.meta.env.BASE_URL}api`;
const SAVE_DELAY = 1500;

let auth: AuthState = { status: 'loading' };
const listeners = new Set<() => void>();
function setAuth(next: AuthState) {
  auth = next;
  rememberSignedIn(next.status === 'signed-in');
  listeners.forEach((l) => l());
}

/**
 * 前回ログインしていたかの目印。/api/me の返事を待つ間に LP を一瞬見せてしまわないよう、
 * ログインしていそうなら LP の代わりに「読み込み中」を出すために使う（本当にログインしているかは /api/me で決める）
 */
const SIGNED_IN_HINT_KEY = 'ts-daizen:signed-in';
function rememberSignedIn(signedIn: boolean) {
  try {
    if (signedIn) localStorage.setItem(SIGNED_IN_HINT_KEY, '1');
    else if (auth.status !== 'loading') localStorage.removeItem(SIGNED_IN_HINT_KEY);
  } catch {
    // 保存できなくても、LP が一瞬見えるだけ
  }
}
export function probablySignedIn(): boolean {
  try {
    return localStorage.getItem(SIGNED_IN_HINT_KEY) === '1';
  } catch {
    return false;
  }
}
function setSync(sync: SyncStatus) {
  if (auth.status === 'signed-in' && auth.sync !== sync) setAuth({ ...auth, sync });
}

export function useAuth(): AuthState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => auth,
  );
}

/** Google のログイン画面へ移動する（終わると今のページに戻ってくる） */
export function login() {
  const here = location.pathname + location.search + location.hash;
  location.href = `${API}/auth/google/login?returnTo=${encodeURIComponent(here)}`;
}

/** ログアウトする。共用の端末に残らないよう、このブラウザの進捗も消す（アカウントには残っている） */
export async function logout() {
  await flush();
  await fetch(`${API}/auth/logout`, { method: 'POST', credentials: 'same-origin' }).catch(() => undefined);
  stopAutoSave?.();
  stopAutoSave = null;
  progressSync.clearLocal();
  setAuth({ status: 'guest', loginFailed: false });
}

/** アカウントと、アカウントに保存した進捗をすべて消す。このブラウザの進捗も消す */
export async function deleteAccount(): Promise<boolean> {
  window.clearTimeout(timer);
  timer = undefined;
  const res = await fetch(`${API}/me`, { method: 'DELETE', credentials: 'same-origin' }).catch(() => null);
  if (!res?.ok) return false;
  stopAutoSave?.();
  stopAutoSave = null;
  progressSync.clearLocal();
  setAuth({ status: 'guest', loginFailed: false });
  return true;
}

/* ---------- 起動 ---------- */

let started = false;
export function startSync() {
  if (started) return;
  started = true;
  const loginFailed = new URLSearchParams(location.search).get('login') === 'failed';
  if (loginFailed) {
    // 一度だけ知らせれば十分なので、URL からは消しておく
    const url = new URL(location.href);
    url.searchParams.delete('login');
    history.replaceState(history.state, '', url);
  }
  void (async () => {
    const res = await fetch(`${API}/me`, { credentials: 'same-origin' }).catch(() => null);
    const type = res?.headers.get('content-type') ?? '';
    if (!res || !res.ok || !type.includes('application/json')) {
      setAuth({ status: 'unavailable' });
      return;
    }
    const { user } = (await res.json()) as { user: AuthUser | null };
    if (!user) {
      setAuth({ status: 'guest', loginFailed });
      return;
    }
    setAuth({ status: 'signed-in', user, sync: 'saving' });
    await pullAndMerge();
    stopAutoSave = startAutoSave();
  })();
}

/* ---------- 取り込みと保存 ---------- */

/** アカウントの進捗を取ってきてこのブラウザの分と合わせ、違いがあれば保存し直す */
async function pullAndMerge() {
  try {
    const res = await fetch(`${API}/progress`, { credentials: 'same-origin' });
    if (res.status === 401) return signedOut();
    if (!res.ok) throw new Error(String(res.status));
    const { data } = (await res.json()) as { data: Snapshot | null };
    const local = progressSync.snapshot();
    const merged = data ? mergeSnapshots(local, data) : local;
    progressSync.replace(merged);
    if (!data || JSON.stringify(merged) !== JSON.stringify(data)) await push(merged);
    else setSync('saved');
  } catch {
    setSync('error');
  }
}

async function push(snapshot: Snapshot = progressSync.snapshot(), keepalive = false) {
  setSync('saving');
  try {
    const res = await fetch(`${API}/progress`, {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(snapshot),
      keepalive,
    });
    if (res.status === 401) return signedOut();
    setSync(res.ok ? 'saved' : 'error');
  } catch {
    setSync('error');
  }
}

let timer: number | undefined;
let stopAutoSave: (() => void) | null = null;

function startAutoSave() {
  const off = progressSync.onChange(() => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      timer = undefined;
      void push();
    }, SAVE_DELAY);
  });
  const onVisibility = () => {
    if (document.visibilityState === 'hidden') void flush(true);
    else void pullAndMerge();
  };
  document.addEventListener('visibilitychange', onVisibility);
  return () => {
    off();
    document.removeEventListener('visibilitychange', onVisibility);
  };
}

/** 送るのを待っている変更があれば、すぐに送る */
async function flush(keepalive = false) {
  if (timer === undefined) return;
  window.clearTimeout(timer);
  timer = undefined;
  await push(undefined, keepalive);
}

/** セッションが切れていた（ほかの端末でログアウトした・期限切れ） */
function signedOut() {
  stopAutoSave?.();
  stopAutoSave = null;
  setAuth({ status: 'guest', loginFailed: false });
}

/* ---------- 合わせ方 ---------- */

/**
 * 2 つの進捗を合わせる。「開いた」「解けた」などは、どちらかで済んでいれば済みにする（和集合）。
 * ヒントは多く見たほう、コードは新しく書き換えたほうを残す。
 */
export function mergeSnapshots(a: Snapshot, b: Snapshot): Snapshot {
  const union = (x: Record<string, true>, y: Record<string, true>) => ({ ...y, ...x });
  const pa = a.progress;
  const blank: ProgressState = { visited: {}, readDone: {}, solved: {}, submitted: {}, hintsSeen: {} };
  const pb: ProgressState = Object.assign(blank, b.progress);
  const hintsSeen = { ...pb.hintsSeen };
  for (const [id, n] of Object.entries(pa.hintsSeen)) hintsSeen[id] = Math.max(n, hintsSeen[id] ?? 0);
  const progress: ProgressState = {
    visited: union(pa.visited, pb.visited),
    readDone: union(pa.readDone, pb.readDone),
    solved: union(pa.solved, pb.solved),
    submitted: union(pa.submitted, pb.submitted),
    hintsSeen,
    lastChapter: pa.lastChapter ?? pb.lastChapter,
  };
  const codes = { ...b.codes };
  for (const [id, code] of Object.entries(a.codes)) {
    if (!codes[id] || code.t >= codes[id].t) codes[id] = code;
  }
  return { progress, codes };
}

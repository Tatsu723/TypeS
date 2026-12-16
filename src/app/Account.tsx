import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { deleteAccount, login, logout, startSync, useAuth, type AuthUser, type SyncStatus } from '../progress/sync';

const SYNC_TEXT: Record<SyncStatus, string> = {
  idle: '進捗はこのアカウントに保存されます',
  saving: '保存しています…',
  saved: '進捗はこのアカウントに保存されています',
  error: '保存できませんでした。通信を確かめてください',
};

/**
 * ヘッダーのアカウント欄。ログイン前は「ログイン」ボタン、ログイン後はアイコンを押すと
 * 名前・保存の状態・ログアウトを並べたメニュー（HIG の Pull-down menu / Popover）を出す。
 * ログインの仕組みがない環境（vite だけの開発サーバーなど）では何も出さない。
 */
export function AccountButton() {
  const auth = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => startSync(), []);
  useEffect(() => {
    if (auth.status === 'guest' && auth.loginFailed) setOpen(true);
  }, [auth]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (auth.status === 'loading' || auth.status === 'unavailable') return null;

  if (auth.status === 'guest') {
    return (
      <div className="account" ref={ref}>
        <button type="button" className="account-login" onClick={login} title="Google アカウントでログインすると、進捗をほかの端末でも引き継げます">
          <PersonIcon />
          <span className="account-login-label">ログイン</span>
        </button>
        {open && (
          <div className="account-panel" role="alert">
            <p className="account-panel-title">ログインできませんでした</p>
            <p className="account-panel-note">もう一度お試しください。進捗はこのブラウザには保存されています。</p>
          </div>
        )}
      </div>
    );
  }

  const { user, sync } = auth;
  return (
    <div className="account" ref={ref}>
      <button
        type="button"
        className="account-avatar-button"
        aria-label={`アカウント（${user.name}）`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <Avatar user={user} />
        {sync === 'error' && <span className="account-error-dot" aria-hidden="true" />}
      </button>
      {open && (
        <div className="account-panel" role="menu" aria-label="アカウント">
          <div className="account-who">
            <Avatar user={user} size={40} />
            <div>
              <p className="account-name">{user.name}</p>
              <p className="account-email">{user.email}</p>
            </div>
          </div>
          <p className={`account-sync ${sync}`}>{SYNC_TEXT[sync]}</p>
          <Link to="/dashboard" role="menuitem" className="account-dashboard" onClick={() => setOpen(false)}>
            ダッシュボード（学習の進み具合）
          </Link>
          <button
            type="button"
            role="menuitem"
            className="account-logout"
            onClick={() => {
              setOpen(false);
              void logout();
            }}
          >
            ログアウト
          </button>
          <p className="account-panel-note">ログアウトすると、このブラウザに残っている進捗は消えます（アカウントには残ります）。</p>
          <div className="account-links">
            <button
              type="button"
              role="menuitem"
              className="account-delete"
              onClick={async () => {
                if (!window.confirm('アカウントと、保存した進捗・コードをすべて削除しますか？この操作は取り消せません。')) return;
                setOpen(false);
                if (!(await deleteAccount())) window.alert('削除できませんでした。時間をおいてもう一度お試しください。');
              }}
            >
              アカウントを削除
            </button>
            <Link to="/privacy" onClick={() => setOpen(false)}>
              プライバシーポリシー
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

function Avatar({ user, size = 30 }: { user: AuthUser; size?: number }) {
  const [broken, setBroken] = useState(false);
  if (user.picture && !broken) {
    return (
      <img
        className="account-avatar"
        src={user.picture}
        alt=""
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
      />
    );
  }
  return (
    <span className="account-avatar initial" style={{ width: size, height: size, fontSize: size * 0.45 }} aria-hidden="true">
      {(user.name || user.email).slice(0, 1).toUpperCase()}
    </span>
  );
}

function PersonIcon() {
  return (
    <svg className="icon" width={20} height={20} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 12.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6.2 18.2c1.2-2 3.3-3.2 5.8-3.2s4.6 1.2 5.8 3.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

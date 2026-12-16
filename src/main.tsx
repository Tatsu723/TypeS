import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router';
import { HomePage } from './app/HomePage';
import { Layout } from './app/Layout';
import { PrivacyPage, TermsPage } from './app/LegalPage';
import './styles/global.css';

// 章ページは Monaco Editor を含んで重いので、必要になってから読み込む
const ChapterPage = lazy(() => import('./app/ChapterPage'));
// ログイン後のダッシュボード（ログインした人だけが開く）
const DashboardPage = lazy(() => import('./app/DashboardPage'));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        {/* ホーム（LP）はサイドバーなし（中央のハブから各編へ移動する） */}
        <Route element={<Layout sidebar={false} />}>
          <Route index element={<HomePage />} />
          <Route path="*" element={<HomePage />} />
        </Route>
        {/* ダッシュボードは縦に長いので、フッターは LP のような1行ではなく通常のものにする */}
        <Route element={<Layout sidebar={false} compactFooter={false} />}>
          <Route
            path="dashboard"
            element={
              <Suspense fallback={<div className="loading">読み込み中…</div>}>
                <DashboardPage />
              </Suspense>
            }
          />
        </Route>
        <Route element={<Layout />}>
          <Route path="terms" element={<TermsPage />} />
          <Route path="privacy" element={<PrivacyPage />} />
          <Route
            path="learn/:edition/:chapterId"
            element={
              <Suspense fallback={<div className="loading">読み込み中…</div>}>
                <ChapterPage />
              </Suspense>
            }
          />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);

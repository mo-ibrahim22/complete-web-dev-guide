import { HashRouter, Route, Routes } from 'react-router-dom';
import { AppStateProvider } from './store/AppState';
import { ToastProvider } from './components/common/Toast';
import { Layout } from './components/layout/Layout';
import { HomePage } from './pages/HomePage';
import { ModulePage } from './pages/ModulePage';
import { LessonPage } from './pages/LessonPage';
import { BookmarksPage } from './pages/BookmarksPage';
import { InterviewPage } from './pages/InterviewPage';
import { ProgressPage } from './pages/ProgressPage';
import { AboutPage } from './pages/AboutPage';
import { NotFound } from './pages/NotFound';

export default function App() {
  return (
    <AppStateProvider>
      <ToastProvider>
        <HashRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<HomePage />} />
              <Route path="module/:id" element={<ModulePage />} />
              <Route path="lesson/:id" element={<LessonPage />} />
              <Route path="bookmarks" element={<BookmarksPage />} />
              <Route path="interview" element={<InterviewPage />} />
              <Route path="progress" element={<ProgressPage />} />
              <Route path="about" element={<AboutPage />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </HashRouter>
      </ToastProvider>
    </AppStateProvider>
  );
}

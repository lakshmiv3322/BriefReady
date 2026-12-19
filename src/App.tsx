import { useEffect, useRef } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AppStateProvider } from './context/AppStateContext.js';
import { AppShell } from './components/AppShell.js';
import { Workspace } from './components/Workspace.js';
import { useAppState } from './context/useAppState.js';
import { AccuracyPage } from './pages/AccuracyPage.js';
import { NotFoundPage } from './pages/NotFoundPage.js';
import { PrivacyPage } from './pages/PrivacyPage.js';

function AppRoutes() {
  const { pathname } = useLocation();
  const { saveSession, openSessionFile } = useAppState();
  const openInputRef = useRef<HTMLInputElement>(null);
  const isWorkspace = pathname === '/' || pathname === '/app';
  const title = pathname === '/'
    ? 'BriefReady | Clear project briefs'
    : pathname === '/app'
      ? 'Workspace | BriefReady'
      : pathname === '/accuracy'
        ? 'Measured accuracy | BriefReady'
        : pathname === '/privacy'
          ? 'Privacy | BriefReady'
          : 'Page not found | BriefReady';

  useEffect(() => {
    document.title = title;
  }, [title]);

  return (
    <AppShell onSave={saveSession} onOpen={() => openInputRef.current?.click()}>
      <input
        ref={openInputRef}
        type="file"
        accept=".json,.briefready.json,application/json"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void openSessionFile(file);
          event.target.value = '';
        }}
      />
      <Workspace hidden={!isWorkspace} />
      <Routes>
        <Route path="/" element={null} />
        <Route path="/app" element={null} />
        <Route path="/accuracy" element={<AccuracyPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AppShell>
  );
}

export default function App() {
  return (
    <AppStateProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AppStateProvider>
  );
}

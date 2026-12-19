import { useEffect, useRef } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AppStateProvider } from './context/AppStateContext.js';
import { Workspace } from './components/Workspace.js';
import { useAppState } from './context/useAppState.js';
import { AccuracyPage } from './pages/AccuracyPage.js';
import { NotFoundPage } from './pages/NotFoundPage.js';
import { PrivacyPage } from './pages/PrivacyPage.js';
import { LandingPage } from './pages/LandingPage.js';
import { PublicShell } from './components/PublicShell.js';

function AppRoutes() {
  const { pathname } = useLocation();
  const { saveSession, openSessionFile } = useAppState();
  const openInputRef = useRef<HTMLInputElement>(null);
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

  const openSession = () => openInputRef.current?.click();
  return (
    <>
      <input
        ref={openInputRef}
        type="file"
        accept=".json,.briefready.json,application/json"
        className="sr-only"
        aria-label="Open a BriefReady session file"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void openSessionFile(file);
          event.target.value = '';
        }}
      />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/app" element={<Workspace onSave={saveSession} onOpen={openSession} />} />
        <Route path="/accuracy" element={<PublicShell><AccuracyPage /></PublicShell>} />
        <Route path="/privacy" element={<PublicShell><PrivacyPage /></PublicShell>} />
        <Route path="*" element={<PublicShell><NotFoundPage /></PublicShell>} />
      </Routes>
    </>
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

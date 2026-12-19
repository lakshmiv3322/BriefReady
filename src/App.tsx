import { useEffect, useReducer, useRef, useState } from 'react';
import { AppShell } from './components/AppShell.js';
import { InputScreen } from './components/InputScreen.js';
import { ResultsScreen } from './components/ResultsScreen.js';
import { appReducer, initialAppState } from './hooks/appReducer.js';
import { requestAiFindings } from './lib/api.js';
import { mergeModelFindings } from './core/merge.js';
import type { Analysis } from './core/types.js';
import { copy } from './core/copy.js';
import { analyzeRules } from './core/analyze.js';
import { downloadBriefReadySession, parseBriefReadySession } from './core/sessionFile.js';

export default function App() {
  const [state, dispatch] = useReducer(appReducer, initialAppState);
  const [useAi, setUseAi] = useState(true);
  const aiController = useRef<AbortController | null>(null);
  const aiRequestId = useRef(0);
  const openInputRef = useRef<HTMLInputElement>(null);
  const [sessionError, setSessionError] = useState('');

  useEffect(() => () => aiController.current?.abort(), []);

  const review = (analysis: Analysis) => {
    const requestId = ++aiRequestId.current;
    dispatch({ type: 'review', analysis });
    if (!useAi) {
      aiController.current?.abort();
      aiController.current = null;
      dispatch({ type: 'ai-settle', analysis, notice: copy.aiOff });
      return;
    }
    aiController.current?.abort();
    const controller = new AbortController();
    aiController.current = controller;
    dispatch({ type: 'ai-running' });
    void requestAiFindings(analysis.text, { signal: controller.signal, timeoutMs: 27_000 })
      .then((result) => {
        if (controller.signal.aborted || aiRequestId.current !== requestId) return;
        if (!result.candidates) {
          dispatch({
            type: 'ai-settle',
            analysis,
            notice: result.failureCode === 'DISABLED'
              ? copy.aiOff
              : result.failureCode
                ? copy.aiFailure[result.failureCode]
                : copy.aiFailed,
          });
          return;
        }
        const merged = mergeModelFindings(analysis, result.candidates);
        dispatch({
          type: 'ai-settle',
          analysis: merged.analysis,
          notice: `AI check: ${merged.added} finding candidate${merged.added === 1 ? '' : 's'} accepted after checks · ${merged.ungroundedBlocked} ungrounded claim${merged.ungroundedBlocked === 1 ? '' : 's'} blocked.`,
        });
      })
      .finally(() => {
        if (aiRequestId.current === requestId && aiController.current === controller) aiController.current = null;
      });
  };
  const skipAi = () => {
    aiRequestId.current += 1;
    aiController.current?.abort();
    aiController.current = null;
    if (state.analysis) {
      dispatch({ type: 'ai-settle', analysis: state.analysis, notice: copy.aiSkipped });
    }
  };
  const saveSession = () => {
    if (state.screen === 'results' && state.analysis) {
      downloadBriefReadySession(state.text, state.analysis, state.analysis.playbook);
    } else if (state.text.trim()) {
      try {
        const analysis = analyzeRules(state.text);
        downloadBriefReadySession(state.text, analysis, analysis.playbook);
      } catch {
        setSessionError('Save is available after the request is valid.');
      }
    }
  };
  const openSessionFile = async (file: File) => {
    setSessionError('');
    if (file.size > 2_000_000) {
      setSessionError('The selected file is too large. Choose a BriefReady JSON file under 2 MB.');
      return;
    }
    try {
      const contents = await file.text();
      const session = parseBriefReadySession(contents);
      dispatch({ type: 'open-session', text: session.text, analysis: session.analysis as Analysis });
    } catch (error) {
      setSessionError(error instanceof Error ? error.message : 'Could not open this BriefReady session.');
    }
  };
  const openSession = () => openInputRef.current?.click();

  return (
    <AppShell onSave={saveSession} onOpen={openSession}>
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
      {sessionError && (
        <p role="alert" className="mx-auto w-full max-w-3xl rounded-card border border-missing-mark bg-missing-bg px-4 py-3 text-sm font-semibold text-missing-fg">
          {sessionError}
        </p>
      )}
      {state.screen === 'input' ? (
        <InputScreen
          text={state.text}
          onTextChange={(text) => dispatch({ type: 'set-text', text })}
          onClear={() => dispatch({ type: 'clear' })}
          onReview={review}
          onError={(message) => dispatch({ type: 'error', message })}
          useAi={useAi}
          onUseAiChange={setUseAi}
          onSaveSession={saveSession}
          onOpenSession={openSessionFile}
        />
      ) : state.analysis ? (
        <ResultsScreen
          analysis={state.analysis}
          onBack={() => {
            aiRequestId.current += 1;
            aiController.current?.abort();
            aiController.current = null;
            dispatch({ type: 'back' });
          }}
          onStartOver={() => {
            aiRequestId.current += 1;
            aiController.current?.abort();
            aiController.current = null;
            dispatch({ type: 'start-over' });
          }}
          aiState={state.aiState}
          aiNotice={state.aiNotice}
          onSkipAi={skipAi}
        />
      ) : null}
    </AppShell>
  );
}

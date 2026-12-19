import { useEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import { analyzeRules } from '../core/analyze.js';
import { copy } from '../core/copy.js';
import type { Analysis, PlaybookSelection } from '../core/types.js';
import { appReducer, initialAppState } from '../hooks/appReducer.js';
import { downloadBriefReadySession, parseBriefReadySession } from '../core/sessionFile.js';
import { mergeModelFindings } from '../core/merge.js';
import { requestAiFindings } from '../lib/api.js';
import { detectPlaybook, recomputeWithPlaybook } from '../core/playbooks/index.js';
import { AppStateContext, type AppStateContextValue } from './appState.js';

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialAppState);
  const [useAi, setUseAi] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [abortController, setAbortController] = useState<AbortController | null>(null);
  const [playbook, setPlaybook] = useState<PlaybookSelection | null>(initialAppState.analysis?.playbook ?? null);
  const [sessionError, setSessionError] = useState('');
  const aiController = useRef<AbortController | null>(null);
  const aiRequestId = useRef(0);

  useEffect(() => () => aiController.current?.abort(), []);

  const review = (analysis: Analysis) => {
    const requestId = ++aiRequestId.current;
    const detected = detectPlaybook(analysis.text, analysis.projectType);
    const prepared = recomputeWithPlaybook(analysis, {
      id: detected.id,
      origin: 'auto',
      triggers: detected.triggers,
      confidence: detected.confidence,
    });
    dispatch({ type: 'review', analysis: prepared });
    setPlaybook(prepared.playbook);
    setDirty(false);
    if (!useAi) {
      aiController.current?.abort();
      aiController.current = null;
      setAbortController(null);
      dispatch({ type: 'ai-settle', analysis: prepared, notice: copy.aiOff });
      return;
    }
    aiController.current?.abort();
    const controller = new AbortController();
    aiController.current = controller;
    setAbortController(controller);
    dispatch({ type: 'ai-running' });
    void requestAiFindings(analysis.text, { signal: controller.signal, timeoutMs: 27_000 })
      .then((result) => {
        if (controller.signal.aborted || aiRequestId.current !== requestId) return;
        if (!result.candidates) {
          dispatch({
            type: 'ai-settle',
            analysis: prepared,
            notice: result.failureCode === 'DISABLED'
              ? copy.aiOff
              : result.failureCode
                ? copy.aiFailure[result.failureCode]
                : copy.aiFailed,
          });
          return;
        }
        const merged = mergeModelFindings(prepared, result.candidates);
        dispatch({
          type: 'ai-settle',
          analysis: merged.analysis,
          notice: `AI check: ${merged.added} finding candidate${merged.added === 1 ? '' : 's'} accepted after checks · ${merged.ungroundedBlocked} ungrounded claim${merged.ungroundedBlocked === 1 ? '' : 's'} blocked.`,
        });
      })
      .catch(() => {
        if (controller.signal.aborted || aiRequestId.current !== requestId) return;
        dispatch({ type: 'ai-settle', analysis: prepared, notice: copy.aiFailed });
      })
      .finally(() => {
        if (aiRequestId.current === requestId && aiController.current === controller) {
          aiController.current = null;
          setAbortController(null);
        }
      });
  };

  const skipAi = () => {
    aiRequestId.current += 1;
    aiController.current?.abort();
    aiController.current = null;
    setAbortController(null);
    if (state.analysis) {
      dispatch({ type: 'ai-settle', analysis: state.analysis, notice: copy.aiSkipped });
    }
  };

  const updateText = (text: string) => {
    dispatch({ type: 'set-text', text });
    setDirty(text.trim().length > 0);
  };
  const clearInput = () => {
    dispatch({ type: 'clear' });
    setDirty(false);
    setPlaybook(null);
  };
  const reportError = (message: string) => dispatch({ type: 'error', message });
  const updateAnalysis = (analysis: Analysis) => {
    dispatch({ type: 'review', analysis });
    setPlaybook(analysis.playbook);
    setDirty(true);
  };

  const back = () => {
    aiRequestId.current += 1;
    aiController.current?.abort();
    aiController.current = null;
    setAbortController(null);
    dispatch({ type: 'back' });
  };

  const startOver = () => {
    aiRequestId.current += 1;
    aiController.current?.abort();
    aiController.current = null;
    setAbortController(null);
    setDirty(false);
    setPlaybook(null);
    dispatch({ type: 'start-over' });
  };

  const saveSession = () => {
    if (state.screen === 'results' && state.analysis) {
      const currentPlaybook = playbook ?? state.analysis.playbook;
      downloadBriefReadySession(state.text, { ...state.analysis, playbook: currentPlaybook }, currentPlaybook);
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
      const session = parseBriefReadySession(await file.text());
      dispatch({ type: 'open-session', text: session.text, analysis: session.analysis as Analysis });
      setPlaybook(session.analysis.playbook);
      setDirty(false);
    } catch (error) {
      setSessionError(error instanceof Error ? error.message : 'Could not open this BriefReady session.');
    }
  };

  const value: AppStateContextValue = {
    state,
    useAi,
    setUseAi,
    dirty,
    setDirty,
    abortController,
    playbook,
    setPlaybook,
    sessionError,
    clearSessionError: () => setSessionError(''),
    review,
    updateText,
    clearInput,
    reportError,
    updateAnalysis,
    skipAi,
    back,
    startOver,
    saveSession,
    openSessionFile,
  };

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

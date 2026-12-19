import { useEffect, useReducer, useRef, useState } from 'react';
import { AppShell } from './components/AppShell.js';
import { InputScreen } from './components/InputScreen.js';
import { ResultsScreen } from './components/ResultsScreen.js';
import { appReducer, initialAppState } from './hooks/appReducer.js';
import { requestAiFindings } from './lib/api.js';
import { mergeModelFindings } from './core/merge.js';
import type { Analysis } from './core/types.js';
import { copy } from './core/copy.js';

export default function App() {
  const [state, dispatch] = useReducer(appReducer, initialAppState);
  const [useAi, setUseAi] = useState(true);
  const aiController = useRef<AbortController | null>(null);
  const aiRequestId = useRef(0);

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

  return (
    <AppShell>
      {state.screen === 'input' ? (
        <InputScreen
          text={state.text}
          onTextChange={(text) => dispatch({ type: 'set-text', text })}
          onClear={() => dispatch({ type: 'clear' })}
          onReview={review}
          onError={(message) => dispatch({ type: 'error', message })}
          useAi={useAi}
          onUseAiChange={setUseAi}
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

import { useEffect, useReducer, useRef, useState } from 'react';
import { AppShell } from './components/AppShell.js';
import { InputScreen } from './components/InputScreen.js';
import { ResultsScreen } from './components/ResultsScreen.js';
import { appReducer, initialAppState } from './hooks/appReducer.js';
import { requestAiFindings } from './lib/api.js';
import { mergeModelFindings } from './core/merge.js';
import type { Analysis } from './core/types.js';

export default function App() {
  const [state, dispatch] = useReducer(appReducer, initialAppState);
  const [useAi, setUseAi] = useState(true);
  const aiController = useRef<AbortController | null>(null);

  useEffect(() => () => aiController.current?.abort(), []);

  const review = (analysis: Analysis) => {
    dispatch({ type: 'review', analysis });
    if (!useAi) {
      dispatch({ type: 'ai-settle', analysis, notice: 'AI check is off. Showing the rule-based review.' });
      return;
    }
    aiController.current?.abort();
    aiController.current = new AbortController();
    dispatch({ type: 'ai-running' });
    void requestAiFindings(analysis.text, { signal: aiController.current.signal, timeoutMs: 12000 })
      .then((result) => {
        if (!result.candidates) {
          dispatch({
            type: 'ai-settle',
            analysis,
            notice: result.disabled
              ? 'AI check is off in this deployment. Showing the rule-based review.'
              : "The AI check couldn't finish, so this is the rule-based review.",
          });
          return;
        }
        const merged = mergeModelFindings(analysis, result.candidates);
        dispatch({
          type: 'ai-settle',
          analysis: merged.analysis,
          notice: merged.added > 0
            ? `AI check added ${merged.added} item${merged.added === 1 ? '' : 's'}.`
            : 'AI check found nothing to add.',
        });
      });
  };
  const skipAi = () => {
    aiController.current?.abort();
    if (state.analysis) {
      dispatch({ type: 'ai-settle', analysis: state.analysis, notice: 'AI check skipped. Showing the rule-based review.' });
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
          onBack={() => dispatch({ type: 'back' })}
          onStartOver={() => dispatch({ type: 'start-over' })}
          aiState={state.aiState}
          aiNotice={state.aiNotice}
          onSkipAi={skipAi}
        />
      ) : null}
    </AppShell>
  );
}

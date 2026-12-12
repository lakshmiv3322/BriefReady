import { useReducer } from 'react';
import { AppShell } from './components/AppShell.js';
import { InputScreen } from './components/InputScreen.js';
import { ResultsScreen } from './components/ResultsScreen.js';
import { appReducer, initialAppState } from './hooks/appReducer.js';

export default function App() {
  const [state, dispatch] = useReducer(appReducer, initialAppState);

  return (
    <AppShell>
      {state.screen === 'input' ? (
        <InputScreen
          text={state.text}
          onTextChange={(text) => dispatch({ type: 'set-text', text })}
          onClear={() => dispatch({ type: 'clear' })}
          onReview={(analysis) => dispatch({ type: 'review', analysis })}
          onError={(message) => dispatch({ type: 'error', message })}
        />
      ) : state.analysis ? (
        <ResultsScreen
          analysis={state.analysis}
          onBack={() => dispatch({ type: 'back' })}
          onStartOver={() => dispatch({ type: 'start-over' })}
        />
      ) : null}
    </AppShell>
  );
}

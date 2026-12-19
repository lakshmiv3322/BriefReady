import { useAppState } from '../context/useAppState.js';
import { InputScreen } from './InputScreen.js';
import { ResultsScreen } from './ResultsScreen.js';

export function Workspace({ hidden = false }: { hidden?: boolean }) {
  const {
    state,
    useAi,
    setUseAi,
    setPlaybook,
    setDirty,
    sessionError,
    clearSessionError,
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
  } = useAppState();

  return (
    <div hidden={hidden} aria-hidden={hidden || undefined}>
      {sessionError && (
        <p role="alert" className="mx-auto w-full max-w-3xl rounded-card border border-missing-mark bg-missing-bg px-4 py-3 text-sm font-semibold text-missing-fg">
          {sessionError}
          <button type="button" className="ml-3 underline" onClick={clearSessionError}>Dismiss</button>
        </p>
      )}
      {state.screen === 'input' ? (
        <InputScreen
          text={state.text}
          onTextChange={updateText}
          onClear={clearInput}
          onReview={review}
          onError={reportError}
          useAi={useAi}
          onUseAiChange={setUseAi}
          onSaveSession={saveSession}
          onOpenSession={openSessionFile}
          mainContentId={hidden ? 'workspace-main-content' : 'main-content'}
        />
      ) : state.analysis ? (
        <ResultsScreen
          analysis={state.analysis}
          onBack={back}
          onStartOver={startOver}
          aiState={state.aiState}
          aiNotice={state.aiNotice}
          onSkipAi={skipAi}
          onAnalysisChange={updateAnalysis}
          onPlaybookChange={setPlaybook}
          onDirtyChange={setDirty}
          mainContentId={hidden ? 'workspace-main-content' : 'main-content'}
        />
      ) : null}
    </div>
  );
}

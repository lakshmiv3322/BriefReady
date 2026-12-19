import { createContext } from 'react';
import type { Analysis, PlaybookSelection } from '../core/types.js';
import type { appReducer } from '../hooks/appReducer.js';

export interface AppStateContextValue {
  state: ReturnType<typeof appReducer>;
  useAi: boolean;
  setUseAi: (enabled: boolean) => void;
  dirty: boolean;
  setDirty: (dirty: boolean) => void;
  abortController: AbortController | null;
  playbook: PlaybookSelection | null;
  setPlaybook: (playbook: PlaybookSelection | null) => void;
  sessionError: string;
  clearSessionError: () => void;
  review: (analysis: Analysis) => void;
  updateText: (text: string) => void;
  clearInput: () => void;
  reportError: (message: string) => void;
  updateAnalysis: (analysis: Analysis) => void;
  skipAi: () => void;
  back: () => void;
  startOver: () => void;
  saveSession: () => void;
  openSessionFile: (file: File) => Promise<void>;
}

export const AppStateContext = createContext<AppStateContextValue | null>(null);

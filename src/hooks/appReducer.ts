import type { Analysis } from '../core/types.js';

export interface AppState {
  screen: 'input' | 'results';
  text: string;
  analysis: Analysis | null;
  aiState: 'idle' | 'running' | 'done';
  error: string | null;
  aiNotice: string | null;
}

export type AppAction =
  | { type: 'set-text'; text: string }
  | { type: 'clear' }
  | { type: 'review'; analysis: Analysis }
  | { type: 'back' }
  | { type: 'start-over' }
  | { type: 'error'; message: string }
  | { type: 'ai-running' }
  | { type: 'ai-settle'; analysis: Analysis; notice: string }
  | { type: 'open-session'; text: string; analysis: Analysis };

export const initialAppState: AppState = {
  screen: 'input',
  text: '',
  analysis: null,
  aiState: 'idle',
  error: null,
  aiNotice: null,
};

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'set-text':
      return { ...state, text: action.text, error: null };
    case 'clear':
      return { ...state, text: '', analysis: null, error: null };
    case 'review':
      return { ...state, screen: 'results', analysis: action.analysis, error: null };
    case 'back':
      return { ...state, screen: 'input', error: null };
    case 'start-over':
      return { ...initialAppState };
    case 'error':
      return { ...state, error: action.message };
    case 'ai-running':
      return { ...state, aiState: 'running', aiNotice: null };
    case 'ai-settle':
      return { ...state, aiState: 'done', analysis: action.analysis, aiNotice: action.notice };
    case 'open-session':
      return { ...state, screen: 'results', text: action.text, analysis: action.analysis, aiState: 'done', aiNotice: null, error: null };
  }
}

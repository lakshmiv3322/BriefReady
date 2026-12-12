import type { Analysis } from '../core/types.js';

export interface AppState {
  screen: 'input' | 'results';
  text: string;
  analysis: Analysis | null;
  aiState: 'idle' | 'running' | 'done';
  error: string | null;
}

export type AppAction =
  | { type: 'set-text'; text: string }
  | { type: 'clear' }
  | { type: 'review'; analysis: Analysis }
  | { type: 'back' }
  | { type: 'start-over' }
  | { type: 'error'; message: string };

export const initialAppState: AppState = {
  screen: 'input',
  text: '',
  analysis: null,
  aiState: 'idle',
  error: null,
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
  }
}

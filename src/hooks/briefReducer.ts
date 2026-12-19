import type { Brief, ChecklistItem, SectionKey } from '../core/brief.js';
import { TBC } from '../core/constants.js';

export interface BriefEditorState {
  brief: Brief;
  checklist: ChecklistItem[];
  originalBrief: Brief;
  originalChecklist: ChecklistItem[];
  edited: boolean;
}

export type BriefAction =
  | { type: 'edit-item'; sectionKey: SectionKey; itemId: string; text: string }
  | { type: 'add-item'; sectionKey: SectionKey }
  | { type: 'remove-item'; sectionKey: SectionKey; itemId: string }
  | { type: 'reset-item'; sectionKey: SectionKey; itemId: string }
  | { type: 'reset-all' }
  | { type: 'toggle-checklist'; itemId: string }
  | { type: 'edit-checklist'; itemId: string; text: string }
  | { type: 'add-checklist'; kind: 'deliverable' | 'client' | 'confirm' }
  | { type: 'remove-checklist'; itemId: string };

export function createBriefEditorState(brief: Brief, checklist: ChecklistItem[]): BriefEditorState {
  return {
    brief: structuredClone(brief),
    checklist: structuredClone(checklist),
    originalBrief: structuredClone(brief),
    originalChecklist: structuredClone(checklist),
    edited: false,
  };
}

export function briefReducer(state: BriefEditorState, action: BriefAction): BriefEditorState {
  if (action.type === 'reset-all') {
    return {
      ...state,
      brief: structuredClone(state.originalBrief),
      checklist: structuredClone(state.originalChecklist),
      edited: false,
    };
  }

  if (action.type === 'edit-item') {
    let changed = false;
    const brief: Brief = {
      sections: state.brief.sections.map((section) => {
        if (section.key !== action.sectionKey) return section;
        return {
          ...section,
          items: section.items.map((item) => {
            if (item.id !== action.itemId) return item;
            changed = true;
            const normalText = action.text.trim();
            const isTbc = item.tbc && normalText !== '' && normalText !== TBC;
            return {
              ...item,
              text: action.text,
              tbc: isTbc ? false : item.tbc,
              evidence: isTbc ? [] : item.evidence,
            };
          }),
        };
      }),
    };
    return changed ? { ...state, brief, edited: true } : state;
  }

  if (action.type === 'add-item') {
    const brief: Brief = {
      sections: state.brief.sections.map((section) =>
        section.key === action.sectionKey
          ? {
              ...section,
              items: [
                ...section.items.filter((item) => item.text !== TBC),
                {
                  id: `${action.sectionKey}-added-${crypto.randomUUID()}`,
                  text: '',
                  evidence: [],
                  tbc: false,
                },
              ],
            }
          : section,
      ),
    };
    return { ...state, brief, edited: true };
  }

  if (action.type === 'remove-item') {
    const brief: Brief = {
      sections: state.brief.sections.map((section) =>
        section.key === action.sectionKey
          ? {
              ...section,
              items: section.items.filter((item) => item.id !== action.itemId),
            }
          : section,
      ),
    };
    return { ...state, brief, edited: true };
  }

  if (action.type === 'reset-item') {
    const originalItem = state.originalBrief.sections
      .find((section) => section.key === action.sectionKey)
      ?.items.find((item) => item.id === action.itemId);
    if (!originalItem) return state;
    return {
      ...state,
      edited: true,
      brief: {
        sections: state.brief.sections.map((section) =>
          section.key === action.sectionKey
            ? {
                ...section,
                items: section.items.map((item) =>
                  item.id === action.itemId ? structuredClone(originalItem) : item,
                ),
              }
            : section,
        ),
      },
    };
  }

  if (action.type === 'toggle-checklist') {
    return {
      ...state,
      edited: true,
      checklist: state.checklist.map((item) =>
        item.kind === 'confirm' && item.id === action.itemId
          ? item
          : item.id === action.itemId
            ? { ...item, checked: !item.checked }
            : item,
      ),
    };
  }

  if (action.type === 'edit-checklist') {
    return {
      ...state,
      edited: true,
      checklist: state.checklist.map((item) =>
        item.id === action.itemId ? { ...item, text: action.text } : item,
      ),
    };
  }

  if (action.type === 'add-checklist') {
    return {
      ...state,
      edited: true,
      checklist: [
        ...state.checklist,
        {
          id: `checklist-added-${crypto.randomUUID()}`,
          text: '',
          checked: false,
          kind: action.kind,
          evidence: [],
        },
      ],
    };
  }

  return {
    ...state,
    edited: true,
    checklist: state.checklist.filter((item) => item.id !== action.itemId),
  };
}

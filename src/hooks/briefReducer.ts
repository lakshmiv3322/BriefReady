import type { Brief, ChecklistItem, SectionKey } from '../core/brief.js';
import { TBC } from '../core/constants.js';

export interface BriefEditorState {
  brief: Brief;
  checklist: ChecklistItem[];
  originalBrief: Brief;
  originalChecklist: ChecklistItem[];
  edited: boolean;
  removedBriefItemIds: string[];
  removedChecklistItemIds: string[];
}

export type BriefAction =
  | { type: 'replace-generated'; brief: Brief; checklist: ChecklistItem[] }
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
    removedBriefItemIds: [],
    removedChecklistItemIds: [],
  };
}

export function briefReducer(state: BriefEditorState, action: BriefAction): BriefEditorState {
  if (action.type === 'replace-generated') {
    const removedBriefIds = new Set(state.removedBriefItemIds);
    const removedChecklistIds = new Set(state.removedChecklistItemIds);
    const preserveBrief = (next: Brief): Brief => ({
      sections: next.sections.map((section) => {
        const workingSection = state.brief.sections.find((candidate) => candidate.key === section.key);
        const originalSection = state.originalBrief.sections.find((candidate) => candidate.key === section.key);
        const items = section.items
          .filter((item) => !removedBriefIds.has(item.id))
          .map((item) => {
            const previous = workingSection?.items.find((candidate) => candidate.id === item.id);
            return previous?.userEdited
              ? {
                  ...item,
                  text: previous.text,
                  userEdited: true,
                  evidence: [],
                  tbc: previous.tbc,
                }
              : item;
          });
        const addedItems = (workingSection?.items ?? [])
          .filter((item) =>
            !originalSection?.items.some((original) => original.id === item.id) &&
            !section.items.some((generated) => generated.id === item.id) &&
            !removedBriefIds.has(item.id),
          );
        return { ...section, items: [...items, ...addedItems] };
      }),
    });
    const preserveChecklist = (next: ChecklistItem[]): ChecklistItem[] => {
      const items = next
        .filter((item) => !removedChecklistIds.has(item.id))
        .map((item) => {
          const previous = state.checklist.find((candidate) => candidate.id === item.id);
          const original = state.originalChecklist.find((candidate) => candidate.id === item.id);
          if (!previous || !original) return item;
          if (previous.userEdited) {
            return {
              ...item,
              text: previous.text,
              userEdited: true,
              evidence: [],
              checked: previous.checked,
            };
          }
          return previous.checked !== original.checked
            ? {
                ...item,
                checked: previous.checked,
              }
            : item;
        });
      const addedItems = state.checklist.filter((item) =>
        !state.originalChecklist.some((original) => original.id === item.id) &&
        !next.some((generated) => generated.id === item.id) &&
        !removedChecklistIds.has(item.id),
      );
      return [...items, ...addedItems];
    };
    return {
      ...state,
      brief: preserveBrief(action.brief),
      checklist: preserveChecklist(action.checklist),
      originalBrief: structuredClone(action.brief),
      originalChecklist: structuredClone(action.checklist),
      edited: state.edited,
    };
  }
  if (action.type === 'reset-all') {
    return {
      ...state,
      brief: structuredClone(state.originalBrief),
      checklist: structuredClone(state.originalChecklist),
      edited: false,
      removedBriefItemIds: [],
      removedChecklistItemIds: [],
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
            const original = state.originalBrief.sections
              .find((candidate) => candidate.key === section.key)
              ?.items.find((candidate) => candidate.id === item.id);
            const matchesGenerated = original?.text === action.text;
            return {
              ...item,
              text: action.text,
              tbc: isTbc ? false : item.tbc,
              evidence: matchesGenerated ? original?.evidence ?? [] : [],
              userEdited: matchesGenerated ? original?.userEdited : true,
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
                  userEdited: true,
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
    const isGeneratedItem = state.originalBrief.sections.some((section) =>
      section.items.some((item) => item.id === action.itemId),
    );
    return {
      ...state,
      brief,
      edited: true,
      removedBriefItemIds: isGeneratedItem
        ? [...new Set([...state.removedBriefItemIds, action.itemId])]
        : state.removedBriefItemIds,
    };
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
    const checklist = state.checklist.map((item) => {
      if (item.id !== action.itemId) return item;
      const original = state.originalChecklist.find((candidate) => candidate.id === item.id);
      const matchesGenerated = original?.text === action.text;
      return {
        ...item,
        text: action.text,
        evidence: matchesGenerated ? original?.evidence ?? [] : [],
        userEdited: matchesGenerated ? original?.userEdited : true,
      };
    });
    return {
      ...state,
      edited: true,
      checklist,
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
          userEdited: true,
        },
      ],
    };
  }

  const isGeneratedItem = state.originalChecklist.some((item) => item.id === action.itemId);
  return {
    ...state,
    edited: true,
    checklist: state.checklist.filter((item) => item.id !== action.itemId),
    removedChecklistItemIds: isGeneratedItem
      ? [...new Set([...state.removedChecklistItemIds, action.itemId])]
      : state.removedChecklistItemIds,
  };
}

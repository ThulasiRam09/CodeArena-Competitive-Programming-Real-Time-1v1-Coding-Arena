import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface CodeFontOption {
  id: string;
  label: string;
  cssFamily: string;
}

export const CODE_FONT_OPTIONS: CodeFontOption[] = [
  { id: 'jetbrains', label: 'JetBrains Mono', cssFamily: "'JetBrains Mono', ui-monospace, monospace" },
  { id: 'fira', label: 'Fira Code', cssFamily: "'Fira Code', ui-monospace, monospace" },
  { id: 'source', label: 'Source Code Pro', cssFamily: "'Source Code Pro', ui-monospace, monospace" },
  { id: 'ibm', label: 'IBM Plex Mono', cssFamily: "'IBM Plex Mono', ui-monospace, monospace" },
  { id: 'inconsolata', label: 'Inconsolata', cssFamily: "'Inconsolata', ui-monospace, monospace" },
];

interface EditorPrefsState {
  fontId: string;
  fontSize: number;
  wordWrap: boolean;
  setFontId: (fontId: string) => void;
  setFontSize: (fontSize: number) => void;
  setWordWrap: (wordWrap: boolean) => void;
}

export const useEditorPrefsStore = create<EditorPrefsState>()(
  persist(
    (set) => ({
      fontId: 'jetbrains',
      fontSize: 13,
      wordWrap: false,
      setFontId: (fontId) => set({ fontId }),
      setFontSize: (fontSize) => set({ fontSize: Math.max(11, Math.min(20, fontSize)) }),
      setWordWrap: (wordWrap) => set({ wordWrap }),
    }),
    { name: 'codearena-editor-prefs' },
  ),
);

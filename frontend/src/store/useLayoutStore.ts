import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type MaximizedPanel = null | 'problem' | 'editor' | 'console';
export type NavLayout = 'sidebar' | 'topbar';

export const DEFAULT_LAYOUT = {
  sidebarCollapsed: false,
  navLayout: 'sidebar' as NavLayout,
  statementCollapsed: false,
  consoleCollapsed: false,
  maximizedPanel: null as MaximizedPanel,
  leftPct: 42,
  editorPct: 64,
};

interface LayoutState {
  sidebarCollapsed: boolean;
  navLayout: NavLayout;
  statementCollapsed: boolean;
  consoleCollapsed: boolean;
  maximizedPanel: MaximizedPanel;
  leftPct: number;
  editorPct: number;
  toggleSidebar: () => void;
  toggleNavLayout: () => void;
  setNavLayout: (layout: NavLayout) => void;
  toggleStatement: () => void;
  toggleConsole: () => void;
  setConsoleCollapsed: (collapsed: boolean) => void;
  setMaximizedPanel: (panel: MaximizedPanel) => void;
  setLeftPct: (pct: number) => void;
  setEditorPct: (pct: number) => void;
  resetLayout: () => void;
}

export const useLayoutStore = create<LayoutState>()(
  persist(
    (set) => ({
      ...DEFAULT_LAYOUT,
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      toggleNavLayout: () =>
        set((s) => ({ navLayout: s.navLayout === 'sidebar' ? 'topbar' : 'sidebar' })),
      setNavLayout: (navLayout) => set({ navLayout }),
      toggleStatement: () =>
        set((s) => ({
          statementCollapsed: !s.statementCollapsed,
          maximizedPanel: s.maximizedPanel === 'problem' ? null : s.maximizedPanel,
        })),
      toggleConsole: () =>
        set((s) => ({
          consoleCollapsed: !s.consoleCollapsed,
          maximizedPanel: s.maximizedPanel === 'console' ? null : s.maximizedPanel,
        })),
      setConsoleCollapsed: (consoleCollapsed) => set({ consoleCollapsed }),
      setMaximizedPanel: (panel) =>
        set((s) => ({
          maximizedPanel: s.maximizedPanel === panel ? null : panel,
          ...(panel === 'problem' ? { statementCollapsed: false } : {}),
          ...(panel === 'console' ? { consoleCollapsed: false } : {}),
        })),
      setLeftPct: (pct) => set({ leftPct: Math.max(22, Math.min(68, Math.round(pct * 10) / 10)) }),
      setEditorPct: (pct) => set({ editorPct: Math.max(22, Math.min(84, Math.round(pct * 10) / 10)) }),
      resetLayout: () => set({ ...DEFAULT_LAYOUT }),
    }),
    { name: 'codearena-layout-v3' },
  ),
);

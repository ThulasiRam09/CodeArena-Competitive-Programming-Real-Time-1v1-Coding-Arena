import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import Editor, { type BeforeMount, type Monaco } from '@monaco-editor/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlignLeft,
  ArrowLeft,
  Bookmark,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  LayoutGrid,
  ListChecks,
  Lock,
  Maximize2,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  RotateCcw,
  Save,
  Search,
  Send,
  Terminal,
  ThumbsDown,
  ThumbsUp,
  Type,
  WrapText,
} from 'lucide-react';
import { apiRequest, ApiError } from '../services/api';
import type {
  Discussion,
  ProblemDetail,
  SubmissionExecutionResponse,
  SubmissionSummary,
} from '../types/domain';
import { SUPPORTED_LANGUAGES } from '../utils/starterTemplates';
import { useAuthStore } from '../store/useAuthStore';
import { useThemeStore } from '../store/useThemeStore';
import { CODE_FONT_OPTIONS, useEditorPrefsStore } from '../store/useEditorPrefsStore';
import { DEFAULT_LAYOUT, useLayoutStore } from '../store/useLayoutStore';
import { DifficultyBadge } from '../components/ui/DifficultyBadge';
import { ErrorBanner, LoadingSkeleton } from '../components/ui/StateViews';
import { ResizeHandle } from '../components/ui/ResizeHandle';
import { ExecutionResultsPanel, type ExecutionMode } from '../components/ExecutionResultsPanel';
import { SubmissionInspectorModal } from '../components/SubmissionInspectorModal';

type MonacoEditorInstance = Parameters<NonNullable<Parameters<typeof Editor>[0]['onMount']>>[0];

const handleEditorBeforeMount: BeforeMount = (monaco) => {
  // Always dark Obsidian Gold editor surface in BOTH themes
  monaco.editor.defineTheme('codearena-obsidian-gold', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'comment', foreground: '858078', fontStyle: 'italic' },
      { token: 'keyword', foreground: 'D6B875', fontStyle: 'bold' },
      { token: 'string', foreground: 'F0D99A' },
      { token: 'number', foreground: 'F5F1E8' },
      { token: 'type', foreground: 'B89B5E' },
      { token: 'identifier', foreground: 'F5F1E8' },
    ],
    colors: {
      'editor.background': '#0C0C0D',
      'editor.foreground': '#F5F1E8',
      'editor.lineHighlightBackground': '#1B1B1D',
      'editorCursor.foreground': '#D6B875',
      'editor.selectionBackground': '#35332E',
      'editorLineNumber.foreground': '#858078',
      'editorLineNumber.activeForeground': '#D6B875',
    },
  });
};

function getStarterForLanguage(lang: string, starterCodeJson?: string | null): string {
  if (starterCodeJson) {
    try {
      const map = JSON.parse(starterCodeJson) as Record<string, string>;
      if (typeof map[lang] === 'string' && map[lang].trim().length > 0) {
        return map[lang];
      }
    } catch {
      // Fallback to default empty starter template.
    }
  }
  return SUPPORTED_LANGUAGES.find((l) => l.id === lang)?.template ?? SUPPORTED_LANGUAGES[0].template;
}

export function ProblemDetailPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const contestId = searchParams.get('contestId');
  const matchId = searchParams.get('matchId');

  const user = useAuthStore((s) => s.user);
  const mode = useThemeStore((s) => s.mode);
  void mode;
  const { fontId, fontSize, wordWrap, setFontId, setFontSize, setWordWrap } = useEditorPrefsStore();
  const {
    statementCollapsed,
    consoleCollapsed,
    maximizedPanel,
    leftPct,
    editorPct,
    toggleStatement,
    toggleConsole,
    setConsoleCollapsed,
    setMaximizedPanel,
    setLeftPct,
    setEditorPct,
    resetLayout,
  } = useLayoutStore();
  const queryClient = useQueryClient();

  const [leftTab, setLeftTab] = useState<'statement' | 'hints' | 'editorial' | 'discuss' | 'notes' | 'submissions'>('statement');
  const [bottomTab, setBottomTab] = useState<'tests' | 'custom' | 'output'>('tests');
  const [mobilePane, setMobilePane] = useState<'problem' | 'code' | 'console'>('code');
  const [revealedHints, setRevealedHints] = useState<number[]>([]);
  const [editorialRevealed, setEditorialRevealed] = useState(false);
  const [fullScreenEditor, setFullScreenEditor] = useState(false);

  const [language, setLanguage] = useState<string>(
    SUPPORTED_LANGUAGES.some((l) => l.id === user?.preferredLanguage) ? user!.preferredLanguage : 'java',
  );
  const [code, setCode] = useState<string>(() => getStarterForLanguage(language));
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [customInput, setCustomInput] = useState('');
  const [customExpected, setCustomExpected] = useState('');
  const [customInputEcho, setCustomInputEcho] = useState('');
  const [result, setResult] = useState<SubmissionExecutionResponse | null>(null);
  const [lastMode, setLastMode] = useState<ExecutionMode>(null);
  const [execError, setExecError] = useState('');
  const [inspectId, setInspectId] = useState<string | null>(null);

  const [noteContent, setNoteContent] = useState('');
  const [noteSavedAt, setNoteSavedAt] = useState<string | null>(null);
  const [discussTitle, setDiscussTitle] = useState('');
  const [discussBody, setDiscussBody] = useState('');
  const [discussError, setDiscussError] = useState('');

  const hSplitRef = useRef<HTMLDivElement>(null);
  const vSplitRef = useRef<HTMLDivElement>(null);
  const monacoRef = useRef<Monaco | null>(null);
  const editorRef = useRef<MonacoEditorInstance | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const userTypedRef = useRef(false);
  const userScope = user?.id ?? 'guest';
  const draftKey = `codearena-draft-v3:${userScope}:${slug}:${language}`;

  const remeasureEditorFonts = useCallback((fontLabel: string, size: number) => {
    const monaco = monacoRef.current;
    if (!monaco || typeof document === 'undefined') return;
    const load = document.fonts?.load(`${size}px "${fontLabel}"`) ?? Promise.resolve();
    const ready = document.fonts?.ready ?? Promise.resolve();
    Promise.allSettled([load, ready]).then(() => monaco.editor.remeasureFonts());
  }, []);

  const { data: problem, isLoading, isError, refetch } = useQuery({
    queryKey: ['problem', slug, userScope],
    queryFn: () => apiRequest<ProblemDetail>(`/problems/${slug}`),
    enabled: Boolean(slug),
  });

  const historyQ = useQuery({
    queryKey: ['problem-submissions', problem?.id, userScope],
    queryFn: () => apiRequest<SubmissionSummary[]>(`/submissions/problem/${problem!.id}`),
    enabled: Boolean(user && problem?.id && leftTab === 'submissions'),
  });

  const discussQ = useQuery({
    queryKey: ['problem-discussions', problem?.id],
    queryFn: () => apiRequest<Discussion[]>(`/discussions?problemId=${problem!.id}`),
    enabled: Boolean(problem?.id && leftTab === 'discuss'),
  });

  useEffect(() => {
    if (!user || !problem?.id || leftTab !== 'notes') return;
    apiRequest<{ content: string; updatedAt: string | null }>(`/problems/${problem.id}/note`)
      .then((res) => {
        setNoteContent(res.content ?? '');
        setNoteSavedAt(res.updatedAt);
      })
      .catch(() => {});
  }, [user, problem?.id, leftTab]);

  useEffect(() => {
    setResult(null);
    setExecError('');
    setLastMode(null);
    setCustomInput('');
    setCustomExpected('');
    setCustomInputEcho('');
    setRevealedHints([]);
    setEditorialRevealed(false);
    setNoteContent('');
    setNoteSavedAt(null);
  }, [userScope, slug]);

  useEffect(() => {
    let cancelled = false;
    userTypedRef.current = false;
    const localDraft = localStorage.getItem(draftKey);
    setCode(localDraft ?? getStarterForLanguage(language, problem?.starterCodeJson));
    setSaveState(localDraft ? 'saved' : 'idle');

    if (user && slug) {
      apiRequest<{ sourceCode?: string }>(`/drafts/${encodeURIComponent(slug)}/${encodeURIComponent(language)}`)
        .then((res) => {
          if (cancelled || userTypedRef.current) return;
          if (typeof res.sourceCode === 'string') {
            setCode(res.sourceCode);
            localStorage.setItem(draftKey, res.sourceCode);
            setSaveState('saved');
          }
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [draftKey, language, slug, user, problem?.starterCodeJson]);

  useEffect(() => {
    const chosen = CODE_FONT_OPTIONS.find((f) => f.id === fontId) ?? CODE_FONT_OPTIONS[0];
    remeasureEditorFonts(chosen.label, fontSize);
  }, [fontId, fontSize, remeasureEditorFonts]);

  // Warn before unloading while a draft save is still in flight.
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (saveState === 'saving') {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [saveState]);

  const flushDraftSave = useCallback((valueToSave: string) => {
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (slug) localStorage.setItem(draftKey, valueToSave);
    if (!user || !slug) {
      setSaveState('saved');
      return;
    }
    setSaveState('saving');
    apiRequest(`/drafts/${encodeURIComponent(slug)}/${encodeURIComponent(language)}`, {
      method: 'PUT',
      body: JSON.stringify({ sourceCode: valueToSave }),
    })
      .then(() => setSaveState('saved'))
      .catch(() => setSaveState('saved'));
  }, [draftKey, language, slug, user]);

  const handleHorizontalDrag = useCallback((clientX: number) => {
    const el = hSplitRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    setLeftPct(((clientX - rect.left) / rect.width) * 100);
  }, [setLeftPct]);

  const handleVerticalDrag = useCallback((_clientX: number, clientY: number) => {
    const el = vSplitRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.height <= 0) return;
    if (consoleCollapsed) setConsoleCollapsed(false);
    setEditorPct(((clientY - rect.top) / rect.height) * 100);
  }, [consoleCollapsed, setConsoleCollapsed, setEditorPct]);

  const handleCodeChange = (next: string | undefined) => {
    const val = next ?? '';
    userTypedRef.current = true;
    setCode(val);
    if (slug) localStorage.setItem(draftKey, val);
    if (user && slug) {
      setSaveState('saving');
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      const targetSlug = slug;
      const targetLang = language;
      saveTimerRef.current = window.setTimeout(() => {
        apiRequest(`/drafts/${encodeURIComponent(targetSlug)}/${encodeURIComponent(targetLang)}`, {
          method: 'PUT',
          body: JSON.stringify({ sourceCode: val }),
        })
          .then(() => setSaveState('saved'))
          .catch(() => setSaveState('saved'));
      }, 650);
    } else {
      setSaveState('saved');
    }
  };

  const handleResetCode = () => {
    const starter = getStarterForLanguage(language, problem?.starterCodeJson);
    if (code !== starter && code.trim().length > 0) {
      const ok = window.confirm('Reset editor to the default starter template? Your current code will be replaced.');
      if (!ok) return;
    }
    handleCodeChange(starter);
  };

  const revealOutput = useCallback(() => {
    setBottomTab('output');
    setMobilePane('console');
    if (consoleCollapsed) setConsoleCollapsed(false);
    if (maximizedPanel === 'editor') setMaximizedPanel(null);
  }, [consoleCollapsed, maximizedPanel, setConsoleCollapsed, setMaximizedPanel]);

  const runVisibleMutation = useMutation({
    mutationFn: () =>
      apiRequest<SubmissionExecutionResponse>('/submissions/run', {
        method: 'POST',
        body: JSON.stringify({ problemId: problem!.id, language, sourceCode: code }),
      }),
    onMutate: () => { setExecError(''); revealOutput(); },
    onSuccess: (res) => { setExecError(''); setResult(res); setLastMode('visible'); revealOutput(); },
    onError: (err) => { setExecError(err instanceof ApiError ? err.message : 'Execution failed.'); revealOutput(); },
  });

  const runCustomMutation = useMutation({
    mutationFn: () => {
      const snapshot = customInput;
      setCustomInputEcho(snapshot);
      return apiRequest<SubmissionExecutionResponse>('/submissions/run', {
        method: 'POST',
        body: JSON.stringify({
          problemId: problem!.id,
          language,
          sourceCode: code,
          customInput: snapshot,
          customExpectedOutput: customExpected.trim() || undefined,
        }),
      });
    },
    onMutate: () => { setExecError(''); revealOutput(); },
    onSuccess: (res) => { setExecError(''); setResult(res); setLastMode('custom'); revealOutput(); },
    onError: (err) => { setExecError(err instanceof ApiError ? err.message : 'Custom input run failed.'); revealOutput(); },
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      if (contestId) {
        const res = await apiRequest<{ execution: SubmissionExecutionResponse }>(`/contests/${contestId}/submit`, {
          method: 'POST',
          body: JSON.stringify({ problemId: problem!.id, language, sourceCode: code }),
        });
        return res.execution;
      }
      if (matchId) {
        const res = await apiRequest<{ execution: SubmissionExecutionResponse }>(`/arena/matches/${matchId}/submit`, {
          method: 'POST',
          body: JSON.stringify({ problemId: problem!.id, language, sourceCode: code }),
        });
        return res.execution;
      }
      return apiRequest<SubmissionExecutionResponse>('/submissions/submit', {
        method: 'POST',
        body: JSON.stringify({ problemId: problem!.id, language, sourceCode: code }),
      });
    },
    onMutate: () => { setExecError(''); revealOutput(); },
    onSuccess: (res) => {
      setExecError('');
      setResult(res);
      setLastMode('submit');
      revealOutput();
      queryClient.invalidateQueries({ queryKey: ['problem', slug] });
      queryClient.invalidateQueries({ queryKey: ['problem-submissions', problem?.id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-metrics'] });
      queryClient.invalidateQueries({ queryKey: ['problems-progress'] });
      queryClient.invalidateQueries({ queryKey: ['arena-matches'] });
    },
    onError: (err) => { setExecError(err instanceof ApiError ? err.message : 'Submission failed.'); revealOutput(); },
  });

  const bookmarkMutation = useMutation({
    mutationFn: () => apiRequest<{ bookmarked: boolean }>(`/problems/${problem!.id}/bookmark`, { method: 'POST' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['problem', slug] }),
  });

  const revisionMutation = useMutation({
    mutationFn: () => apiRequest<{ inRevisionList: boolean }>(`/problems/${problem!.id}/revision`, { method: 'POST' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['problem', slug] }),
  });

  const reactionMutation = useMutation({
    mutationFn: (reaction: 'LIKE' | 'DISLIKE') =>
      apiRequest(`/problems/${problem!.id}/reaction`, {
        method: 'POST',
        body: JSON.stringify({ reaction }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['problem', slug] }),
  });

  const noteMutation = useMutation({
    mutationFn: () =>
      apiRequest<{ content: string; updatedAt: string }>(`/problems/${problem!.id}/note`, {
        method: 'PUT',
        body: JSON.stringify({ content: noteContent }),
      }),
    onSuccess: (res) => setNoteSavedAt(res.updatedAt),
  });

  const createDiscussionMutation = useMutation({
    mutationFn: () =>
      apiRequest<Discussion>('/discussions', {
        method: 'POST',
        body: JSON.stringify({
          title: discussTitle.trim(),
          body: discussBody.trim(),
          category: problem?.topics[0] ?? 'DSA',
          problemId: problem!.id,
        }),
      }),
    onSuccess: () => {
      setDiscussTitle('');
      setDiscussBody('');
      setDiscussError('');
      queryClient.invalidateQueries({ queryKey: ['problem-discussions', problem?.id] });
    },
    onError: (err) => setDiscussError(err instanceof ApiError ? err.message : 'Failed to post discussion.'),
  });

  // Keyboard shortcuts: Ctrl+Enter Run, Ctrl+Shift+Enter Submit, Ctrl+S Save Draft, Escape exit fullscreen
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && fullScreenEditor) {
        setFullScreenEditor(false);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        flushDraftSave(code);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && user && problem) {
        e.preventDefault();
        if (e.shiftKey) {
          if (!submitMutation.isPending) submitMutation.mutate();
        } else if (!runVisibleMutation.isPending) {
          runVisibleMutation.mutate();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullScreenEditor, code, user, problem, flushDraftSave, runVisibleMutation, submitMutation]);

  const handleFormatCode = () => {
    editorRef.current?.getAction('editor.action.formatDocument')?.run();
  };

  const handleFindReplace = () => {
    editorRef.current?.getAction('actions.find')?.run();
  };

  const handlePostDiscussion = (e: FormEvent) => {
    e.preventDefault();
    if (discussTitle.trim().length < 5 || discussBody.trim().length < 10) {
      setDiscussError('Title needs 5+ characters and body needs 10+ characters.');
      return;
    }
    createDiscussionMutation.mutate();
  };

  if (isLoading) return <LoadingSkeleton rows={8} />;
  if (isError || !problem) {
    return <ErrorBanner message="Could not load problem details." onRetry={() => refetch()} />;
  }

  const activeFont = CODE_FONT_OPTIONS.find((f) => f.id === fontId) ?? CODE_FONT_OPTIONS[0];
  const isBusy = runVisibleMutation.isPending || runCustomMutation.isPending || submitMutation.isPending;
  const runningLabel = submitMutation.isPending
    ? 'Judging against public & hidden test cases...'
    : runCustomMutation.isPending
      ? 'Running your code with custom input...'
      : 'Running your code against sample tests...';

  const showProblem = !fullScreenEditor && maximizedPanel !== 'editor' && maximizedPanel !== 'console' && !statementCollapsed;
  const showRightSplit = fullScreenEditor || maximizedPanel !== 'problem';
  const showEditor = fullScreenEditor || maximizedPanel !== 'console';
  const showConsole = !fullScreenEditor && maximizedPanel !== 'editor';

  return (
    <div className="flex min-h-0 min-w-0 flex-col gap-2 lg:h-full lg:overflow-hidden">
      {/* Context Banner for Contest / Arena */}
      {(contestId || matchId) && (
        <div className="flex shrink-0 items-center justify-between rounded-lg border border-neonRose/40 bg-neonRose-dim px-3.5 py-1.5 text-xs">
          <span className="font-mono font-semibold text-neonRose">
            {contestId ? 'CONTEST MODE — Submissions score live on the contest leaderboard' : 'ARENA ROOM MODE — Submissions update the live room scoreboard'}
          </span>
          <Link to={contestId ? '/contests' : '/arena'} className="font-mono underline text-softWhite">
            Back to {contestId ? 'Contests' : 'Arena'}
          </Link>
        </div>
      )}

      {/* Compact IDE Header Bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <Link to="/problems" className="btn-secondary px-2.5 py-1.5 text-xs">
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            Problems
          </Link>
          <div className="inline-flex overflow-hidden rounded-lg border border-edge-strong bg-deep">
            <Link
              to={problem.prevSlug ? `/problems/${problem.prevSlug}` : '#'}
              aria-disabled={!problem.prevSlug}
              title="Previous Problem"
              className={`px-2 py-1.5 text-mutedGrey hover:bg-obsidian hover:text-cerulean-electric ${!problem.prevSlug ? 'pointer-events-none opacity-35' : ''}`}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Link>
            <Link
              to={problem.nextSlug ? `/problems/${problem.nextSlug}` : '#'}
              aria-disabled={!problem.nextSlug}
              title="Next Problem"
              className={`border-l border-edge px-2 py-1.5 text-mutedGrey hover:bg-obsidian hover:text-cerulean-electric ${!problem.nextSlug ? 'pointer-events-none opacity-35' : ''}`}
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <button
            type="button"
            onClick={toggleStatement}
            className="btn-secondary hidden px-2.5 py-1.5 text-xs lg:inline-flex"
            title={statementCollapsed ? 'Show Problem Panel' : 'Hide Problem Panel'}
          >
            {statementCollapsed ? (
              <PanelLeftOpen className="h-3.5 w-3.5 text-cerulean-electric" strokeWidth={1.75} />
            ) : (
              <PanelLeftClose className="h-3.5 w-3.5 text-cerulean-electric" strokeWidth={1.75} />
            )}
          </button>
          <span className="rounded-md border border-cerulean/40 bg-cerulean-dim px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-cerulean-electric">
            #{problem.problemNumber}
          </span>
          <h1 className="truncate font-display text-base font-bold text-softWhite sm:text-lg">
            {problem.title}
          </h1>
          <DifficultyBadge difficulty={problem.difficulty} />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Like / Dislike / Bookmark / Revision */}
          <button
            type="button"
            disabled={!user}
            onClick={() => reactionMutation.mutate('LIKE')}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-mono text-xs ${
              problem.userReaction === 'LIKE'
                ? 'border-cerulean-electric bg-cerulean-dim text-cerulean-electric'
                : 'border-edge-strong bg-deep text-mutedGrey hover:text-softWhite'
            } disabled:opacity-40`}
          >
            <ThumbsUp className="h-3.5 w-3.5" />
            {problem.likesCount}
          </button>
          <button
            type="button"
            disabled={!user}
            onClick={() => reactionMutation.mutate('DISLIKE')}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-mono text-xs ${
              problem.userReaction === 'DISLIKE'
                ? 'border-neonRose bg-neonRose-dim text-neonRose'
                : 'border-edge-strong bg-deep text-mutedGrey hover:text-softWhite'
            } disabled:opacity-40`}
          >
            <ThumbsDown className="h-3.5 w-3.5" />
            {problem.dislikesCount}
          </button>
          <button
            type="button"
            disabled={!user}
            onClick={() => revisionMutation.mutate()}
            title="Toggle Revision List"
            className={`rounded-lg border p-1.5 ${
              problem.inRevisionList
                ? 'border-cerulean-electric bg-cerulean-dim text-cerulean-electric'
                : 'border-edge-strong bg-deep text-mutedGrey hover:text-cerulean-electric'
            } disabled:opacity-40`}
          >
            <ListChecks className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={!user}
            onClick={() => bookmarkMutation.mutate()}
            title="Bookmark Problem"
            className={`rounded-lg border p-1.5 ${
              problem.bookmarked
                ? 'border-neonRose bg-neonRose-dim text-neonRose'
                : 'border-edge-strong bg-deep text-mutedGrey hover:text-neonRose'
            } disabled:opacity-40`}
          >
            <Bookmark className="h-3.5 w-3.5" fill={problem.bookmarked ? 'currentColor' : 'none'} />
          </button>
          <button
            type="button"
            onClick={resetLayout}
            title="Restore default panel layout"
            className="btn-secondary px-2 py-1.5 text-xs"
          >
            <LayoutGrid className="h-3.5 w-3.5 text-cerulean-electric" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Pane Switcher */}
      <div className="flex shrink-0 gap-1 rounded-lg border border-edge bg-deep p-1 lg:hidden">
        {([
          { id: 'problem', label: 'Problem' },
          { id: 'code', label: 'Code Editor' },
          { id: 'console', label: 'Output / Tests' },
        ] as const).map((pane) => (
          <button
            key={pane.id}
            type="button"
            onClick={() => setMobilePane(pane.id)}
            className={`flex-1 rounded-md px-2 py-1.5 text-xs font-semibold ${
              mobilePane === pane.id ? 'bg-cerulean-dim text-cerulean-electric' : 'text-mutedGrey'
            }`}
          >
            {pane.label}
          </button>
        ))}
      </div>

      {/* Horizontal Split */}
      <div
        ref={hSplitRef}
        className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 lg:flex-row lg:gap-0 lg:overflow-hidden"
      >
        {/* LEFT PANEL */}
        {showProblem && (
          <section
            className={`surface-card min-h-0 min-w-0 flex-col overflow-hidden ${
              mobilePane === 'problem' ? 'flex' : 'hidden lg:flex'
            } ${maximizedPanel === 'problem' ? 'lg:w-full lg:flex-1' : 'lg:shrink-0'}`}
            style={maximizedPanel === 'problem' ? undefined : { flexBasis: `${leftPct}%` }}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-edge bg-jet px-1">
              <div className="no-scrollbar flex min-w-0 overflow-x-auto">
                {([
                  { id: 'statement', label: 'Description' },
                  { id: 'hints', label: 'Hints' },
                  { id: 'editorial', label: 'Editorial' },
                  { id: 'discuss', label: 'Discuss' },
                  { id: 'notes', label: 'Notes' },
                  { id: 'submissions', label: 'History' },
                ] as const).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setLeftTab(t.id)}
                    className={`shrink-0 whitespace-nowrap border-b-2 px-2.5 py-2.5 text-xs font-semibold ${
                      leftTab === t.id
                        ? 'border-cerulean-electric text-cerulean-electric'
                        : 'border-transparent text-mutedGrey hover:text-softWhite'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="hidden items-center gap-0.5 pr-1 lg:flex">
                <button
                  type="button"
                  onClick={() => setMaximizedPanel('problem')}
                  className="rounded p-1.5 text-mutedGrey hover:bg-obsidian hover:text-cerulean-electric"
                >
                  {maximizedPanel === 'problem' ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 text-sm leading-relaxed">
              {leftTab === 'statement' && (
                <>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {problem.topics.map((topic) => (
                      <Link
                        key={topic}
                        to={`/problems?topic=${encodeURIComponent(topic)}`}
                        className="rounded-md border border-edge-strong bg-jet px-2.5 py-0.5 font-mono text-[10px] font-medium text-cerulean-electric hover:border-cerulean-electric hover:bg-cerulean-dim"
                      >
                        {topic}
                      </Link>
                    ))}
                    <span className="ml-auto font-mono text-[11px] tabular-nums text-mutedGrey">
                      {problem.timeLimitMs}ms · {problem.memoryLimitMb}MB · {problem.acceptanceRate}% AC
                    </span>
                  </div>
                  <p className="whitespace-pre-line text-softWhite">{problem.description}</p>
                  <div className="space-y-1">
                    <h3 className="font-mono text-[11px] font-bold uppercase tracking-widest text-mutedGrey">Input Format</h3>
                    <p className="text-softWhite">{problem.inputFormat}</p>
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-mono text-[11px] font-bold uppercase tracking-widest text-mutedGrey">Output Format</h3>
                    <p className="text-softWhite">{problem.outputFormat}</p>
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-mono text-[11px] font-bold uppercase tracking-widest text-mutedGrey">Constraints</h3>
                    <p className="rounded-lg border border-edge bg-jet p-3 font-mono text-xs text-cerulean-electric">
                      {problem.constraints}
                    </p>
                  </div>
                  <div className="space-y-3 border-t border-edge pt-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-mono text-[11px] font-bold uppercase tracking-widest text-mutedGrey">
                        Examples ({problem.sampleTestCases.length} visible)
                      </h3>
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-mutedGrey">
                        <Lock className="h-3 w-3" />
                        {problem.hiddenTestCount} hidden
                      </span>
                    </div>
                    {problem.sampleTestCases.map((tc, idx) => (
                      <div key={tc.id} className="rounded-lg border border-edge bg-jet p-3.5">
                        <div className="mb-1.5 font-mono text-[11px] font-semibold text-cerulean-electric">
                          Example {idx + 1}
                        </div>
                        <div className="space-y-1 font-mono text-xs">
                          <div>
                            <span className="text-mutedGrey">Input:</span>
                            <pre className="mt-0.5 overflow-x-auto whitespace-pre-wrap text-softWhite">{tc.input}</pre>
                          </div>
                          <div>
                            <span className="text-mutedGrey">Output:</span>{' '}
                            <span className="font-semibold text-softWhite">{tc.expectedOutput}</span>
                          </div>
                          {tc.explanation && (
                            <div className="pt-1 font-sans text-xs text-mutedGrey">{tc.explanation}</div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {problem.relatedProblems && problem.relatedProblems.length > 0 && (
                    <div className="space-y-2 border-t border-edge pt-4">
                      <h3 className="font-mono text-[11px] font-bold uppercase tracking-widest text-mutedGrey">
                        Related Problems
                      </h3>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {problem.relatedProblems.map((rp) => (
                          <Link
                            key={rp.slug}
                            to={`/problems/${rp.slug}`}
                            className="flex items-center justify-between rounded-lg border border-edge bg-jet px-3 py-2 text-xs hover:border-cerulean-electric"
                          >
                            <span className="truncate font-semibold text-softWhite">
                              #{rp.problemNumber} {rp.title}
                            </span>
                            <DifficultyBadge difficulty={rp.difficulty} />
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              {leftTab === 'hints' && (
                <div className="space-y-2.5">
                  {problem.hints.length === 0 ? (
                    <p className="text-mutedGrey">No hints published for this problem yet.</p>
                  ) : (
                    problem.hints.map((hint, idx) => {
                      const open = revealedHints.includes(idx);
                      return (
                        <div key={idx} className="overflow-hidden rounded-lg border border-edge bg-jet">
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedHints((prev) =>
                                prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx],
                              )
                            }
                            className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-semibold text-softWhite hover:bg-obsidian"
                          >
                            <span>Hint {idx + 1}</span>
                            <span className="font-mono text-[10px] text-cerulean-electric">
                              {open ? 'Hide' : 'Reveal'}
                            </span>
                          </button>
                          {open && (
                            <div className="border-t border-edge bg-cerulean-dim px-3.5 py-3 text-sm text-softWhite">
                              {hint}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {leftTab === 'editorial' && (
                !editorialRevealed ? (
                  <div className="rounded-xl border border-edge bg-jet p-6 text-center">
                    <Lock className="mx-auto h-8 w-8 text-cerulean-electric" />
                    <h3 className="mt-3 font-display text-base font-bold text-softWhite">Editorial Hidden</h3>
                    <p className="mt-1 text-xs text-mutedGrey">
                      Try solving the problem independently first. Editorials are never revealed automatically.
                    </p>
                    <button
                      type="button"
                      onClick={() => setEditorialRevealed(true)}
                      className="btn-primary mt-4 px-4 py-2 text-xs"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Reveal Editorial
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-cerulean-electric">
                        Approach &amp; Complexity
                      </span>
                      <button
                        type="button"
                        onClick={() => setEditorialRevealed(false)}
                        className="font-mono text-[11px] text-mutedGrey hover:text-softWhite"
                      >
                        Hide
                      </button>
                    </div>
                    <div className="whitespace-pre-line rounded-lg border border-edge bg-jet p-4 text-sm text-softWhite">
                      {problem.editorial || 'Editorial walkthrough is not yet published for this problem.'}
                    </div>
                  </div>
                )
              )}

              {leftTab === 'discuss' && (
                <div className="space-y-4">
                  {user && (
                    <form onSubmit={handlePostDiscussion} className="space-y-2 rounded-lg border border-edge bg-jet p-3.5">
                      <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-mutedGrey">
                        Start a thread for this problem
                      </div>
                      {discussError && <p className="text-xs text-neonRose">{discussError}</p>}
                      <input
                        value={discussTitle}
                        onChange={(e) => setDiscussTitle(e.target.value)}
                        placeholder="Thread title..."
                        className="input-field py-1.5 text-xs"
                      />
                      <textarea
                        rows={2}
                        value={discussBody}
                        onChange={(e) => setDiscussBody(e.target.value)}
                        placeholder="Share approach notes or ask a question..."
                        className="input-field py-1.5 text-xs"
                      />
                      <div className="flex justify-end">
                        <button type="submit" disabled={createDiscussionMutation.isPending} className="btn-primary px-3 py-1 text-xs">
                          Post
                        </button>
                      </div>
                    </form>
                  )}
                  {(discussQ.data ?? []).length === 0 ? (
                    <p className="text-xs text-mutedGrey">No discussions for this problem yet.</p>
                  ) : (
                    (discussQ.data ?? []).map((d) => (
                      <div key={d.id} className="rounded-lg border border-edge bg-jet p-3.5">
                        <div className="flex items-center justify-between text-[11px] text-mutedGrey">
                          <span className="font-mono text-cerulean-electric">@{d.authorUsername}</span>
                          <span>{new Date(d.createdAt).toLocaleDateString()}</span>
                        </div>
                        <h4 className="mt-1 text-sm font-bold text-softWhite">{d.title}</h4>
                        <p className="mt-1 text-xs text-mutedGrey">{d.body}</p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {leftTab === 'notes' && (
                !user ? (
                  <p className="text-mutedGrey">Sign in to save private personal notes for this problem.</p>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-mutedGrey">
                        Personal Notes (Private)
                      </span>
                      {noteSavedAt && (
                        <span className="font-mono text-[10px] text-neonRose">
                          Saved {new Date(noteSavedAt).toLocaleTimeString()}
                        </span>
                      )}
                    </div>
                    <textarea
                      rows={12}
                      value={noteContent}
                      onChange={(e) => setNoteContent(e.target.value)}
                      placeholder="Write your key observations, edge cases, complexity notes, or mistakes to avoid..."
                      className="input-field font-mono text-xs"
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={noteMutation.isPending}
                        onClick={() => noteMutation.mutate()}
                        className="btn-primary px-4 py-1.5 text-xs"
                      >
                        <Save className="h-3.5 w-3.5" />
                        {noteMutation.isPending ? 'Saving...' : 'Save Note'}
                      </button>
                    </div>
                  </div>
                )
              )}

              {leftTab === 'submissions' && (
                !user ? (
                  <p className="text-mutedGrey">Sign in to view your official submission history.</p>
                ) : historyQ.isLoading ? (
                  <LoadingSkeleton rows={3} />
                ) : (historyQ.data ?? []).length === 0 ? (
                  <p className="text-mutedGrey">No official submissions yet. Click Submit to record one.</p>
                ) : (
                  <div className="divide-y divide-edge">
                    {(historyQ.data ?? []).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setInspectId(s.id)}
                        className="flex w-full items-center justify-between py-2.5 text-left text-xs hover:bg-obsidian"
                      >
                        <div>
                          <span className="font-mono font-semibold text-softWhite">{s.language}</span>
                          <span className="ml-2 font-mono tabular-nums text-mutedGrey">
                            {s.passedTests}/{s.totalTests} · {s.runtimeMs}ms
                          </span>
                        </div>
                        <span
                          className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold ${
                            s.verdict === 'ACCEPTED' ? 'badge-accepted' : 'badge-error'
                          }`}
                        >
                          {s.verdict}
                        </span>
                      </button>
                    ))}
                  </div>
                )
              )}
            </div>
          </section>
        )}

        {/* Horizontal Resize Handle */}
        {showProblem && showRightSplit && (
          <div className="hidden lg:flex">
            <ResizeHandle
              orientation="horizontal"
              label="Drag to resize problem & editor width"
              onDrag={handleHorizontalDrag}
              onDoubleClick={() => setLeftPct(DEFAULT_LAYOUT.leftPct)}
            />
          </div>
        )}

        {/* RIGHT VERTICAL SPLIT */}
        {showRightSplit && (
          <div
            ref={vSplitRef}
            className={`min-h-0 min-w-0 flex-1 flex-col overflow-hidden ${
              mobilePane === 'code' || mobilePane === 'console' ? 'flex' : 'hidden lg:flex'
            } ${fullScreenEditor ? 'fixed inset-0 z-50 bg-jet p-2' : ''}`}
          >
            {/* CODE EDITOR */}
            {showEditor && (
              <section
                className={`surface-card min-h-0 min-w-0 flex-col overflow-hidden ${
                  mobilePane === 'code' || fullScreenEditor ? 'flex h-[520px] lg:h-auto' : 'hidden lg:flex'
                } ${fullScreenEditor || consoleCollapsed || maximizedPanel === 'editor' ? 'flex-1' : 'lg:shrink-0'}`}
                style={
                  fullScreenEditor || consoleCollapsed || maximizedPanel === 'editor'
                    ? undefined
                    : { flexBasis: `${editorPct}%` }
                }
              >
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-edge bg-jet px-3 py-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      aria-label="Programming language"
                      className="rounded-lg border border-edge-strong bg-deep px-2.5 py-1 text-xs font-semibold text-softWhite focus:border-cerulean-electric focus:outline-none"
                    >
                      {SUPPORTED_LANGUAGES.map((l) => (
                        <option key={l.id} value={l.id}>{l.label}</option>
                      ))}
                    </select>

                    <div className="inline-flex items-center gap-1 rounded-lg border border-edge-strong bg-deep px-2 py-1">
                      <Type className="h-3.5 w-3.5 text-cerulean-electric" strokeWidth={1.75} />
                      <select
                        value={fontId}
                        onChange={(e) => setFontId(e.target.value)}
                        aria-label="Code editor font"
                        className="bg-transparent text-xs font-medium text-softWhite outline-none"
                      >
                        {CODE_FONT_OPTIONS.map((f) => (
                          <option key={f.id} value={f.id}>{f.label}</option>
                        ))}
                      </select>
                      <select
                        value={fontSize}
                        onChange={(e) => setFontSize(Number(e.target.value))}
                        aria-label="Code editor font size"
                        className="border-l border-edge-strong bg-transparent pl-1.5 font-mono text-xs text-mutedGrey outline-none"
                      >
                        {[12, 13, 14, 15, 16, 18].map((sz) => (
                          <option key={sz} value={sz}>{sz}px</option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => setWordWrap(!wordWrap)}
                      title="Toggle word wrap"
                      className={`rounded-md border p-1.5 ${
                        wordWrap ? 'border-cerulean-electric bg-cerulean-dim text-cerulean-electric' : 'border-edge-strong bg-deep text-mutedGrey hover:text-softWhite'
                      }`}
                    >
                      <WrapText className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleFormatCode}
                      title="Format code"
                      className="rounded-md border border-edge-strong bg-deep p-1.5 text-mutedGrey hover:border-cerulean-electric hover:text-cerulean-electric"
                    >
                      <AlignLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleFindReplace}
                      title="Find & Replace (Ctrl+F)"
                      className="rounded-md border border-edge-strong bg-deep p-1.5 text-mutedGrey hover:border-cerulean-electric hover:text-cerulean-electric"
                    >
                      <Search className="h-3.5 w-3.5" />
                    </button>
                    {saveState !== 'idle' && (
                      <span className="hidden font-mono text-[10px] text-mutedGrey xl:inline">
                        {saveState === 'saving' ? 'Saving...' : 'Saved'}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button type="button" onClick={handleResetCode} className="btn-secondary px-2 py-1 text-xs" title="Reset editor">
                      <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      disabled={!user || isBusy}
                      onClick={() => runVisibleMutation.mutate()}
                      title="Run visible tests (Ctrl+Enter)"
                      className="btn-secondary px-2.5 py-1 text-xs"
                    >
                      <Play className="h-3.5 w-3.5 text-cerulean-electric" strokeWidth={1.75} />
                      {runVisibleMutation.isPending ? 'Running...' : 'Run'}
                    </button>
                    <button
                      type="button"
                      disabled={!user || isBusy}
                      onClick={() => submitMutation.mutate()}
                      title="Submit against hidden tests (Ctrl+Shift+Enter)"
                      className="btn-primary px-3 py-1 text-xs"
                    >
                      <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
                      {submitMutation.isPending ? 'Judging...' : 'Submit'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setFullScreenEditor((v) => !v)}
                      title={fullScreenEditor ? 'Exit full screen (Esc)' : 'Full-screen editor'}
                      className="rounded-md border border-edge-strong bg-deep p-1.5 text-mutedGrey hover:border-cerulean-electric hover:text-cerulean-electric"
                    >
                      {fullScreenEditor ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>

                <div className="min-h-0 min-w-0 flex-1 overflow-hidden bg-[#0C0C0D]">
                  <Editor
                    height="100%"
                    width="100%"
                    language={SUPPORTED_LANGUAGES.find((l) => l.id === language)?.monacoId ?? 'java'}
                    theme="codearena-obsidian-gold"
                    beforeMount={handleEditorBeforeMount}
                    onMount={(editor, monaco) => {
                      editorRef.current = editor;
                      monacoRef.current = monaco;
                      remeasureEditorFonts(activeFont.label, fontSize);
                      window.setTimeout(() => monaco.editor.remeasureFonts(), 250);
                    }}
                    value={code}
                    onChange={handleCodeChange}
                    options={{
                      fontSize,
                      fontFamily: activeFont.cssFamily,
                      fontLigatures: false,
                      letterSpacing: 0,
                      disableMonospaceOptimizations: true,
                      wordWrap: wordWrap ? 'on' : 'off',
                      minimap: { enabled: false },
                      scrollBeyondLastLine: false,
                      automaticLayout: true,
                      autoIndent: 'full',
                      matchBrackets: 'always',
                      tabSize: 2,
                      padding: { top: 10 },
                    }}
                  />
                </div>
              </section>
            )}

            {/* Vertical Resize Handle */}
            {showEditor && showConsole && !consoleCollapsed && (
              <div className="hidden lg:flex">
                <ResizeHandle
                  orientation="vertical"
                  label="Drag to resize code editor & output console height"
                  onDrag={handleVerticalDrag}
                  onDoubleClick={() => setEditorPct(DEFAULT_LAYOUT.editorPct)}
                />
              </div>
            )}

            {/* BOTTOM CONSOLE */}
            {showConsole && (
              <section
                className={`surface-card min-h-0 min-w-0 flex-col overflow-hidden ${
                  mobilePane === 'console' ? 'flex min-h-[300px] lg:min-h-0' : 'hidden lg:flex'
                } ${consoleCollapsed && maximizedPanel !== 'console' ? 'lg:h-10 lg:shrink-0' : 'lg:min-h-[120px] lg:flex-1'}`}
              >
                <div className="flex shrink-0 flex-wrap items-center justify-between border-b border-edge bg-jet px-3">
                  <div className="flex min-w-0">
                    {[
                      { id: 'tests', label: 'Visible Tests' },
                      { id: 'custom', label: 'Custom Input' },
                      { id: 'output', label: 'Output / Results' },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setBottomTab(t.id as typeof bottomTab);
                          if (consoleCollapsed) setConsoleCollapsed(false);
                        }}
                        className={`border-b-2 px-3 py-2 text-xs font-semibold ${
                          bottomTab === t.id
                            ? 'border-cerulean-electric text-cerulean-electric'
                            : 'border-transparent text-mutedGrey hover:text-softWhite'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  <div className="hidden items-center gap-1 py-1 lg:flex">
                    <button
                      type="button"
                      onClick={toggleConsole}
                      className="rounded p-1 text-mutedGrey hover:bg-obsidian hover:text-cerulean-electric"
                    >
                      {consoleCollapsed ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setMaximizedPanel('console')}
                      className="rounded p-1 text-mutedGrey hover:bg-obsidian hover:text-cerulean-electric"
                    >
                      {maximizedPanel === 'console' ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>

                {(!consoleCollapsed || mobilePane === 'console') && (
                  <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-deep p-4">
                    {!user && (
                      <div className="rounded-lg border border-cerulean/40 bg-cerulean-dim px-3.5 py-2.5 text-xs text-softWhite">
                        <Link to="/auth/login" className="font-semibold text-cerulean-electric underline">Sign in</Link> to run tests, execute custom input, and submit solutions.
                      </div>
                    )}

                    {bottomTab === 'tests' && (
                      <div className="grid gap-2.5 sm:grid-cols-3">
                        {problem.sampleTestCases.map((tc, idx) => (
                          <div key={tc.id} className="min-w-0 rounded-lg border border-edge bg-jet p-3 font-mono text-xs">
                            <div className="mb-1 text-[11px] font-semibold text-cerulean-electric">Case {idx + 1}</div>
                            <pre className="overflow-x-auto whitespace-pre-wrap text-softWhite">{tc.input}</pre>
                            <div className="mt-1 text-mutedGrey">
                              Expected: <span className="font-semibold text-softWhite">{tc.expectedOutput}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {bottomTab === 'custom' && (
                      <div className="space-y-3">
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-mutedGrey">
                              Custom Input (stdin)
                            </label>
                            <textarea
                              rows={3}
                              value={customInput}
                              onChange={(e) => setCustomInput(e.target.value)}
                              placeholder="Enter arbitrary input..."
                              className="input-field font-mono text-xs"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-mutedGrey">
                              Expected Output (optional)
                            </label>
                            <textarea
                              rows={3}
                              value={customExpected}
                              onChange={(e) => setCustomExpected(e.target.value)}
                              placeholder="Optional — leave blank to inspect raw output"
                              className="input-field font-mono text-xs"
                            />
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <span className="text-[11px] text-mutedGrey">
                            Custom execution does NOT count as an official submission or affect solved status.
                          </span>
                          <button
                            type="button"
                            disabled={!user || isBusy || !customInput.trim()}
                            onClick={() => runCustomMutation.mutate()}
                            className="btn-rose px-3.5 py-1.5 text-xs"
                          >
                            <Terminal className="h-3.5 w-3.5" strokeWidth={1.75} />
                            {runCustomMutation.isPending ? 'Running...' : 'Run Custom Input'}
                          </button>
                        </div>
                      </div>
                    )}

                    {bottomTab === 'output' && (
                      <ExecutionResultsPanel
                        isRunning={isBusy}
                        runningLabel={runningLabel}
                        result={result}
                        lastMode={lastMode}
                        execError={execError}
                        customInputEcho={customInputEcho}
                      />
                    )}
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </div>

      <SubmissionInspectorModal submissionId={inspectId} onClose={() => setInspectId(null)} />
    </div>
  );
}

import { useRef, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Database,
  Plus,
  Search,
  Shield,
  Trash2,
  Trophy,
  Upload,
  Users,
} from 'lucide-react';
import { apiRequest, ApiError } from '../services/api';
import type { Difficulty, User } from '../types/domain';
import { useAuthStore } from '../store/useAuthStore';
import { DifficultyBadge } from '../components/ui/DifficultyBadge';
import { ErrorBanner, LoadingSkeleton } from '../components/ui/StateViews';

interface Overview {
  totalUsers: number;
  totalProblems: number;
  targetProblems?: number;
  totalSubmissions: number;
  totalContests: number;
  executionMode: string;
}

interface AdminProblemRow {
  id: string;
  problemNumber: number;
  slug: string;
  title: string;
  difficulty: Difficulty;
  topics: string[];
  visibleTests: number;
  hiddenTests: number;
  acceptanceRate: number;
  totalSubmissions: number;
}

interface BulkImportResponse {
  imported: number;
  updated: number;
  skipped: number;
  errors: string[];
}

export function AdminPage() {
  const currentUser = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  const [openUsers, setOpenUsers] = useState(true);
  const [openProblems, setOpenProblems] = useState(true);
  const [openContests, setOpenContests] = useState(true);

  const [userSearch, setUserSearch] = useState('');
  const [problemSearch, setProblemSearch] = useState('');
  const [importJson, setImportJson] = useState('');
  const [importResult, setImportResult] = useState<BulkImportResponse | null>(null);
  const [importError, setImportError] = useState('');

  const [contestForm, setContestForm] = useState({
    title: '',
    description: '',
    difficulty: 'Mixed',
    durationMinutes: 90,
    isPrivate: false,
  });
  const [contestNotice, setContestNotice] = useState('');
  const [contestError, setContestError] = useState('');

  const usersScrollRef = useRef<HTMLDivElement>(null);
  const problemsScrollRef = useRef<HTMLDivElement>(null);
  const usersSectionRef = useRef<HTMLElement>(null);
  const problemsSectionRef = useRef<HTMLElement>(null);
  const contestsSectionRef = useRef<HTMLElement>(null);

  const overviewQ = useQuery({
    queryKey: ['admin-overview'],
    queryFn: () => apiRequest<Overview>('/admin/overview'),
    enabled: currentUser?.role === 'ADMIN',
  });

  const usersQ = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => apiRequest<User[]>('/admin/users'),
    enabled: currentUser?.role === 'ADMIN',
  });

  const problemsQ = useQuery({
    queryKey: ['admin-problems'],
    queryFn: () => apiRequest<AdminProblemRow[]>('/admin/problems'),
    enabled: currentUser?.role === 'ADMIN',
  });

  const suspendMutation = useMutation({
    mutationFn: ({ id, suspended }: { id: string; suspended: boolean }) =>
      apiRequest(`/admin/users/${id}/suspend`, {
        method: 'PATCH',
        body: JSON.stringify({ suspended }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-users'] }),
  });

  const roleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: 'USER' | 'ADMIN' }) =>
      apiRequest(`/admin/users/${id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-users'] }),
  });

  const deleteProblemMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/admin/problems/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-problems'] });
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
    },
  });

  const importMutation = useMutation({
    mutationFn: (payload: unknown) =>
      apiRequest<BulkImportResponse>('/admin/problems/import', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (res) => {
      setImportError('');
      setImportResult(res);
      queryClient.invalidateQueries({ queryKey: ['admin-problems'] });
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
      queryClient.invalidateQueries({ queryKey: ['problems'] });
    },
    onError: (err) => setImportError(err instanceof ApiError ? err.message : 'Bulk import failed.'),
  });

  const createContestMutation = useMutation({
    mutationFn: () =>
      apiRequest<{ title: string; inviteCode: string | null }>('/contests', {
        method: 'POST',
        body: JSON.stringify({
          ...contestForm,
          startTime: new Date(Date.now() + 2 * 60 * 1000).toISOString(),
        }),
      }),
    onSuccess: (res) => {
      setContestError('');
      setContestNotice(
        res.inviteCode
          ? `Created "${res.title}" (Invite Code: ${res.inviteCode}).`
          : `Created public contest "${res.title}".`,
      );
      setContestForm({ title: '', description: '', difficulty: 'Mixed', durationMinutes: 90, isPrivate: false });
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
      queryClient.invalidateQueries({ queryKey: ['contests'] });
    },
    onError: (err) => setContestError(err instanceof ApiError ? err.message : 'Failed to create contest.'),
  });

  const scrollSideways = (ref: React.RefObject<HTMLDivElement | null>, dir: -1 | 1) => {
    ref.current?.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  const handleBulkImport = () => {
    setImportError('');
    setImportResult(null);
    try {
      const parsed = JSON.parse(importJson);
      if (!Array.isArray(parsed)) {
        setImportError('JSON must be an array of problem objects.');
        return;
      }
      importMutation.mutate(parsed);
    } catch {
      setImportError('Invalid JSON syntax. Please check your payload.');
    }
  };

  const handleJsonFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setImportJson(reader.result);
    };
    reader.readAsText(file);
  };

  const handleCreateContest = (e: FormEvent) => {
    e.preventDefault();
    setContestNotice('');
    setContestError('');
    if (!contestForm.title.trim()) {
      setContestError('Contest title is required.');
      return;
    }
    createContestMutation.mutate();
  };

  if (currentUser?.role !== 'ADMIN') {
    return (
      <div className="surface-card max-w-lg p-8">
        <div className="flex items-center gap-2 text-neonRose">
          <Shield className="h-5 w-5" strokeWidth={1.75} />
          <h1 className="font-display text-xl font-bold">Admin access required</h1>
        </div>
        <p className="mt-2 text-sm text-mutedGrey">
          This route is restricted to accounts with <code className="font-mono text-cerulean-electric">ROLE_ADMIN</code> enforced on the server.
        </p>
      </div>
    );
  }

  if (overviewQ.isLoading || usersQ.isLoading) return <LoadingSkeleton rows={6} />;
  if (overviewQ.isError || usersQ.isError) {
    return <ErrorBanner message="Failed to load admin console." onRetry={() => { overviewQ.refetch(); usersQ.refetch(); }} />;
  }

  const ov = overviewQ.data!;
  const targetProblems = ov.targetProblems ?? 150;

  const filteredUsers = (usersQ.data ?? []).filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return u.username.toLowerCase().includes(q) || (u.email ?? '').toLowerCase().includes(q) || u.fullName.toLowerCase().includes(q);
  });

  const filteredProblems = (problemsQ.data ?? []).filter((p) => {
    const q = problemSearch.trim().toLowerCase();
    if (!q) return true;
    return p.title.toLowerCase().includes(q) || String(p.problemNumber) === q || p.slug.includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-softWhite">
            Admin <span className="text-gradient-animated">Console</span>
          </h1>
          <p className="mt-1 font-mono text-xs text-mutedGrey">
            Execution engine: <span className="text-cerulean-electric">{ov.executionMode}</span> · Use Up/Sideways toggles to navigate sections &amp; wide tables.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="btn-secondary px-3 py-1.5 text-xs"
        >
          <ArrowUp className="h-3.5 w-3.5 text-cerulean-electric" strokeWidth={1.75} />
          Top
        </button>
      </div>

      {/* Sticky Section Jump Bar (Up / Sideways scroll controls for Admin) */}
      <div className="no-scrollbar sticky top-14 z-10 flex items-center gap-2 overflow-x-auto rounded-xl border border-edge bg-deep/95 px-3 py-2 backdrop-blur-md">
        <button
          type="button"
          onClick={() => usersSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-edge-strong bg-jet px-3 py-1.5 text-xs font-semibold text-softWhite hover:border-cerulean-electric hover:text-cerulean-electric"
        >
          <Users className="h-3.5 w-3.5 text-cerulean-electric" strokeWidth={1.75} />
          Users ({ov.totalUsers})
        </button>
        <button
          type="button"
          onClick={() => problemsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-edge-strong bg-jet px-3 py-1.5 text-xs font-semibold text-softWhite hover:border-cerulean-electric hover:text-cerulean-electric"
        >
          <Database className="h-3.5 w-3.5 text-cerulean-electric" strokeWidth={1.75} />
          Problems ({ov.totalProblems}/{targetProblems})
        </button>
        <button
          type="button"
          onClick={() => contestsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-edge-strong bg-jet px-3 py-1.5 text-xs font-semibold text-softWhite hover:border-cerulean-electric hover:text-cerulean-electric"
        >
          <Trophy className="h-3.5 w-3.5 text-neonRose" strokeWidth={1.75} />
          Contests ({ov.totalContests})
        </button>
        <button
          type="button"
          onClick={() => {
            const allOpen = openUsers && openProblems && openContests;
            setOpenUsers(!allOpen);
            setOpenProblems(!allOpen);
            setOpenContests(!allOpen);
          }}
          className="ml-auto shrink-0 rounded-lg border border-edge-strong bg-jet px-3 py-1.5 font-mono text-[11px] text-mutedGrey hover:border-cerulean-electric hover:text-cerulean-electric"
        >
          {openUsers && openProblems && openContests ? 'Collapse All ↑' : 'Expand All ↓'}
        </button>
      </div>

      {/* Overview KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Users', value: ov.totalUsers },
          { label: 'Problems / Target', value: `${ov.totalProblems} / ${targetProblems}` },
          { label: 'Submissions', value: ov.totalSubmissions },
          { label: 'Contests', value: ov.totalContests },
        ].map((item) => (
          <div key={item.label} className="surface-card p-5">
            <div className="text-xs text-mutedGrey">{item.label}</div>
            <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-cerulean-electric">
              {item.value}
            </div>
          </div>
        ))}
      </div>

      {/* SECTION 1: USER MANAGEMENT */}
      <section ref={usersSectionRef} className="surface-card scroll-mt-28 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-edge px-5 py-3.5">
          <button
            type="button"
            onClick={() => setOpenUsers((v) => !v)}
            className="flex items-center gap-2 font-display text-base font-bold text-softWhite"
          >
            {openUsers ? <ChevronUp className="h-4 w-4 text-cerulean-electric" /> : <ChevronDown className="h-4 w-4 text-mutedGrey" />}
            User Management
          </button>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-mutedGrey" />
              <input
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Filter users..."
                className="rounded-lg border border-edge-strong bg-jet py-1 pl-8 pr-2.5 text-xs text-softWhite focus:border-cerulean-electric focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => scrollSideways(usersScrollRef, -1)}
              aria-label="Scroll users table left"
              className="rounded-md border border-edge-strong bg-jet p-1 text-mutedGrey hover:border-cerulean-electric hover:text-cerulean-electric"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollSideways(usersScrollRef, 1)}
              aria-label="Scroll users table right"
              className="rounded-md border border-edge-strong bg-jet p-1 text-mutedGrey hover:border-cerulean-electric hover:text-cerulean-electric"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {openUsers && (
          <div ref={usersScrollRef} className="overflow-x-auto scroll-smooth">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-edge bg-jet font-mono text-[11px] uppercase text-mutedGrey">
                <tr>
                  <th className="px-4 py-3">Username</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Rating</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-edge">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-obsidian">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-softWhite">{u.username}</td>
                    <td className="px-4 py-3 text-xs text-mutedGrey">{u.email}</td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-softWhite">{u.rating}</td>
                    <td className="px-4 py-3 font-mono text-xs text-cerulean-electric">{u.role}</td>
                    <td className={`px-4 py-3 font-mono text-xs ${u.suspended ? 'text-cerulean-electric' : 'text-neonRose'}`}>
                      {u.suspended ? 'Suspended' : 'Active'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {u.id !== currentUser.id && (
                        <div className="inline-flex gap-2">
                          <button
                            type="button"
                            onClick={() => roleMutation.mutate({ id: u.id, role: u.role === 'ADMIN' ? 'USER' : 'ADMIN' })}
                            className="btn-secondary px-2.5 py-1 text-xs"
                          >
                            {u.role === 'ADMIN' ? 'Set User' : 'Make Admin'}
                          </button>
                          <button
                            type="button"
                            onClick={() => suspendMutation.mutate({ id: u.id, suspended: !u.suspended })}
                            className={u.suspended ? 'btn-secondary px-2.5 py-1 text-xs' : 'btn-rose px-2.5 py-1 text-xs'}
                          >
                            {u.suspended ? 'Restore' : 'Suspend'}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* SECTION 2: PROBLEM BANK & 150-QUESTION BULK IMPORTER */}
      <section ref={problemsSectionRef} className="surface-card scroll-mt-28 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-edge px-5 py-3.5">
          <button
            type="button"
            onClick={() => setOpenProblems((v) => !v)}
            className="flex items-center gap-2 font-display text-base font-bold text-softWhite"
          >
            {openProblems ? <ChevronUp className="h-4 w-4 text-cerulean-electric" /> : <ChevronDown className="h-4 w-4 text-mutedGrey" />}
            Problem Bank &amp; 150-Question Importer
          </button>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-mutedGrey" />
              <input
                value={problemSearch}
                onChange={(e) => setProblemSearch(e.target.value)}
                placeholder="Search ID or title..."
                className="rounded-lg border border-edge-strong bg-jet py-1 pl-8 pr-2.5 text-xs text-softWhite focus:border-cerulean-electric focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => scrollSideways(problemsScrollRef, -1)}
              aria-label="Scroll problems table left"
              className="rounded-md border border-edge-strong bg-jet p-1 text-mutedGrey hover:border-cerulean-electric hover:text-cerulean-electric"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollSideways(problemsScrollRef, 1)}
              aria-label="Scroll problems table right"
              className="rounded-md border border-edge-strong bg-jet p-1 text-mutedGrey hover:border-cerulean-electric hover:text-cerulean-electric"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {openProblems && (
          <div className="space-y-5 p-5">
            <div className="space-y-3 rounded-xl border border-edge bg-jet p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-softWhite">Bulk JSON Problem Import (up to 150)</h3>
                  <p className="text-xs text-mutedGrey">
                    Validates exactly <strong>3 visible</strong> and <strong>5 Easy / 7 Medium / 9+ Hard</strong> hidden test cases per problem.
                  </p>
                </div>
                <label className="btn-secondary cursor-pointer px-3 py-1.5 text-xs">
                  <Upload className="h-3.5 w-3.5 text-cerulean-electric" />
                  Load JSON File
                  <input
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={(e) => handleJsonFile(e.target.files?.[0])}
                  />
                </label>
              </div>
              <textarea
                rows={4}
                value={importJson}
                onChange={(e) => setImportJson(e.target.value)}
                placeholder='[{"problemNumber":51,"title":"...","difficulty":"EASY","description":"...","topics":["Arrays"],"testCases":[...]}]'
                className="input-field font-mono text-xs"
              />
              {importError && <ErrorBanner message={importError} />}
              {importResult && (
                <div className="badge-accepted rounded-lg p-3 text-xs">
                  Imported: <strong>{importResult.imported}</strong> · Updated: <strong>{importResult.updated}</strong> · Skipped: <strong>{importResult.skipped}</strong>
                  {importResult.errors.length > 0 && (
                    <ul className="mt-1 list-disc pl-4 text-cerulean-electric">
                      {importResult.errors.slice(0, 5).map((err, i) => <li key={i}>{err}</li>)}
                    </ul>
                  )}
                </div>
              )}
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={!importJson.trim() || importMutation.isPending}
                  onClick={handleBulkImport}
                  className="btn-primary px-4 py-1.5 text-xs"
                >
                  {importMutation.isPending ? 'Importing...' : 'Validate & Import'}
                </button>
              </div>
            </div>

            <div ref={problemsScrollRef} className="overflow-x-auto scroll-smooth rounded-lg border border-edge">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="border-b border-edge bg-jet font-mono text-[11px] uppercase text-mutedGrey">
                  <tr>
                    <th className="px-4 py-3">ID</th>
                    <th className="px-4 py-3">Title</th>
                    <th className="px-4 py-3">Difficulty</th>
                    <th className="px-4 py-3">Topics</th>
                    <th className="px-4 py-3 text-center">Visible</th>
                    <th className="px-4 py-3 text-center">Hidden</th>
                    <th className="px-4 py-3 text-right">AC %</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-edge">
                  {filteredProblems.map((p) => (
                    <tr key={p.id} className="hover:bg-obsidian">
                      <td className="px-4 py-2.5 font-mono text-xs text-cerulean-electric">#{p.problemNumber}</td>
                      <td className="px-4 py-2.5 text-xs font-semibold text-softWhite">{p.title}</td>
                      <td className="px-4 py-2.5"><DifficultyBadge difficulty={p.difficulty} /></td>
                      <td className="px-4 py-2.5 text-xs text-mutedGrey">{p.topics.join(', ')}</td>
                      <td className={`px-4 py-2.5 text-center font-mono text-xs ${p.visibleTests === 3 ? 'text-neonRose' : 'text-cerulean-electric'}`}>
                        {p.visibleTests}
                      </td>
                      <td className="px-4 py-2.5 text-center font-mono text-xs text-cerulean-electric">{p.hiddenTests}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums text-mutedGrey">{p.acceptanceRate}%</td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Delete "${p.title}"?`)) deleteProblemMutation.mutate(p.id);
                          }}
                          className="rounded p-1 text-mutedGrey hover:bg-neonRose-dim hover:text-neonRose"
                          title="Delete problem"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* SECTION 3: CONTEST MANAGER */}
      <section ref={contestsSectionRef} className="surface-card scroll-mt-28 overflow-hidden">
        <div className="flex items-center justify-between border-b border-edge px-5 py-3.5">
          <button
            type="button"
            onClick={() => setOpenContests((v) => !v)}
            className="flex items-center gap-2 font-display text-base font-bold text-softWhite"
          >
            {openContests ? <ChevronUp className="h-4 w-4 text-cerulean-electric" /> : <ChevronDown className="h-4 w-4 text-mutedGrey" />}
            Contest Manager
          </button>
        </div>

        {openContests && (
          <form onSubmit={handleCreateContest} className="space-y-4 p-5">
            {contestError && <ErrorBanner message={contestError} />}
            {contestNotice && (
              <div className="badge-accepted rounded-lg px-4 py-2.5 text-xs">
                {contestNotice}
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input
                value={contestForm.title}
                onChange={(e) => setContestForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Contest title"
                className="input-field sm:col-span-2"
              />
              <select
                value={contestForm.difficulty}
                onChange={(e) => setContestForm((f) => ({ ...f, difficulty: e.target.value }))}
                className="input-field"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
                <option value="Mixed">Mixed</option>
              </select>
              <input
                type="number"
                min={15}
                max={360}
                value={contestForm.durationMinutes}
                onChange={(e) => setContestForm((f) => ({ ...f, durationMinutes: Number(e.target.value) }))}
                placeholder="Duration (min)"
                className="input-field"
              />
            </div>
            <textarea
              rows={2}
              value={contestForm.description}
              onChange={(e) => setContestForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Contest rules & description..."
              className="input-field"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs text-softWhite">
                <input
                  type="checkbox"
                  checked={contestForm.isPrivate}
                  onChange={(e) => setContestForm((f) => ({ ...f, isPrivate: e.target.checked }))}
                  className="accent-[rgb(var(--ca-accent-rgb))]"
                />
                Private contest (invite code required)
              </label>
              <button type="submit" disabled={createContestMutation.isPending} className="btn-primary px-4 py-2 text-xs">
                <Plus className="h-3.5 w-3.5" />
                {createContestMutation.isPending ? 'Creating...' : 'Launch Contest'}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

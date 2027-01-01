import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  Flame,
  ListChecks,
  Search,
  Shuffle,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import type {
  DailyChallengeResponse,
  Difficulty,
  PageResponse,
  ProblemProgress,
  ProblemSummary,
} from '../types/domain';
import { DifficultyBadge } from '../components/ui/DifficultyBadge';
import { EmptyState, ErrorBanner, LoadingSkeleton } from '../components/ui/StateViews';
import { useAuthStore } from '../store/useAuthStore';

const TOPICS = [
  'ALL',
  'Arrays',
  'Strings',
  'Linked Lists',
  'Stacks',
  'Queues',
  'Trees',
  'Binary Search Trees',
  'Graphs',
  'Dynamic Programming',
  'Greedy',
  'Backtracking',
  'Searching',
  'Two Pointers',
  'Hashing',
  'Sorting',
  'Recursion',
  'Bit Manipulation',
  'Mathematics',
  'SQL',
];

export function ProblemsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState<string>('ALL');
  const [topic, setTopic] = useState<string>(() => searchParams.get('topic') ?? 'ALL');
  const [status, setStatus] = useState<string>(() => searchParams.get('status') ?? 'ALL');
  const [sort, setSort] = useState('number');
  const [page, setPage] = useState(0);

  useEffect(() => {
    const paramTopic = searchParams.get('topic');
    const paramStatus = searchParams.get('status');
    if (paramTopic && paramTopic !== topic) {
      setTopic(paramTopic);
      setPage(0);
    }
    if (paramStatus && paramStatus !== status) {
      setStatus(paramStatus);
      setPage(0);
    }
  }, [searchParams, topic, status]);

  const handleTopicChange = (nextTopic: string) => {
    setTopic(nextTopic);
    setPage(0);
    const next = new URLSearchParams(searchParams);
    if (nextTopic === 'ALL') next.delete('topic');
    else next.set('topic', nextTopic);
    setSearchParams(next, { replace: true });
  };

  const handleStatusChange = (nextStatus: string) => {
    setStatus(nextStatus);
    setPage(0);
    const next = new URLSearchParams(searchParams);
    if (nextStatus === 'ALL') next.delete('status');
    else next.set('status', nextStatus);
    setSearchParams(next, { replace: true });
  };

  const params = new URLSearchParams();
  if (search.trim()) params.set('q', search.trim());
  if (difficulty !== 'ALL') params.set('difficulty', difficulty as Difficulty);
  if (topic !== 'ALL') params.set('topic', topic);
  if (status !== 'ALL') params.set('status', status);
  params.set('sort', sort);
  params.set('page', String(page));
  params.set('size', '20');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['problems', user?.id, search, difficulty, topic, status, sort, page],
    queryFn: () => apiRequest<PageResponse<ProblemSummary>>(`/problems?${params.toString()}`),
  });

  const dailyQ = useQuery({
    queryKey: ['daily-challenge', user?.id],
    queryFn: () => apiRequest<DailyChallengeResponse>('/problems/daily'),
  });

  const progressQ = useQuery({
    queryKey: ['problems-progress', user?.id],
    queryFn: () => apiRequest<ProblemProgress>('/problems/progress'),
  });

  const bookmarkMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest<{ bookmarked: boolean }>(`/problems/${id}/bookmark`, { method: 'POST' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['problems'] }),
  });

  const revisionMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest<{ inRevisionList: boolean }>(`/problems/${id}/revision`, { method: 'POST' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['problems'] }),
  });

  const openRandom = async () => {
    const res = await apiRequest<{ slug: string }>('/problems/random');
    navigate(`/problems/${res.slug}`);
  };

  const prog = progressQ.data;
  const targetBank = prog?.targetBank ?? 150;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold uppercase tracking-tight text-softWhite sm:text-4xl">
            Find Your Next <span className="text-gradient-animated">Challenge.</span>
          </h1>
          <p className="mt-1 text-sm text-mutedGrey">
            {prog ? `${prog.totalProblems} problems loaded · target bank ${targetBank}` : 'Filter by ID, title, difficulty, topic, and status.'}
          </p>
        </div>
        <button type="button" onClick={openRandom} className="btn-secondary">
          <Shuffle className="h-4 w-4 text-cerulean-electric" strokeWidth={1.75} />
          Random Challenge
        </button>
      </div>

      {/* Daily Coding Challenge Banner */}
      {dailyQ.data && (
        <div className="cyber-gradient-frame shadow-cyber">
          <div className="cyber-frame-inner flex flex-wrap items-center justify-between gap-4 p-4 sm:px-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-neonRose/40 bg-neonRose-dim text-neonRose">
                <Flame className="h-5 w-5" strokeWidth={1.75} />
              </span>
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-neonRose">
                  Daily Coding Challenge · {dailyQ.data.date}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-2">
                  <span className="font-display text-base font-bold text-softWhite">
                    #{dailyQ.data.problem.problemNumber} {dailyQ.data.problem.title}
                  </span>
                  <DifficultyBadge difficulty={dailyQ.data.problem.difficulty} />
                  {dailyQ.data.problem.solved && (
                    <span className="badge-accepted inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold">
                      <CheckCircle2 className="h-3 w-3" /> Solved
                    </span>
                  )}
                </div>
              </div>
            </div>
            <Link to={`/problems/${dailyQ.data.problem.slug}`} className="btn-primary px-4 py-2 text-xs">
              Solve Today&apos;s Challenge
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* Problem Progress Tracker */}
      {prog && (
        <div className="surface-card grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-mutedGrey">
              Your Solved Progress
            </div>
            <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-cerulean-electric">
              {prog.solvedTotal}{' '}
              <span className="text-sm font-normal text-mutedGrey">/ {prog.totalProblems} loaded ({targetBank} bank)</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-obsidian">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(100, (prog.solvedTotal / Math.max(1, prog.totalProblems)) * 100)}%`,
                  background: 'var(--gradient-primary)',
                }}
              />
            </div>
          </div>
          {(['EASY', 'MEDIUM', 'HARD'] as const).map((diff) => {
            const bucket = prog.byDifficulty[diff] ?? { solved: 0, total: 0 };
            const barClass =
              diff === 'EASY'
                ? 'bg-[#898274] dark:bg-[#858078]'
                : diff === 'MEDIUM'
                  ? 'bg-[#A88743] dark:bg-[#B89B5E]'
                  : 'bg-[#80652E] dark:bg-[#D6B875]';
            return (
              <div key={diff}>
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className="font-semibold text-softWhite">{diff}</span>
                  <span className="tabular-nums text-mutedGrey">{bucket.solved}/{bucket.total}</span>
                </div>
                <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-jet">
                  <div
                    className={`h-full rounded-full ${barClass} transition-all duration-300`}
                    style={{ width: `${Math.min(100, (bucket.solved / Math.max(1, bucket.total)) * 100)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Filters */}
      <div className="surface-card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cerulean-electric" strokeWidth={1.75} />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
            placeholder="Title or Problem ID (#1)..."
            className="input-field pl-10"
          />
        </div>
        <select
          value={difficulty}
          onChange={(e) => { setDifficulty(e.target.value); setPage(0); }}
          className="input-field"
        >
          <option value="ALL">All difficulties</option>
          <option value="EASY">Easy</option>
          <option value="MEDIUM">Medium</option>
          <option value="HARD">Hard</option>
          <option value="EXPERT">Expert</option>
        </select>
        <select value={topic} onChange={(e) => handleTopicChange(e.target.value)} className="input-field">
          {TOPICS.map((t) => (
            <option key={t} value={t}>{t === 'ALL' ? 'All topics' : t}</option>
          ))}
        </select>
        <select value={status} onChange={(e) => handleStatusChange(e.target.value)} className="input-field">
          <option value="ALL">All statuses</option>
          <option value="solved">Solved</option>
          <option value="unsolved">Unsolved</option>
          <option value="attempted">Attempted</option>
          <option value="bookmarked">Bookmarked</option>
          <option value="revision">Revision List</option>
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="input-field">
          <option value="number">Sort: Problem ID</option>
          <option value="difficulty">Sort: Difficulty</option>
          <option value="popular">Sort: Most Attempted</option>
          <option value="points">Sort: Highest Points</option>
        </select>
      </div>

      {isLoading && <LoadingSkeleton rows={8} />}
      {isError && <ErrorBanner message="Failed to load problems." onRetry={() => refetch()} />}

      {!isLoading && !isError && data && data.items.length === 0 && (
        <EmptyState
          title="No matching problems"
          description="Try clearing your search query or choosing a different difficulty, topic, or status filter."
          action={
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setDifficulty('ALL');
                handleTopicChange('ALL');
                handleStatusChange('ALL');
                setPage(0);
              }}
              className="btn-secondary"
            >
              Reset filters
            </button>
          }
        />
      )}

      {data && data.items.length > 0 && (
        <div className="surface-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="border-b border-edge bg-jet font-mono text-[11px] uppercase tracking-wider text-mutedGrey">
                <tr>
                  <th className="w-14 px-4 py-3.5">Status</th>
                  <th className="w-16 px-4 py-3.5">ID</th>
                  <th className="px-4 py-3.5">Title</th>
                  <th className="px-4 py-3.5">Difficulty</th>
                  <th className="px-4 py-3.5 text-right">Acceptance</th>
                  <th className="w-24 px-4 py-3.5 text-right">Lists</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-edge">
                {data.items.map((p) => (
                  <tr key={p.id} className="transition-colors hover:bg-obsidian">
                    <td className="px-4 py-3.5">
                      {p.solved ? (
                        <CheckCircle2 className="h-4 w-4 text-neonRose" strokeWidth={2} />
                      ) : p.attempted ? (
                        <Clock className="h-4 w-4 text-cerulean-electric" strokeWidth={2} />
                      ) : (
                        <span className="inline-block h-2 w-2 rounded-full bg-edge-strong" />
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold tabular-nums text-cerulean-electric">
                      {String(p.problemNumber).padStart(2, '0')}
                    </td>
                    <td className="px-4 py-3.5">
                      <Link
                        to={`/problems/${p.slug}`}
                        className="font-semibold text-softWhite transition-colors hover:text-cerulean-electric"
                      >
                        {p.title}
                      </Link>
                      <div className="mt-0.5 text-xs text-mutedGrey">{p.topics.join(' · ')}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <DifficultyBadge difficulty={p.difficulty} />
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-mutedGrey">
                      {p.acceptanceRate}%
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={!user}
                          title={user ? 'Add to Revision List' : 'Sign in to revise'}
                          onClick={() => revisionMutation.mutate(p.id)}
                          className={`rounded p-1.5 transition-colors ${
                            p.inRevisionList ? 'text-cerulean-electric' : 'text-mutedGrey hover:text-cerulean-electric'
                          } disabled:opacity-35`}
                        >
                          <ListChecks className="h-4 w-4" strokeWidth={1.75} />
                        </button>
                        <button
                          type="button"
                          disabled={!user}
                          title={user ? 'Bookmark problem' : 'Sign in to bookmark'}
                          onClick={() => bookmarkMutation.mutate(p.id)}
                          className={`rounded p-1.5 transition-colors ${
                            p.bookmarked ? 'text-neonRose' : 'text-mutedGrey hover:text-neonRose-soft'
                          } disabled:opacity-35`}
                        >
                          <Bookmark className="h-4 w-4" strokeWidth={1.75} fill={p.bookmarked ? 'currentColor' : 'none'} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-edge bg-jet/50 px-4 py-3 text-xs text-mutedGrey">
            <span className="font-mono tabular-nums">
              Page {data.page + 1} of {Math.max(1, data.totalPages)}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="btn-secondary px-3 py-1 text-xs"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={!data.hasNext}
                onClick={() => setPage((p) => p + 1)}
                className="btn-secondary px-3 py-1 text-xs"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

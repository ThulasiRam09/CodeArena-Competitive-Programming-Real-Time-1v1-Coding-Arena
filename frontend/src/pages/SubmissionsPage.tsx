import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Code2, Eye, Search } from 'lucide-react';
import { apiRequest } from '../services/api';
import type { PageResponse, SubmissionSummary } from '../types/domain';
import { useAuthStore } from '../store/useAuthStore';
import { EmptyState, ErrorBanner, LoadingSkeleton } from '../components/ui/StateViews';
import { SubmissionInspectorModal } from '../components/SubmissionInspectorModal';

const VERDICTS = [
  'ALL',
  'ACCEPTED',
  'WRONG_ANSWER',
  'COMPILATION_ERROR',
  'RUNTIME_ERROR',
  'TIME_LIMIT_EXCEEDED',
  'MEMORY_LIMIT_EXCEEDED',
];

const LANGUAGES = ['ALL', 'java', 'python', 'c', 'cpp', 'javascript'];

export function SubmissionsPage() {
  const user = useAuthStore((s) => s.user);
  const [search, setSearch] = useState('');
  const [verdict, setVerdict] = useState('ALL');
  const [language, setLanguage] = useState('ALL');
  const [dateRange, setDateRange] = useState('ALL');
  const [page, setPage] = useState(0);
  const [inspectId, setInspectId] = useState<string | null>(null);

  const params = new URLSearchParams();
  if (search.trim()) params.set('q', search.trim());
  if (verdict !== 'ALL') params.set('verdict', verdict);
  if (language !== 'ALL') params.set('language', language);
  if (dateRange !== 'ALL') {
    const days = dateRange === 'TODAY' ? 1 : dateRange === '7D' ? 7 : 30;
    params.set('from', new Date(Date.now() - days * 86_400_000).toISOString());
  }
  params.set('page', String(page));
  params.set('size', '20');

  const submissionsQ = useQuery({
    queryKey: ['submissions-history', user?.id, search, verdict, language, dateRange, page],
    queryFn: () => apiRequest<PageResponse<SubmissionSummary>>(`/submissions?${params.toString()}`),
    enabled: Boolean(user),
  });

  if (!user) {
    return (
      <div className="surface-card max-w-lg p-8">
        <h1 className="font-display text-2xl font-bold text-softWhite">Submission History</h1>
        <p className="mt-2 text-sm text-mutedGrey">
          Sign in to inspect your past official submissions, verdicts, runtime metrics, and code.
        </p>
        <Link to="/auth/login" className="btn-primary mt-5">Sign in</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-softWhite">
            Submission <span className="text-gradient-animated">History</span>
          </h1>
          <p className="mt-1 text-sm text-mutedGrey">
            Official submissions evaluated against hidden test suites. Custom input runs are excluded.
          </p>
        </div>
        <Link to="/problems" className="btn-secondary text-xs">
          <Code2 className="h-3.5 w-3.5 text-cerulean-electric" />
          Solve Problems
        </Link>
      </div>

      {/* Filters */}
      <div className="surface-card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cerulean-electric" />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
            placeholder="Filter by problem..."
            className="input-field pl-10"
          />
        </div>
        <select
          value={verdict}
          onChange={(e) => { setVerdict(e.target.value); setPage(0); }}
          className="input-field"
        >
          {VERDICTS.map((v) => (
            <option key={v} value={v}>{v === 'ALL' ? 'All verdicts' : v.replace(/_/g, ' ')}</option>
          ))}
        </select>
        <select
          value={language}
          onChange={(e) => { setLanguage(e.target.value); setPage(0); }}
          className="input-field"
        >
          {LANGUAGES.map((l) => (
            <option key={l} value={l}>{l === 'ALL' ? 'All languages' : l}</option>
          ))}
        </select>
        <select
          value={dateRange}
          onChange={(e) => { setDateRange(e.target.value); setPage(0); }}
          className="input-field"
        >
          <option value="ALL">All time</option>
          <option value="TODAY">Last 24 hours</option>
          <option value="7D">Last 7 days</option>
          <option value="30D">Last 30 days</option>
        </select>
      </div>

      {submissionsQ.isLoading && <LoadingSkeleton rows={6} />}
      {submissionsQ.isError && <ErrorBanner message="Failed to load submissions." onRetry={() => submissionsQ.refetch()} />}

      {!submissionsQ.isLoading && !submissionsQ.isError && submissionsQ.data?.items.length === 0 && (
        <EmptyState
          title="No official submissions found"
          description="Submit a solution from any problem page or clear your active filters."
          action={<Link to="/problems" className="btn-primary text-xs">Explore Problems</Link>}
        />
      )}

      {submissionsQ.data && submissionsQ.data.items.length > 0 && (
        <div className="surface-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-edge bg-jet font-mono text-[11px] uppercase tracking-wider text-mutedGrey">
                <tr>
                  <th className="px-4 py-3.5">Problem</th>
                  <th className="px-4 py-3.5">Language</th>
                  <th className="px-4 py-3.5">Verdict</th>
                  <th className="px-4 py-3.5 text-right">Tests</th>
                  <th className="px-4 py-3.5 text-right">Runtime</th>
                  <th className="px-4 py-3.5 text-right">Memory</th>
                  <th className="px-4 py-3.5">Submitted</th>
                  <th className="px-4 py-3.5 text-right">Code</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-edge">
                {submissionsQ.data.items.map((s) => (
                  <tr
                    key={s.id}
                    className="cursor-pointer transition-colors hover:bg-obsidian"
                    onClick={() => setInspectId(s.id)}
                  >
                    <td className="px-4 py-3">
                      <Link
                        to={`/problems/${s.problemSlug}`}
                        onClick={(e) => e.stopPropagation()}
                        className="font-semibold text-softWhite hover:text-cerulean-electric"
                      >
                        <span className="mr-1.5 font-mono text-xs text-cerulean-electric">#{s.problemNumber}</span>
                        {s.problemTitle}
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-mutedGrey">{s.language}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold ${
                          s.verdict === 'ACCEPTED'
                            ? 'badge-accepted'
                            : s.verdict === 'COMPILATION_ERROR'
                              ? 'border border-edge-strong bg-jet text-softWhite'
                              : s.verdict === 'TIME_LIMIT_EXCEEDED' || s.verdict === 'MEMORY_LIMIT_EXCEEDED'
                                ? 'badge-berry'
                                : 'badge-error'
                        }`}
                      >
                        {s.verdict.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-softWhite">
                      {s.passedTests}/{s.totalTests}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-mutedGrey">
                      {s.runtimeMs} ms
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-mutedGrey">
                      {s.memoryKb > 0 ? `${(s.memoryKb / 1024).toFixed(1)} MB` : 'N/A'}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-mutedGrey">
                      {new Date(s.submittedAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setInspectId(s.id); }}
                        className="inline-flex items-center gap-1 rounded-md border border-edge-strong bg-jet px-2.5 py-1 text-xs font-medium text-cerulean-electric hover:border-cerulean-electric"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-edge bg-jet/50 px-4 py-3 text-xs text-mutedGrey">
            <span className="font-mono tabular-nums">
              Page {submissionsQ.data.page + 1} of {Math.max(1, submissionsQ.data.totalPages)} ({submissionsQ.data.totalElements} submissions)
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
                disabled={!submissionsQ.data.hasNext}
                onClick={() => setPage((p) => p + 1)}
                className="btn-secondary px-3 py-1 text-xs"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      <SubmissionInspectorModal submissionId={inspectId} onClose={() => setInspectId(null)} />
    </div>
  );
}

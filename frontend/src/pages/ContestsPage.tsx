import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Calendar, CheckCircle2, Clock, Lock, Plus, Users } from 'lucide-react';
import { apiRequest, ApiError } from '../services/api';
import type { Contest } from '../types/domain';
import { useAuthStore } from '../store/useAuthStore';
import { ErrorBanner, LoadingSkeleton } from '../components/ui/StateViews';

const STATUS_STYLE: Record<Contest['status'], string> = {
  LIVE: 'border-neonRose/50 bg-neonRose-dim text-neonRose',
  UPCOMING: 'border-cerulean-electric/45 bg-cerulean-dim text-cerulean-electric',
  PAST: 'border-edge-strong bg-jet text-mutedGrey',
};

export function ContestsPage() {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'ALL' | 'LIVE' | 'UPCOMING' | 'PAST'>('ALL');
  const [inviteModalContest, setInviteModalContest] = useState<Contest | null>(null);
  const [inviteCode, setInviteCode] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    title: '',
    description: '',
    difficulty: 'Mixed',
    durationMinutes: 90,
    isPrivate: true,
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['contests', user?.id],
    queryFn: () => apiRequest<Contest[]>('/contests'),
  });

  const registerMutation = useMutation({
    mutationFn: ({ id, code }: { id: string; code?: string }) =>
      apiRequest(`/contests/${id}/register`, {
        method: 'POST',
        body: JSON.stringify(code ? { inviteCode: code } : {}),
      }),
    onSuccess: () => {
      setError('');
      setInviteModalContest(null);
      setInviteCode('');
      queryClient.invalidateQueries({ queryKey: ['contests'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Registration failed.'),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest<Contest>('/contests', {
        method: 'POST',
        body: JSON.stringify({
          title: form.title,
          description: form.description,
          difficulty: form.difficulty,
          durationMinutes: form.durationMinutes,
          isPrivate: user?.role === 'ADMIN' ? form.isPrivate : true,
          startTime: new Date(Date.now() + 60_000).toISOString(),
        }),
      }),
    onSuccess: (created) => {
      setCreating(false);
      setForm({ title: '', description: '', difficulty: 'Mixed', durationMinutes: 90, isPrivate: true });
      queryClient.invalidateQueries({ queryKey: ['contests'] });
      navigate(`/contests/${created.slug}`);
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Could not create contest.'),
  });

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.title.trim()) {
      setError('Contest title is required.');
      return;
    }
    createMutation.mutate();
  };

  const filtered = (data ?? []).filter((c) => filter === 'ALL' || c.status === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold uppercase text-softWhite sm:text-4xl">
            Live &amp; Upcoming <span className="text-cerulean-electric">Contests</span>
          </h1>
          <p className="mt-1 text-sm text-mutedGrey">
            Join public rated rounds or host private contests with invite codes and live leaderboards.
          </p>
        </div>
        {user && (
          <button type="button" onClick={() => setCreating((v) => !v)} className="btn-primary text-xs">
            <Plus className="h-4 w-4" />
            Create Contest
          </button>
        )}
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {([
          { id: 'ALL', label: 'All Contests' },
          { id: 'LIVE', label: 'Active' },
          { id: 'UPCOMING', label: 'Upcoming' },
          { id: 'PAST', label: 'Completed' },
        ] as const).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`rounded-lg border px-3.5 py-1.5 text-xs font-semibold ${
              filter === tab.id
                ? 'border-cerulean-electric bg-cerulean-dim text-cerulean-electric'
                : 'border-edge-strong bg-deep text-mutedGrey hover:text-softWhite'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && <ErrorBanner message={error} />}

      {creating && (
        <form onSubmit={handleCreate} className="surface-card space-y-3 p-5">
          <h2 className="font-display text-base font-bold text-softWhite">
            {user?.role === 'ADMIN' ? 'Create Public or Private Contest' : 'Create Private Contest'}
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Contest title"
              className="input-field sm:col-span-2"
            />
            <input
              type="number"
              min={15}
              max={360}
              value={form.durationMinutes}
              onChange={(e) => setForm((f) => ({ ...f, durationMinutes: Number(e.target.value) }))}
              className="input-field"
            />
          </div>
          <textarea
            rows={2}
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            placeholder="Describe rules and problem distribution..."
            className="input-field"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            {user?.role === 'ADMIN' ? (
              <label className="flex items-center gap-2 text-xs text-softWhite">
                <input
                  type="checkbox"
                  checked={form.isPrivate}
                  onChange={(e) => setForm((f) => ({ ...f, isPrivate: e.target.checked }))}
                  className="accent-[rgb(var(--ca-accent-rgb))]"
                />
                Private contest
              </label>
            ) : (
              <span className="font-mono text-xs text-mutedGrey">Generates a private invite code</span>
            )}
            <div className="flex gap-2">
              <button type="button" onClick={() => setCreating(false)} className="btn-secondary text-xs">Cancel</button>
              <button type="submit" disabled={createMutation.isPending} className="btn-primary text-xs">
                {createMutation.isPending ? 'Creating...' : 'Create Contest'}
              </button>
            </div>
          </div>
        </form>
      )}

      {inviteModalContest && (
        <div className="surface-card space-y-3 border-cerulean-electric p-5">
          <div className="font-display text-sm font-bold text-softWhite">
            Enter Invite Code for &ldquo;{inviteModalContest.title}&rdquo;
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder="e.g. X7K9P2"
              className="input-field w-48 font-mono uppercase"
            />
            <button
              type="button"
              disabled={!inviteCode.trim() || registerMutation.isPending}
              onClick={() => registerMutation.mutate({ id: inviteModalContest.id, code: inviteCode })}
              className="btn-primary text-xs"
            >
              Confirm Join
            </button>
            <button type="button" onClick={() => setInviteModalContest(null)} className="btn-secondary text-xs">
              Cancel
            </button>
          </div>
        </div>
      )}

      {isLoading && <LoadingSkeleton rows={4} />}
      {isError && <ErrorBanner message="Failed to load contests." onRetry={() => refetch()} />}

      <div className="space-y-4">
        {filtered.map((c) => {
          const cardContent = (
            <article className="flex flex-col justify-between gap-4 p-6 md:flex-row md:items-center">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest ${STATUS_STYLE[c.status]}`}>
                    {c.status === 'LIVE' && <span className="h-1.5 w-1.5 rounded-full bg-neonRose animate-pulseSlow" />}
                    {c.status}
                  </span>
                  {c.isPrivate && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-edge-strong bg-jet px-2 py-0.5 font-mono text-[10px] text-mutedGrey">
                      <Lock className="h-3 w-3" /> Private
                    </span>
                  )}
                  <span className="font-mono text-xs text-mutedGrey">{c.type} · {c.difficulty} · {c.problemCount} problems</span>
                </div>
                <Link to={`/contests/${c.slug}`} className="block font-display text-xl font-bold text-softWhite hover:text-cerulean-electric">
                  {c.title}
                </Link>
                <p className="max-w-2xl text-sm text-mutedGrey">{c.description}</p>
                <div className="flex flex-wrap items-center gap-4 text-xs text-mutedGrey">
                  <span className="flex items-center gap-1.5 font-mono tabular-nums">
                    <Calendar className="h-3.5 w-3.5 text-cerulean-electric" strokeWidth={1.75} />
                    {new Date(c.startTime).toLocaleString()}
                  </span>
                  <span className="flex items-center gap-1.5 font-mono tabular-nums">
                    <Clock className="h-3.5 w-3.5 text-cerulean-electric" strokeWidth={1.75} />
                    {c.durationMinutes} min
                  </span>
                  <span className="flex items-center gap-1.5 font-mono tabular-nums">
                    <Users className="h-3.5 w-3.5 text-neonRose" strokeWidth={1.75} />
                    <span className="text-cerulean-electric">{c.participantCount}</span> registered
                  </span>
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Link to={`/contests/${c.slug}`} className="btn-secondary px-3.5 py-2 text-xs">
                  View Details
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                {c.registered ? (
                  <span className="badge-accepted inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold">
                    <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                    Registered
                  </span>
                ) : c.status !== 'PAST' ? (
                  <button
                    type="button"
                    disabled={!user || registerMutation.isPending}
                    onClick={() => {
                      if (c.isPrivate) {
                        setInviteModalContest(c);
                      } else {
                        registerMutation.mutate({ id: c.id });
                      }
                    }}
                    className={c.status === 'LIVE' ? 'btn-primary px-4 py-2 text-xs' : 'btn-secondary px-4 py-2 text-xs'}
                  >
                    {user ? 'Register' : 'Sign in to join'}
                  </button>
                ) : null}
              </div>
            </article>
          );

          return c.status === 'LIVE' ? (
            <div key={c.id} className="cyber-gradient-frame shadow-cyber">
              <div className="cyber-frame-inner">{cardContent}</div>
            </div>
          ) : (
            <div key={c.id} className="surface-card-hover">{cardContent}</div>
          );
        })}
      </div>
    </div>
  );
}

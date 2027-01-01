import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, Clock, Copy, Lock, Trophy, Users } from 'lucide-react';
import { apiRequest, ApiError } from '../services/api';
import type { ContestDetail, ContestStandingRow } from '../types/domain';
import { useAuthStore } from '../store/useAuthStore';
import { DifficultyBadge } from '../components/ui/DifficultyBadge';
import { ErrorBanner, LoadingSkeleton } from '../components/ui/StateViews';

function formatTimer(targetIso: string): string {
  const diffSec = Math.max(0, Math.floor((new Date(targetIso).getTime() - Date.now()) / 1000));
  const h = Math.floor(diffSec / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ContestDetailPage() {
  const { slug } = useParams();
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const [liveStandings, setLiveStandings] = useState<ContestStandingRow[] | null>(null);
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const t = window.setInterval(() => setTick((v) => v + 1), 1000);
    return () => window.clearInterval(t);
  }, []);
  void tick;

  const detailQ = useQuery({
    queryKey: ['contest-detail', slug, user?.id],
    queryFn: () => apiRequest<ContestDetail>(`/contests/${slug}`),
    enabled: Boolean(slug),
    refetchInterval: 15000,
  });

  useEffect(() => {
    if (!slug) return;
    const client = new Client({
      webSocketFactory: () => new SockJS('/ws'),
      reconnectDelay: 4000,
      onConnect: () => {
        client.subscribe(`/topic/contest/${slug}`, (frame) => {
          const rows = JSON.parse(frame.body) as ContestStandingRow[];
          setLiveStandings(rows);
        });
      },
    });
    client.activate();
    return () => {
      client.deactivate();
    };
  }, [slug]);

  const registerMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/contests/${detailQ.data!.contest.id}/register`, {
        method: 'POST',
        body: JSON.stringify(inviteCode.trim() ? { inviteCode: inviteCode.trim() } : {}),
      }),
    onSuccess: () => {
      setError('');
      queryClient.invalidateQueries({ queryKey: ['contest-detail', slug] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Registration failed.'),
  });

  if (detailQ.isLoading) return <LoadingSkeleton rows={6} />;
  if (detailQ.isError || !detailQ.data) {
    return <ErrorBanner message="Could not load contest details." onRetry={() => detailQ.refetch()} />;
  }

  const { contest, problems, myRank, myScore, mySolvedCount } = detailQ.data;
  const standings = liveStandings ?? detailQ.data.standings;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/contests" className="btn-secondary px-3 py-1.5 text-xs">
          <ArrowLeft className="h-3.5 w-3.5" />
          All Contests
        </Link>
        <div className="inline-flex items-center gap-2 rounded-lg border border-cerulean/45 bg-cerulean-dim px-3.5 py-1.5 font-mono text-xs font-bold tabular-nums text-cerulean-electric">
          <Clock className="h-3.5 w-3.5 text-neonRose" />
          {contest.status === 'LIVE'
            ? `Ends in ${formatTimer(contest.endTime)}`
            : contest.status === 'UPCOMING'
              ? `Starts in ${formatTimer(contest.startTime)}`
              : 'Contest Completed'}
        </div>
      </div>

      {/* Header */}
      <div className="banner-cyber surface-card space-y-4 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                  contest.status === 'LIVE'
                    ? 'border-neonRose/50 bg-neonRose-dim text-neonRose'
                    : 'border-cerulean/45 bg-cerulean-dim text-cerulean-electric'
                }`}
              >
                {contest.status}
              </span>
              {contest.isPrivate && (
                <span className="inline-flex items-center gap-1 rounded-full border border-edge-strong bg-jet px-2 py-0.5 font-mono text-[10px] text-mutedGrey">
                  <Lock className="h-3 w-3" /> Private
                </span>
              )}
              <span className="font-mono text-xs text-mutedGrey">{contest.durationMinutes} min · {contest.difficulty}</span>
            </div>
            <h1 className="font-display text-3xl font-bold text-softWhite">{contest.title}</h1>
            <p className="max-w-2xl text-sm text-mutedGrey">{contest.description}</p>
            <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-mutedGrey">
              <span>Start: {new Date(contest.startTime).toLocaleString()}</span>
              <span>End: {new Date(contest.endTime).toLocaleString()}</span>
              <span className="inline-flex items-center gap-1">
                <Users className="h-3.5 w-3.5 text-cerulean-electric" />
                {contest.participantCount} participants
              </span>
            </div>
          </div>

          <div className="flex flex-col items-end gap-2">
            {contest.inviteCode && (
              <button
                type="button"
                onClick={() => navigator.clipboard.writeText(contest.inviteCode!)}
                className="btn-secondary px-3 py-1.5 font-mono text-xs"
              >
                <Copy className="h-3.5 w-3.5 text-cerulean-electric" />
                Invite: {contest.inviteCode}
              </button>
            )}
            {contest.registered ? (
              <span className="badge-accepted inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold">
                <CheckCircle2 className="h-4 w-4" /> Registered
              </span>
            ) : contest.status !== 'PAST' ? (
              <div className="flex flex-wrap gap-2">
                {contest.isPrivate && (
                  <input
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                    placeholder="Invite code"
                    className="input-field w-32 py-1.5 font-mono text-xs uppercase"
                  />
                )}
                <button
                  type="button"
                  disabled={!user || registerMutation.isPending}
                  onClick={() => registerMutation.mutate()}
                  className="btn-primary px-4 py-2 text-xs"
                >
                  {user ? 'Register Now' : 'Sign in to Register'}
                </button>
              </div>
            ) : null}
          </div>
        </div>

        {myRank != null && (
          <div className="flex flex-wrap gap-6 border-t border-edge pt-4 font-mono text-xs">
            <span>Your Rank: <strong className="text-cerulean-electric">#{myRank}</strong></span>
            <span>Score: <strong className="text-softWhite">{myScore}</strong></span>
            <span>Solved: <strong className="text-neonRose">{mySolvedCount}/{problems.length}</strong></span>
          </div>
        )}
      </div>

      {error && <ErrorBanner message={error} />}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Problems */}
        <section className="surface-card overflow-hidden lg:col-span-7">
          <div className="border-b border-edge px-5 py-4">
            <h2 className="font-display text-lg font-bold text-softWhite">Contest Problems ({problems.length})</h2>
          </div>
          <div className="divide-y divide-edge">
            {problems.map((p) => (
              <div key={p.problemId} className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-obsidian">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs font-bold text-cerulean-electric">
                    {String.fromCharCode(64 + p.orderIndex)}
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-softWhite">{p.title}</span>
                      {p.solvedByMe && <CheckCircle2 className="h-4 w-4 text-neonRose" />}
                    </div>
                    <div className="mt-0.5 flex items-center gap-2">
                      <DifficultyBadge difficulty={p.difficulty} />
                      <span className="font-mono text-[11px] text-mutedGrey">{p.points} pts</span>
                    </div>
                  </div>
                </div>
                <Link
                  to={`/problems/${p.slug}?contestId=${contest.id}`}
                  className="btn-primary px-3 py-1.5 text-xs"
                >
                  Solve
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* Live Leaderboard */}
        <section className="surface-card overflow-hidden lg:col-span-5">
          <div className="flex items-center justify-between border-b border-edge px-5 py-4">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-softWhite">
              <Trophy className="h-4 w-4 text-neonRose" />
              Live Leaderboard
            </h2>
            <span className="inline-flex items-center gap-1 font-mono text-[10px] text-cerulean-electric">
              <span className="h-1.5 w-1.5 rounded-full bg-cerulean-electric animate-pulseSlow" />
              AUTO-SYNC
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-edge bg-jet font-mono uppercase text-mutedGrey">
                <tr>
                  <th className="px-4 py-2.5">#</th>
                  <th className="px-4 py-2.5">User</th>
                  <th className="px-4 py-2.5 text-right">Solved</th>
                  <th className="px-4 py-2.5 text-right">Score</th>
                  <th className="px-4 py-2.5 text-right">Penalty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-edge">
                {standings.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-mutedGrey">
                      No participants scored yet.
                    </td>
                  </tr>
                ) : (
                  standings.map((row) => (
                    <tr key={row.username} className="hover:bg-obsidian">
                      <td className="px-4 py-2.5 font-mono font-bold text-cerulean-electric">{row.rank}</td>
                      <td className="px-4 py-2.5 font-semibold text-softWhite">@{row.username}</td>
                      <td className="px-4 py-2.5 text-right font-mono">{row.solvedCount}</td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold text-cerulean-electric">{row.score}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-mutedGrey">{row.penaltyMinutes}m</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

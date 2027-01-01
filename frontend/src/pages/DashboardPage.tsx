import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Calendar,
  Clock,
  Flame,
  Swords,
  Trophy,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiRequest, ApiError } from '../services/api';
import type {
  ArenaMatch,
  Contest,
  DailyChallengeResponse,
  DashboardMetrics,
  HeatmapPoint,
  SubmissionSummary,
} from '../types/domain';
import { useAuthStore } from '../store/useAuthStore';
import { useThemeStore } from '../store/useThemeStore';
import { ActivityHeatmap } from '../components/ActivityHeatmap';
import { DifficultyBadge } from '../components/ui/DifficultyBadge';
import { ErrorBanner, LoadingSkeleton } from '../components/ui/StateViews';

const DARK_BAR_COLORS = ['#858078', '#B89B5E', '#D6B875', '#F0D99A'];
const LIGHT_BAR_COLORS = ['#898274', '#D8C69C', '#A88743', '#80652E'];

function formatUtcMidnightCountdown(): string {
  const now = new Date();
  const nextUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0);
  const diffSec = Math.max(0, Math.floor((nextUtc - now.getTime()) / 1000));
  const h = Math.floor(diffSec / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function DashboardPage() {
  const { user, clearSession } = useAuthStore();
  const mode = useThemeStore((s) => s.mode);
  const isDark = mode === 'dark';
  const barColors = isDark ? DARK_BAR_COLORS : LIGHT_BAR_COLORS;
  const [countdown, setCountdown] = useState(formatUtcMidnightCountdown);

  useEffect(() => {
    const id = window.setInterval(() => setCountdown(formatUtcMidnightCountdown()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const metricsQ = useQuery({
    queryKey: ['dashboard-metrics', user?.id],
    queryFn: () => apiRequest<DashboardMetrics>('/analytics/dashboard'),
    enabled: Boolean(user),
    retry: (count, error) => !(error instanceof ApiError && (error.status === 401 || error.status === 403)) && count < 1,
  });

  const dailyQ = useQuery({
    queryKey: ['daily-challenge', user?.id],
    queryFn: () => apiRequest<DailyChallengeResponse>('/problems/daily'),
    enabled: Boolean(user),
  });

  const heatmapQ = useQuery({
    queryKey: ['dashboard-heatmap', user?.id],
    queryFn: () => apiRequest<HeatmapPoint[]>('/analytics/heatmap'),
    enabled: Boolean(user && metricsQ.isSuccess),
  });

  const recentQ = useQuery({
    queryKey: ['recent-submissions', user?.id],
    queryFn: () => apiRequest<SubmissionSummary[]>('/submissions/recent'),
    enabled: Boolean(user && metricsQ.isSuccess),
  });

  const arenaQ = useQuery({
    queryKey: ['arena-live-preview', user?.id],
    queryFn: () => apiRequest<ArenaMatch[]>('/arena/matches'),
    enabled: Boolean(user),
    refetchInterval: 15_000,
  });

  const contestsQ = useQuery({
    queryKey: ['dashboard-contests', user?.id],
    queryFn: () => apiRequest<Contest[]>('/contests'),
    enabled: Boolean(user),
  });

  if (!user) {
    return (
      <div className="cyber-gradient-frame max-w-xl p-8">
        <div className="ca-eyebrow">Access Required</div>
        <h1 className="mt-2 font-display text-3xl font-bold uppercase text-softWhite">
          Sign in to Enter the Arena
        </h1>
        <p className="mt-2 text-sm text-mutedGrey">
          Track rating progression, streaks, submissions, and live competitive duels.
        </p>
        <Link to="/auth/login" className="btn-primary mt-5">Sign In</Link>
      </div>
    );
  }

  if (metricsQ.isLoading) return <LoadingSkeleton rows={6} />;
  if (metricsQ.isError) {
    const err = metricsQ.error;
    const isAuthError = err instanceof ApiError && (err.status === 401 || err.status === 403);
    return (
      <div className="space-y-4">
        <ErrorBanner
          message={err instanceof ApiError ? err.message : 'Could not reach the backend server on port 8080.'}
          onRetry={isAuthError ? undefined : () => metricsQ.refetch()}
        />
        {isAuthError && (
          <div className="flex gap-3">
            <button type="button" onClick={() => clearSession()} className="btn-secondary">Clear Session</button>
            <Link to="/auth/login" className="btn-primary">Sign In Again</Link>
          </div>
        )}
      </div>
    );
  }

  const m = metricsQ.data!;
  const diffData = Object.entries(m.byDifficulty).map(([name, solved]) => ({ name, solved }));
  const duelWins = user.duelWins ?? 0;
  const duelMatches = user.duelMatches ?? 0;
  const duelLosses = Math.max(0, duelMatches - duelWins);
  const winRate = duelMatches > 0 ? Math.round((duelWins * 100) / duelMatches) : 0;
  const xpPct = Math.min(100, Math.round(((m.xp % 250) / 250) * 100));
  const liveRooms = (arenaQ.data ?? []).filter((r) => r.status === 'ACTIVE' || r.status === 'WAITING');
  const upcomingContests = (contestsQ.data ?? []).filter((c) => c.status !== 'PAST').slice(0, 3);

  return (
    <div className="space-y-0">
      {/* SECTION 1 — EDITORIAL WELCOME BAND (8 / 4 Split) */}
      <section className="ca-band pt-2">
        <div className="ca-grid-12 items-stretch">
          <div className="col-span-4 flex flex-col justify-center space-y-4 md:col-span-8 lg:col-span-8">
            <div className="flex flex-wrap items-center gap-3">
              <span className="ca-eyebrow">COMPETE. CODE. CONQUER.</span>
              <span className="inline-flex items-center gap-1.5 border border-edge-strong bg-deep px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-cerulean-electric">
                <Flame className="h-3 w-3" /> {m.currentStreak}D STREAK
              </span>
            </div>
            <h1 className="font-display text-4xl font-bold uppercase leading-[0.98] text-softWhite sm:text-5xl">
              Welcome back, <span className="text-gradient-animated">{user.username}</span>
            </h1>
            <p className="max-w-xl text-sm text-mutedGrey">
              Your next challenge starts here.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link to="/arena" className="btn-primary px-5 py-2.5">
                <Swords className="h-3.5 w-3.5" /> Enter Arena
              </Link>
              <Link to="/problems" className="btn-secondary px-5 py-2.5">
                Continue Solving <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="ca-brushed-metal col-span-4 flex flex-col justify-between rounded-[4px] p-6 md:col-span-8 lg:col-span-4">
            <div className="flex items-center justify-between">
              <span className="ca-eyebrow">Competitive Rating</span>
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-cerulean-electric">
                RANK #{m.globalRank}
              </span>
            </div>
            <div className="ca-stat-num my-4 text-5xl text-gradient-animated">{m.rating}</div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-mutedGrey">
                <span>Level {m.level}</span>
                <span>{m.xp % 250} / 250 XP</span>
              </div>
              <div className="h-1.5 w-full bg-obsidian">
                <div className="h-full bg-cerulean-electric" style={{ width: `${xpPct}%` }} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2 — ASYMMETRIC KPI MOSAIC (6 / 2 / 2 / 2) */}
      <section className="ca-band">
        <div className="ca-grid-12">
          {/* Feature Stat (6 cols) */}
          <div className="ca-hairline-box col-span-4 flex flex-col justify-between p-6 md:col-span-4 lg:col-span-6">
            <div className="flex items-center justify-between">
              <span className="ca-eyebrow">Problems Solved</span>
              <span className="font-mono text-xs text-mutedGrey">{m.acceptanceRate}% AC</span>
            </div>
            <div className="mt-4 flex flex-wrap items-baseline justify-between gap-4">
              <div className="ca-stat-num text-5xl text-softWhite">
                {m.solvedCount}
                <span className="ml-1 text-xl font-normal text-mutedGrey">/{m.totalProblems ?? 50}</span>
              </div>
              <div className="flex gap-4 font-mono text-xs text-mutedGrey">
                <span>E <strong className="text-softWhite">{m.byDifficulty.EASY ?? 0}</strong></span>
                <span>M <strong className="text-softWhite">{m.byDifficulty.MEDIUM ?? 0}</strong></span>
                <span>H <strong className="text-cerulean-electric">{m.byDifficulty.HARD ?? 0}</strong></span>
              </div>
            </div>
            <div className="mt-5 h-2 w-full bg-obsidian">
              <div
                className="h-full bg-cerulean-electric"
                style={{ width: `${Math.min(100, (m.solvedCount / Math.max(1, m.totalProblems ?? 50)) * 100)}%` }}
              />
            </div>
          </div>

          {/* Streak (2 cols) */}
          <div className="ca-hairline-box col-span-4 flex flex-col justify-between p-5 md:col-span-4 lg:col-span-2">
            <span className="ca-eyebrow">Current Streak</span>
            <div className="ca-stat-num my-4 text-4xl text-cerulean-electric">{m.currentStreak}d</div>
            <span className="font-mono text-[11px] text-mutedGrey">Best: {m.longestStreak}d</span>
          </div>

          {/* Rating (2 cols) */}
          <div className="ca-hairline-box col-span-4 flex flex-col justify-between p-5 md:col-span-4 lg:col-span-2">
            <span className="ca-eyebrow">Contests</span>
            <div className="ca-stat-num my-4 text-4xl text-softWhite">{m.contestCount ?? 0}</div>
            <span className="font-mono text-[11px] text-mutedGrey">{m.totalSubmissions} subs</span>
          </div>

          {/* Arena Win Rate (2 cols) */}
          <div className="ca-hairline-box col-span-4 flex flex-col justify-between p-5 md:col-span-4 lg:col-span-2">
            <span className="ca-eyebrow">Arena Win Rate</span>
            <div className="ca-stat-num my-4 text-4xl text-softWhite">{winRate}%</div>
            <span className="font-mono text-[11px] text-mutedGrey">{duelWins}W / {duelLosses}L</span>
          </div>
        </div>
      </section>

      {/* SECTION 3 — WIDE CODING ACTIVITY (8 / 4 Split) */}
      <section className="ca-band">
        <div className="ca-grid-12">
          <div className="col-span-4 space-y-4 md:col-span-8 lg:col-span-8">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold uppercase text-softWhite">Your Coding Activity</h2>
              <span className="ca-eyebrow">UTC Calendar</span>
            </div>
            <div className="ca-hairline-box p-5">
              <ActivityHeatmap points={heatmapQ.data ?? []} />
            </div>
          </div>

          <div className="col-span-4 space-y-4 md:col-span-8 lg:col-span-4">
            <h2 className="font-display text-xl font-bold uppercase text-softWhite">Difficulty Split</h2>
            <div className="ca-hairline-box space-y-4 p-5">
              {([
                { diff: 'EASY' as const, label: 'EASY', color: isDark ? '#858078' : '#898274' },
                { diff: 'MEDIUM' as const, label: 'MEDIUM', color: isDark ? '#B89B5E' : '#A88743' },
                { diff: 'HARD' as const, label: 'HARD', color: isDark ? '#D6B875' : '#80652E' },
              ]).map(({ diff, label, color }) => {
                const solved = m.byDifficulty[diff] ?? 0;
                const total = m.totalByDifficulty?.[diff] ?? 0;
                const pct = total > 0 ? Math.round((solved / total) * 100) : 0;
                return (
                  <div key={diff}>
                    <div className="mb-1 flex items-center justify-between font-mono text-[11px]">
                      <span className="font-bold tracking-wider text-softWhite">{label}</span>
                      <span className="tabular-nums text-mutedGrey">{solved}/{total}</span>
                    </div>
                    <div className="h-1.5 w-full bg-obsidian">
                      <div className="h-full" style={{ width: `${pct}%`, backgroundColor: color }} />
                    </div>
                  </div>
                );
              })}

              <div className="h-24 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={diffData}>
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: isDark ? '#A6A09D' : '#5D5652' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} hide />
                    <Tooltip
                      cursor={{ fill: isDark ? 'rgba(214,184,117,0.12)' : 'rgba(168,135,67,0.10)' }}
                      contentStyle={{
                        backgroundColor: isDark ? '#1B1B1D' : '#FFFFFF',
                        borderRadius: '4px',
                        border: isDark ? '1px solid #35332E' : '1px solid #DDD6C8',
                        color: isDark ? '#F5F1E8' : '#201D17',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="solved" radius={[0, 0, 0, 0]}>
                      {diffData.map((entry, idx) => (
                        <Cell key={entry.name} fill={barColors[idx % barColors.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4 — RECENT SUBMISSIONS + DAILY CHALLENGE (7 / 5 Split) */}
      <section className="ca-band">
        <div className="ca-grid-12">
          <div className="col-span-4 space-y-3 md:col-span-8 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold uppercase text-softWhite">Recent Submissions</h2>
              <Link to="/submissions" className="font-mono text-[11px] font-bold uppercase tracking-wider text-cerulean-electric hover:underline">
                View All →
              </Link>
            </div>
            <div className="border-t border-edge">
              {(recentQ.data ?? []).length === 0 ? (
                <div className="py-8 text-sm text-mutedGrey">
                  No official submissions yet. Solve a problem to record your first entry.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[540px] text-left text-xs">
                    <thead className="border-b border-edge font-mono uppercase tracking-wider text-mutedGrey">
                      <tr>
                        <th className="py-2.5 pr-4">Problem</th>
                        <th className="px-3 py-2.5">Lang</th>
                        <th className="px-3 py-2.5">Status</th>
                        <th className="px-3 py-2.5 text-right">Runtime</th>
                        <th className="py-2.5 pl-3 text-right">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-edge">
                      {(recentQ.data ?? []).slice(0, 6).map((s) => (
                        <tr key={s.id} className="hover:bg-deep">
                          <td className="py-3 pr-4">
                            <Link to={`/problems/${s.problemSlug}`} className="font-semibold text-softWhite hover:text-cerulean-electric">
                              {s.problemTitle}
                            </Link>
                          </td>
                          <td className="px-3 py-3 font-mono text-mutedGrey">{s.language}</td>
                          <td className="px-3 py-3">
                            <span className={`rounded-[3px] px-2 py-0.5 font-mono text-[10px] font-bold ${
                              s.verdict === 'ACCEPTED' ? 'badge-accepted' : s.verdict === 'COMPILATION_ERROR' ? 'badge-berry' : 'badge-error'
                            }`}>
                              {s.verdict.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td className="px-3 py-3 text-right font-mono tabular-nums text-mutedGrey">{s.runtimeMs} ms</td>
                          <td className="py-3 pl-3 text-right font-mono text-mutedGrey">{new Date(s.submittedAt).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          <div className="col-span-4 space-y-3 md:col-span-8 lg:col-span-5">
            <h2 className="font-display text-xl font-bold uppercase text-softWhite">Daily Challenge</h2>
            {dailyQ.data ? (
              <div className="cyber-gradient-frame flex flex-col justify-between gap-5 p-6">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-widest text-cerulean-electric">
                    <span>{dailyQ.data.date}</span>
                    <span className="inline-flex items-center gap-1 text-mutedGrey">
                      <Clock className="h-3 w-3" /> {countdown}
                    </span>
                  </div>
                  <h3 className="font-display text-2xl font-bold text-softWhite">
                    #{String(dailyQ.data.problem.problemNumber).padStart(2, '0')} {dailyQ.data.problem.title}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2">
                    <DifficultyBadge difficulty={dailyQ.data.problem.difficulty} />
                    <span className="font-mono text-xs text-mutedGrey">{dailyQ.data.problem.topics.join(' · ')}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-edge pt-4">
                  <span className="font-mono text-xs text-mutedGrey">
                    AC Rate: <strong className="text-softWhite">{dailyQ.data.problem.acceptanceRate}%</strong>
                  </span>
                  <Link to={`/problems/${dailyQ.data.problem.slug}`} className="btn-primary">
                    Solve Now <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="ca-hairline-box p-6 text-sm text-mutedGrey">Loading daily challenge...</div>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 5 — LIVE ARENA & UPCOMING CONTESTS (6 / 6 Split) */}
      <section className="pt-8">
        <div className="ca-grid-12">
          <div className="col-span-4 space-y-3 md:col-span-8 lg:col-span-6">
            <div className="flex items-center justify-between border-b border-edge pb-3">
              <div className="flex items-center gap-2.5">
                <span className="ca-live-dot" />
                <h2 className="font-display text-xl font-bold uppercase text-softWhite">Live Arena</h2>
              </div>
              <Link to="/arena" className="font-mono text-[11px] font-bold uppercase text-cerulean-electric hover:underline">
                Open Lobby →
              </Link>
            </div>
            {liveRooms.length === 0 ? (
              <div className="ca-hairline-box flex flex-wrap items-center justify-between gap-3 p-5">
                <span className="text-sm text-mutedGrey">No active duels right now. Host a private room.</span>
                <Link to="/arena" className="btn-primary">Create Room</Link>
              </div>
            ) : (
              <div className="divide-y divide-edge border-b border-edge">
                {liveRooms.slice(0, 4).map((room) => (
                  <div key={room.id} className="flex items-center justify-between gap-3 py-3.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-cerulean-electric">{room.roomCode}</span>
                        <span className="font-mono text-[10px] uppercase text-mutedGrey">{room.status}</span>
                      </div>
                      <div className="text-sm font-semibold text-softWhite">
                        @{room.host.username} vs {room.guest ? `@${room.guest.username}` : 'Waiting'}
                      </div>
                    </div>
                    <Link to={`/arena?room=${room.roomCode}`} className="btn-secondary px-3 py-1.5">Join</Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="col-span-4 space-y-3 md:col-span-8 lg:col-span-6">
            <div className="flex items-center justify-between border-b border-edge pb-3">
              <h2 className="flex items-center gap-2 font-display text-xl font-bold uppercase text-softWhite">
                <Trophy className="h-4 w-4 text-cerulean-electric" /> Contests
              </h2>
              <Link to="/contests" className="font-mono text-[11px] font-bold uppercase text-cerulean-electric hover:underline">
                View All →
              </Link>
            </div>
            <div className="divide-y divide-edge border-b border-edge">
              {upcomingContests.map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-4 py-3.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`rounded-[2px] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                        c.status === 'LIVE' ? 'badge-error' : 'badge-berry'
                      }`}>
                        {c.status}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] text-mutedGrey">
                        <Calendar className="h-3 w-3" /> {new Date(c.startTime).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="mt-1 truncate font-display text-sm font-bold text-softWhite">{c.title}</div>
                  </div>
                  <Link to={`/contests/${c.slug}`} className="btn-secondary shrink-0 px-3 py-1.5">
                    {c.registered ? 'Enter' : 'Register'}
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

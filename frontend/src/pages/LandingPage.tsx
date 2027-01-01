import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Swords, Terminal, Trophy } from 'lucide-react';
import { ParticleUniverse } from '../graphics/components/ParticleUniverse';
import { apiRequest } from '../services/api';
import type {
  Contest,
  DailyChallengeResponse,
  LeaderboardEntry,
  PageResponse,
  ProblemSummary,
  PublicStats,
  TopicProgress,
} from '../types/domain';
import { DifficultyBadge } from '../components/ui/DifficultyBadge';
import { ThemeToggle } from '../components/ThemeToggle';
import { BrandMark } from '../components/ui/BrandMark';
import { useAuthStore } from '../store/useAuthStore';

export function LandingPage() {
  const user = useAuthStore((s) => s.user);

  const { data: stats } = useQuery({
    queryKey: ['public-stats'],
    queryFn: () => apiRequest<PublicStats>('/analytics/public-stats'),
  });

  const { data: daily } = useQuery({
    queryKey: ['daily-challenge'],
    queryFn: () => apiRequest<DailyChallengeResponse>('/problems/daily'),
  });

  const { data: featured } = useQuery({
    queryKey: ['featured-problems'],
    queryFn: () => apiRequest<PageResponse<ProblemSummary>>('/problems?size=6'),
  });

  const { data: topics } = useQuery({
    queryKey: ['public-topics'],
    queryFn: () => apiRequest<TopicProgress[]>('/analytics/topics'),
  });

  const { data: contests } = useQuery({
    queryKey: ['public-contests'],
    queryFn: () => apiRequest<Contest[]>('/contests'),
  });

  const { data: top } = useQuery({
    queryKey: ['top-leaderboard'],
    queryFn: () => apiRequest<LeaderboardEntry[]>('/leaderboard'),
  });

  const upcomingContests = (contests ?? []).filter((c) => c.status !== 'PAST').slice(0, 3);

  return (
    <div className="min-h-screen bg-jet text-softWhite">
      {/* Slim Editorial Navbar */}
      <header className="sticky top-0 z-30 border-b border-edge bg-jet/95 backdrop-blur-sm">
        <div className="mx-auto flex h-[54px] max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <BrandMark size={28} />
            <span className="font-display text-sm font-bold uppercase tracking-wider text-softWhite">
              Code<span className="text-cerulean-electric">Arena</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-7 md:flex">
            {[
              { to: '/problems', label: 'Problems' },
              { to: '/contests', label: 'Contests' },
              { to: '/arena', label: 'Arena' },
              { to: '/leaderboard', label: 'Leaderboard' },
              { to: '/discuss', label: 'Discuss' },
              { to: '/learn', label: 'Learn' },
            ].map((item) => (
              <Link key={item.to} to={item.to} className="nav-link-editorial">
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            {user ? (
              <>
                <Link to="/dashboard" className="btn-secondary hidden py-1.5 sm:inline-flex">Dashboard</Link>
                <Link to="/problems" className="btn-primary py-1.5">Start Coding</Link>
              </>
            ) : (
              <>
                <Link to="/auth/login" className="btn-secondary hidden py-1.5 sm:inline-flex">Sign In</Link>
                <Link to="/auth/register" className="btn-primary py-1.5">Start Coding</Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Asymmetric Editorial Hero */}
      <section className="hero-cyber relative overflow-hidden border-b border-edge">
        <ParticleUniverse className="opacity-30" />
        <div className="relative z-10 mx-auto max-w-[1440px] px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <div className="ca-grid-12 items-end">
            <div className="col-span-4 space-y-6 md:col-span-8 lg:col-span-8">
              <div className="inline-flex items-center gap-2.5 border border-edge-strong bg-deep px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-mutedGrey">
                <span className="ca-live-dot" />
                COMPETE. CODE. CONQUER.
              </div>
              <h1 className="font-display text-5xl font-bold uppercase leading-[0.94] tracking-tight text-softWhite sm:text-6xl lg:text-8xl">
                Code Under
                <br />
                <span className="text-gradient-animated">Pressure.</span>
              </h1>
              <p className="max-w-xl text-base text-mutedGrey sm:text-lg">
                An industrial competitive programming arena with isolated multi-language judging, rated global rounds, and real-time 1v1 duels.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link to={daily ? `/problems/${daily.problem.slug}` : '/problems'} className="btn-primary px-6 py-3">
                  <Terminal className="h-4 w-4" /> Start Coding
                </Link>
                <Link to="/problems" className="btn-secondary px-6 py-3">
                  Explore Problems <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/arena" className="btn-rose px-6 py-3">
                  <Swords className="h-4 w-4" /> Enter Arena
                </Link>
              </div>
            </div>

            {/* Right — Stacked Brutalist Stat Column */}
            <div className="col-span-4 md:col-span-8 lg:col-span-4">
              {daily && (
                <Link
                  to={`/problems/${daily.problem.slug}`}
                  className="cyber-gradient-frame block p-6 transition-transform hover:-translate-y-0.5"
                >
                  <div className="ca-eyebrow text-cerulean-electric">Daily Challenge · {daily.date}</div>
                  <div className="mt-2 font-display text-2xl font-bold text-softWhite">
                    #{String(daily.problem.problemNumber).padStart(2, '0')} {daily.problem.title}
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-edge pt-3">
                    <DifficultyBadge difficulty={daily.problem.difficulty} />
                    <span className="font-mono text-xs font-bold uppercase text-cerulean-electric">Solve →</span>
                  </div>
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Full-Width Hairline Metrics Strip */}
      <section className="border-b border-edge bg-deep">
        <div className="mx-auto grid max-w-[1440px] grid-cols-2 divide-x divide-y divide-edge md:grid-cols-4 md:divide-y-0">
          {[
            { label: 'Challenges', value: stats?.totalProblems ?? 50 },
            { label: 'Competitors', value: stats?.totalUsers ?? 7 },
            { label: 'Contests', value: stats?.totalContests ?? 4 },
            { label: 'Arena Matches', value: stats?.totalMatches ?? 0 },
          ].map((item) => (
            <div key={item.label} className="px-6 py-8">
              <div className="ca-eyebrow">{item.label}</div>
              <div className="ca-stat-num mt-2 text-4xl text-softWhite">{item.value}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Challenges & Standings (7 / 5 Split) */}
      <section className="mx-auto max-w-[1440px] border-b border-edge px-4 py-16 sm:px-6 lg:px-8">
        <div className="ca-grid-12">
          <div className="col-span-4 space-y-5 md:col-span-8 lg:col-span-7">
            <div className="flex items-end justify-between border-b border-edge pb-3">
              <h2 className="font-display text-2xl font-bold uppercase text-softWhite">Featured Challenges</h2>
              <Link to="/problems" className="font-mono text-xs font-bold uppercase text-cerulean-electric hover:underline">
                All Problems →
              </Link>
            </div>
            <div className="divide-y divide-edge border-b border-edge">
              {(featured?.items ?? []).map((p) => (
                <Link
                  key={p.id}
                  to={`/problems/${p.slug}`}
                  className="flex items-center justify-between gap-4 py-4 transition-colors hover:bg-deep"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <span className="font-mono text-xs font-bold tabular-nums text-cerulean-electric">
                      {String(p.problemNumber).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate font-display text-base font-bold text-softWhite">{p.title}</div>
                      <div className="font-mono text-[11px] text-mutedGrey">{p.topics.join(' · ')}</div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-4">
                    <span className="hidden font-mono text-xs tabular-nums text-mutedGrey sm:inline">{p.acceptanceRate}%</span>
                    <DifficultyBadge difficulty={p.difficulty} />
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="col-span-4 space-y-5 md:col-span-8 lg:col-span-5">
            <div className="flex items-end justify-between border-b border-edge pb-3">
              <h2 className="flex items-center gap-2 font-display text-2xl font-bold uppercase text-softWhite">
                <Trophy className="h-5 w-5 text-cerulean-electric" /> Standings
              </h2>
              <Link to="/leaderboard" className="font-mono text-xs font-bold uppercase text-cerulean-electric hover:underline">
                Full Board →
              </Link>
            </div>
            <div className="divide-y divide-edge border-b border-edge">
              {(top ?? []).slice(0, 6).map((entry, idx) => (
                <Link
                  key={entry.username}
                  to={`/profile/${entry.username}`}
                  className="flex items-center justify-between py-3.5 hover:bg-deep"
                >
                  <div className="flex items-center gap-3.5">
                    <span className={`font-mono text-sm font-bold tabular-nums ${idx === 0 ? 'text-cerulean-electric' : 'text-mutedGrey'}`}>
                      #{String(entry.rank).padStart(2, '0')}
                    </span>
                    <div>
                      <div className="text-sm font-bold text-softWhite">{entry.fullName}</div>
                      <div className="font-mono text-[11px] text-mutedGrey">@{entry.username}</div>
                    </div>
                  </div>
                  <div className="text-right font-mono">
                    <div className="text-sm font-bold tabular-nums text-softWhite">{entry.rating}</div>
                    <div className="text-[10px] text-mutedGrey">{entry.duelWins}W / {entry.duelMatches}M</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Topics & Upcoming Contests */}
      <section className="mx-auto max-w-[1440px] border-b border-edge px-4 py-16 sm:px-6 lg:px-8">
        <div className="ca-grid-12">
          <div className="col-span-4 space-y-5 md:col-span-8 lg:col-span-6">
            <h2 className="border-b border-edge pb-3 font-display text-2xl font-bold uppercase text-softWhite">
              Popular Topics
            </h2>
            <div className="grid grid-cols-2 gap-px border border-edge bg-edge">
              {(topics ?? []).slice(0, 8).map((t) => (
                <Link
                  key={t.topic}
                  to={`/problems?topic=${encodeURIComponent(t.topic)}`}
                  className="flex items-center justify-between bg-jet px-4 py-3.5 hover:bg-deep"
                >
                  <span className="text-xs font-semibold uppercase tracking-wide text-softWhite">{t.topic}</span>
                  <span className="font-mono text-xs font-bold text-cerulean-electric">{t.total}</span>
                </Link>
              ))}
            </div>
          </div>

          <div className="col-span-4 space-y-5 md:col-span-8 lg:col-span-6">
            <div className="flex items-end justify-between border-b border-edge pb-3">
              <h2 className="font-display text-2xl font-bold uppercase text-softWhite">Upcoming Contests</h2>
              <Link to="/contests" className="font-mono text-xs font-bold uppercase text-cerulean-electric hover:underline">
                All Contests →
              </Link>
            </div>
            <div className="divide-y divide-edge border-b border-edge">
              {upcomingContests.map((c) => (
                <Link key={c.id} to={`/contests/${c.slug}`} className="flex items-center justify-between gap-4 py-4 hover:bg-deep">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`rounded-[2px] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                        c.status === 'LIVE' ? 'badge-error' : 'badge-berry'
                      }`}>{c.status}</span>
                      <span className="font-mono text-[11px] text-mutedGrey">{c.durationMinutes} MIN</span>
                    </div>
                    <div className="mt-1 font-display text-base font-bold text-softWhite">{c.title}</div>
                  </div>
                  <span className="font-mono text-xs font-bold uppercase text-cerulean-electric">→</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Industrial Footer */}
      <footer className="bg-deep py-12 text-mutedGrey">
        <div className="mx-auto grid max-w-[1440px] gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <BrandMark size={26} />
              <span className="font-display text-sm font-bold uppercase tracking-wider text-softWhite">
                Code<span className="text-cerulean-electric">Arena</span>
              </span>
            </div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-mutedGrey">
              COMPETE. CODE. CONQUER.
            </p>
          </div>
          <div className="space-y-2 text-xs">
            <div className="ca-eyebrow mb-2">Platform</div>
            <div><Link to="/problems" className="hover:text-softWhite">Problem Bank</Link></div>
            <div><Link to="/contests" className="hover:text-softWhite">Contests</Link></div>
            <div><Link to="/arena" className="hover:text-softWhite">Arena Battles</Link></div>
            <div><Link to="/leaderboard" className="hover:text-softWhite">Leaderboard</Link></div>
          </div>
          <div className="space-y-2 text-xs">
            <div className="ca-eyebrow mb-2">Community</div>
            <div><Link to="/discuss" className="hover:text-softWhite">Discussions</Link></div>
            <div><Link to="/learn" className="hover:text-softWhite">Roadmaps</Link></div>
            <div><Link to="/submissions" className="hover:text-softWhite">Submissions</Link></div>
          </div>
          <div className="space-y-2 text-xs">
            <div className="ca-eyebrow mb-2">Account</div>
            <div><Link to="/dashboard" className="hover:text-softWhite">Dashboard</Link></div>
            <div><Link to="/profile" className="hover:text-softWhite">Profile</Link></div>
            <div><Link to="/settings" className="hover:text-softWhite">Settings</Link></div>
          </div>
        </div>
        <div className="mx-auto mt-10 flex max-w-[1440px] flex-wrap items-center justify-between gap-4 border-t border-edge px-4 pt-6 font-mono text-[11px] uppercase tracking-wider sm:px-6 lg:px-8">
          <span>© 2026 CodeArena</span>
          <span>Obsidian Gold / Warm Ivory</span>
        </div>
      </footer>
    </div>
  );
}

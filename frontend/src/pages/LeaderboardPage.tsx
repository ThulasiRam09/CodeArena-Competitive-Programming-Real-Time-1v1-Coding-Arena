import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../services/api';
import type { LeaderboardEntry } from '../types/domain';
import { ErrorBanner, LoadingSkeleton } from '../components/ui/StateViews';

const SCOPES = ['GLOBAL', 'WEEKLY', 'MONTHLY', 'FRIENDS', 'COLLEGE'] as const;

export function LeaderboardPage() {
  const [scope, setScope] = useState<(typeof SCOPES)[number]>('GLOBAL');
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['leaderboard'],
    queryFn: () => apiRequest<LeaderboardEntry[]>('/leaderboard'),
  });

  if (isLoading) return <LoadingSkeleton rows={7} />;
  if (isError) return <ErrorBanner message="Could not load leaderboard." onRetry={() => refetch()} />;

  const rows = data ?? [];
  const podium = rows.slice(0, 3);
  const rest = rows.slice(3);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-edge pb-5">
        <div>
          <div className="ca-eyebrow">Competitive Rankings</div>
          <h1 className="mt-1 font-display text-3xl font-bold uppercase text-softWhite sm:text-4xl">
            Global <span className="text-cerulean-electric">Leaderboard</span>
          </h1>
        </div>
        <div className="flex flex-wrap gap-1">
          {SCOPES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setScope(s)}
              className={`rounded-[3px] border px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider ${
                scope === s
                  ? 'border-cerulean-electric bg-cerulean-electric text-white'
                  : 'border-edge-strong bg-deep text-mutedGrey hover:text-softWhite'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {scope !== 'GLOBAL' && (
        <div className="border-l-2 border-cerulean-electric bg-deep px-4 py-2 font-mono text-xs text-mutedGrey">
          Showing global standings — dedicated server-side {scope} filtering can be wired when backend endpoints are added.
        </div>
      )}

      {/* 3-Tier Esports Podium */}
      {podium.length > 0 && (
        <div className="ca-grid-12 items-end">
          {podium.map((entry, idx) => (
            <Link
              key={entry.username}
              to={`/profile/${entry.username}`}
              className={`col-span-4 block p-6 md:col-span-4 ${
                idx === 0 ? 'ca-brushed-metal cyber-gradient-frame lg:-order-none' : 'ca-hairline-box hover:border-cerulean-electric'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`font-mono text-xs font-bold uppercase tracking-widest ${idx === 0 ? 'text-cerulean-electric' : 'text-mutedGrey'}`}>
                  RANK #{String(entry.rank).padStart(2, '0')}
                </span>
                <span className="font-mono text-[10px] uppercase text-mutedGrey">LV {entry.level}</span>
              </div>
              <div className="mt-4 font-display text-2xl font-bold text-softWhite">{entry.fullName}</div>
              <div className="font-mono text-xs text-mutedGrey">@{entry.username} · {entry.country}</div>
              <div className="mt-6 flex items-baseline justify-between border-t border-edge pt-4">
                <span className={`ca-stat-num text-4xl ${idx === 0 ? 'text-cerulean-electric' : 'text-softWhite'}`}>
                  {entry.rating}
                </span>
                <span className="font-mono text-xs text-mutedGrey">{entry.winRate}% WIN</span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Editorial Hairline Ranking Table */}
      <div className="overflow-x-auto border-t border-edge">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-edge font-mono text-[10px] uppercase tracking-widest text-mutedGrey">
            <tr>
              <th className="w-16 py-3 pr-4">Rank</th>
              <th className="px-4 py-3">Competitor</th>
              <th className="px-4 py-3 text-right">Rating</th>
              <th className="px-4 py-3 text-right">Solved</th>
              <th className="px-4 py-3 text-right">Duels</th>
              <th className="py-3 pl-4 text-right">Win Rate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-edge border-b border-edge">
            {(rest.length > 0 ? rest : rows).map((r) => (
              <tr key={r.username} className="hover:bg-deep">
                <td className="py-3.5 pr-4 font-mono text-xs font-bold tabular-nums text-mutedGrey">
                  #{String(r.rank).padStart(2, '0')}
                </td>
                <td className="px-4 py-3.5">
                  <Link to={`/profile/${r.username}`} className="font-bold text-softWhite hover:text-cerulean-electric">
                    {r.fullName}
                  </Link>
                  <div className="font-mono text-[11px] text-mutedGrey">@{r.username} · {r.country}</div>
                </td>
                <td className="px-4 py-3.5 text-right font-mono font-bold tabular-nums text-softWhite">{r.rating}</td>
                <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-mutedGrey">{r.solvedCount}</td>
                <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-mutedGrey">{r.duelWins}/{r.duelMatches}</td>
                <td className="py-3.5 pl-4 text-right font-mono text-xs font-bold tabular-nums text-cerulean-electric">{r.winRate}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

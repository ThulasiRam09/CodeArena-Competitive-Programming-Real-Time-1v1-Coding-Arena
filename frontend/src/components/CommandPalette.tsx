import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Code2, Search, User, X } from 'lucide-react';
import { apiRequest } from '../services/api';
import type { SearchResults } from '../types/domain';
import { DifficultyBadge } from './ui/DifficultyBadge';

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const { data, isFetching } = useQuery({
    queryKey: ['search', query],
    queryFn: () => apiRequest<SearchResults>(`/search?q=${encodeURIComponent(query)}`),
    enabled: open && query.trim().length > 0,
  });

  if (!open) return null;

  const go = (path: string) => {
    navigate(path);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-4 pt-20 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="cyber-gradient-frame w-full max-w-lg shadow-cyber"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cyber-frame-inner overflow-hidden">
          <div className="flex items-center gap-2.5 border-b border-edge px-4 py-3.5">
            <Search className="h-4 w-4 text-cerulean-electric" strokeWidth={1.75} />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search problems, topics, or competitors..."
              className="w-full bg-transparent text-sm text-softWhite outline-none placeholder:text-mutedGrey"
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close search"
              className="rounded p-1 text-mutedGrey hover:bg-obsidian hover:text-softWhite"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>

          <div className="max-h-80 overflow-y-auto p-2">
            {!query.trim() && (
              <div className="px-3 py-6 text-sm text-mutedGrey">
                Type a problem title, topic (e.g. <code className="font-mono text-cerulean-electric">Graphs</code>), or username.
              </div>
            )}
            {isFetching && (
              <div className="px-3 py-4 text-sm text-mutedGrey">Scanning CodeArena...</div>
            )}
            {data && data.problems.length === 0 && data.users.length === 0 && (
              <div className="px-3 py-6 text-sm text-mutedGrey">No matches found for &ldquo;{query}&rdquo;.</div>
            )}
            {data && data.problems.length > 0 && (
              <div className="mb-2">
                <div className="px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-cerulean-electric">
                  Problems
                </div>
                {data.problems.map((p) => (
                  <button
                    key={p.slug}
                    type="button"
                    onClick={() => go(`/problems/${p.slug}`)}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-softWhite transition-colors hover:bg-cerulean-dim"
                  >
                    <span className="flex items-center gap-2">
                      <Code2 className="h-4 w-4 text-mutedGrey" strokeWidth={1.75} />
                      <span className="font-mono text-xs tabular-nums text-cerulean-electric">#{p.problemNumber}</span>
                      <span>{p.title}</span>
                    </span>
                    <DifficultyBadge difficulty={p.difficulty} />
                  </button>
                ))}
              </div>
            )}
            {data && data.users.length > 0 && (
              <div>
                <div className="px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-neonRose-soft">
                  Competitors
                </div>
                {data.users.map((u) => (
                  <button
                    key={u.username}
                    type="button"
                    onClick={() => go(`/profile/${u.username}`)}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-softWhite transition-colors hover:bg-neonRose-dim"
                  >
                    <span className="flex items-center gap-2">
                      <User className="h-4 w-4 text-mutedGrey" strokeWidth={1.75} />
                      <span>{u.fullName}</span>
                      <span className="font-mono text-xs text-mutedGrey">@{u.username}</span>
                    </span>
                    <span className="font-mono text-xs font-semibold tabular-nums text-cerulean-electric">{u.rating}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

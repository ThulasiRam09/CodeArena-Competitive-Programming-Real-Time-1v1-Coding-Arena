import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Bookmark, BookOpen, ListChecks } from 'lucide-react';
import { apiRequest } from '../services/api';
import type { TopicProgress } from '../types/domain';
import { useAuthStore } from '../store/useAuthStore';

const PATHS = [
  { title: 'Programming Fundamentals', lessons: 12, topic: 'Arrays', desc: 'Complexity analysis, I/O patterns, loops, recursion, and clean problem decomposition.' },
  { title: 'Java 21 Mastery', lessons: 14, topic: 'Stacks', desc: 'Collections, fast BufferedReader I/O, custom comparators, and memory-safe coding.' },
  { title: 'Core Data Structures', lessons: 18, topic: 'Trees', desc: 'Linked lists, stacks, queues, hash maps, BSTs, AVL trees, and B-Trees.' },
  { title: 'Dynamic Programming', lessons: 16, topic: 'Dynamic Programming', desc: 'Memoization, tabulation, knapsack transitions, LIS, and interval DP.' },
  { title: 'Graph Algorithms', lessons: 15, topic: 'Graphs', desc: 'BFS, DFS, topological sorting, Dijkstra shortest paths, and union-find.' },
  { title: 'SQL & Database Systems', lessons: 10, topic: 'SQL', desc: 'Window functions, CTEs, indexing intuition, and analytical query design.' },
];

export function LearnPage() {
  const user = useAuthStore((s) => s.user);
  const topicsQ = useQuery({
    queryKey: ['topics-progress', user?.id],
    queryFn: () => apiRequest<TopicProgress[]>('/analytics/topics'),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-softWhite">
            Learning <span className="text-gradient-animated">Roadmaps</span>
          </h1>
          <p className="mt-1 text-sm text-mutedGrey">
            Track topic-wise mastery and jump straight into your bookmarks or revision list.
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/problems?status=bookmarked" className="btn-secondary px-3 py-1.5 text-xs">
            <Bookmark className="h-3.5 w-3.5 text-neonRose" /> Bookmarks
          </Link>
          <Link to="/problems?status=revision" className="btn-secondary px-3 py-1.5 text-xs">
            <ListChecks className="h-3.5 w-3.5 text-cerulean-electric" /> Revision List
          </Link>
        </div>
      </div>

      {/* Topic-wise Learning Progress */}
      <section className="surface-card space-y-4 p-6">
        <h2 className="font-display text-lg font-bold text-softWhite">Topic-wise Progress</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(topicsQ.data ?? []).map((t) => {
            const pct = t.total > 0 ? Math.round((t.solved / t.total) * 100) : 0;
            return (
              <Link
                key={t.topic}
                to={`/problems?topic=${encodeURIComponent(t.topic)}`}
                className="rounded-lg border border-edge bg-jet p-3.5 hover:border-cerulean-electric"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-softWhite">{t.topic}</span>
                  <span className="font-mono tabular-nums text-cerulean-electric">
                    {t.solved}/{t.total} ({pct}%)
                  </span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-deep">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cerulean via-cerulean-electric to-neonRose"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        {PATHS.map((p, idx) => (
          <div key={p.title} className="surface-card-hover flex flex-col justify-between gap-4 p-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-mutedGrey">
                <span className={`font-mono font-semibold tabular-nums ${idx % 2 === 0 ? 'text-cerulean-electric' : 'text-neonRose'}`}>
                  TRACK {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="flex items-center gap-1 font-mono tabular-nums">
                  <BookOpen className="h-3.5 w-3.5" strokeWidth={1.75} />
                  {p.lessons} lessons
                </span>
              </div>
              <h2 className="font-display text-xl font-bold text-softWhite">{p.title}</h2>
              <p className="text-sm leading-relaxed text-mutedGrey">{p.desc}</p>
            </div>
            <Link
              to={`/problems?topic=${encodeURIComponent(p.topic)}`}
              className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-cerulean-electric hover:underline"
            >
              Practice {p.topic}
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

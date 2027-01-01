import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Heart, MessageSquare, Plus, Send } from 'lucide-react';
import { apiRequest, ApiError } from '../services/api';
import { discussionSchema } from '../schemas/auth';
import type { Discussion, DiscussionReply } from '../types/domain';
import { useAuthStore } from '../store/useAuthStore';
import { ErrorBanner, LoadingSkeleton } from '../components/ui/StateViews';

const CATEGORIES = ['ALL', 'DSA', 'Java', 'Python', 'C++', 'Competitive Programming', 'Interview Prep'];

function ThreadReplies({ discussionId }: { discussionId: string }) {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const [body, setBody] = useState('');

  const repliesQ = useQuery({
    queryKey: ['discussion-replies', discussionId],
    queryFn: () => apiRequest<DiscussionReply[]>(`/discussions/${discussionId}/replies`),
  });

  const addMutation = useMutation({
    mutationFn: () =>
      apiRequest<DiscussionReply>(`/discussions/${discussionId}/replies`, {
        method: 'POST',
        body: JSON.stringify({ body: body.trim() }),
      }),
    onSuccess: () => {
      setBody('');
      queryClient.invalidateQueries({ queryKey: ['discussion-replies', discussionId] });
      queryClient.invalidateQueries({ queryKey: ['discussions'] });
    },
  });

  return (
    <div className="mt-3 space-y-3 border-t border-edge pt-3">
      {repliesQ.isLoading ? (
        <div className="font-mono text-xs text-mutedGrey">Loading replies...</div>
      ) : (repliesQ.data ?? []).length === 0 ? (
        <div className="text-xs text-mutedGrey">No replies yet. Start the conversation!</div>
      ) : (
        <div className="space-y-2">
          {(repliesQ.data ?? []).map((r) => (
            <div key={r.id} className="rounded-lg border border-edge bg-jet p-3 text-xs">
              <div className="flex items-center justify-between text-mutedGrey">
                <span className="font-mono font-semibold text-cerulean-electric">@{r.authorUsername}</span>
                <span className="font-mono">{new Date(r.createdAt).toLocaleString()}</span>
              </div>
              <p className="mt-1 text-softWhite">{r.body}</p>
            </div>
          ))}
        </div>
      )}

      {user && (
        <div className="flex gap-2">
          <input
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write a reply..."
            className="input-field py-1.5 text-xs"
          />
          <button
            type="button"
            disabled={body.trim().length < 2 || addMutation.isPending}
            onClick={() => addMutation.mutate()}
            className="btn-primary shrink-0 px-3 py-1.5 text-xs"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export function DiscussPage() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const [category, setCategory] = useState('ALL');
  const [creating, setCreating] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [postCategory, setPostCategory] = useState('DSA');
  const [body, setBody] = useState('');
  const [error, setError] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['discussions', category],
    queryFn: () => apiRequest<Discussion[]>(`/discussions?category=${encodeURIComponent(category)}`),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest<Discussion>('/discussions', {
        method: 'POST',
        body: JSON.stringify({ title, category: postCategory, body }),
      }),
    onSuccess: () => {
      setTitle(''); setBody(''); setCreating(false); setError('');
      queryClient.invalidateQueries({ queryKey: ['discussions'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Could not publish post.'),
  });

  const likeMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/discussions/${id}/like`, { method: 'POST' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['discussions'] }),
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const parsed = discussionSchema.safeParse({ title, category: postCategory, body });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid discussion post.');
      return;
    }
    createMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-softWhite">
            Community <span className="text-gradient-animated">Discuss</span>
          </h1>
          <p className="mt-1 text-sm text-mutedGrey">
            Share approaches, complexity notes, replies, and contest reflections.
          </p>
        </div>
        {user && (
          <button type="button" onClick={() => setCreating((v) => !v)} className="btn-primary">
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            New Thread
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              category === c
                ? 'border-cerulean-electric/60 bg-cerulean-dim text-cerulean-electric'
                : 'border-edge-strong bg-deep text-mutedGrey hover:text-softWhite'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {creating && (
        <form onSubmit={handleSubmit} className="surface-card space-y-3 p-5">
          {error && <ErrorBanner message={error} />}
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Thread title"
              className="input-field sm:col-span-2"
            />
            <select value={postCategory} onChange={(e) => setPostCategory(e.target.value)} className="input-field">
              {CATEGORIES.filter((c) => c !== 'ALL').map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <textarea
            rows={4}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Share your algorithm breakdown, edge cases, or question..."
            className="input-field"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreating(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={createMutation.isPending} className="btn-primary">
              {createMutation.isPending ? 'Publishing...' : 'Publish'}
            </button>
          </div>
        </form>
      )}

      {isLoading && <LoadingSkeleton rows={4} />}
      {isError && <ErrorBanner message="Failed to load discussions." onRetry={() => refetch()} />}

      <div className="space-y-4">
        {(data ?? []).map((d) => (
          <article key={d.id} className="surface-card space-y-3 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-mutedGrey">
              <div className="flex items-center gap-2">
                <span className="rounded-md border border-cerulean/40 bg-cerulean-dim px-2 py-0.5 font-mono text-[10px] font-semibold text-cerulean-electric">
                  {d.category}
                </span>
                <span className="font-mono text-softWhite">@{d.authorUsername}</span>
                <span className="font-mono tabular-nums text-cerulean-electric">({d.authorRating})</span>
              </div>
              <span className="font-mono tabular-nums">{new Date(d.createdAt).toLocaleDateString()}</span>
            </div>
            <h2 className="font-display text-lg font-bold text-softWhite">{d.title}</h2>
            <p className="text-sm leading-relaxed text-mutedGrey">{d.body}</p>
            <div className="flex items-center gap-4 pt-1 text-xs text-mutedGrey">
              <button
                type="button"
                disabled={!user}
                onClick={() => likeMutation.mutate(d.id)}
                className="inline-flex items-center gap-1.5 transition-colors hover:text-neonRose disabled:opacity-50"
              >
                <Heart className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span className="font-mono tabular-nums">{d.likes}</span>
              </button>
              <button
                type="button"
                onClick={() => setExpandedId((cur) => (cur === d.id ? null : d.id))}
                className="inline-flex items-center gap-1.5 hover:text-cerulean-electric"
              >
                <MessageSquare className="h-3.5 w-3.5 text-cerulean-electric" strokeWidth={1.75} />
                <span className="font-mono tabular-nums">{d.replies} replies</span>
              </button>
            </div>
            {expandedId === d.id && <ThreadReplies discussionId={d.id} />}
          </article>
        ))}
      </div>
    </div>
  );
}

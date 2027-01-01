import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Award,
  Edit3,
  Flame,
  Lock,
  Save,
  Swords,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import { apiRequest, ApiError } from '../services/api';
import type {
  AchievementBadge,
  Difficulty,
  HeatmapPoint,
  SubmissionSummary,
  User,
} from '../types/domain';
import { useAuthStore } from '../store/useAuthStore';
import { ActivityHeatmap } from '../components/ActivityHeatmap';
import { ErrorBanner, LoadingSkeleton } from '../components/ui/StateViews';

interface ProfileResponse {
  privateProfile: boolean;
  user: User;
  solvedCount: number;
  totalSubmissions: number;
  acceptanceRate: number;
  contestCount: number;
  currentStreak: number;
  longestStreak: number;
  byDifficulty: Partial<Record<Difficulty, number>>;
  languages: Array<{ language: string; count: number }>;
  recentSubmissions: SubmissionSummary[];
  heatmap: HeatmapPoint[];
  achievements: AchievementBadge[];
}

export function ProfilePage() {
  const { username } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user: currentUser, accessToken, refreshToken, setSession } = useAuthStore();
  const targetUsername = username ?? currentUser?.username;
  const isOwnProfile = Boolean(currentUser && targetUsername && targetUsername.toLowerCase() === currentUser.username.toLowerCase());

  const [editing, setEditing] = useState(false);
  const [editError, setEditError] = useState('');
  const [form, setForm] = useState({
    username: '',
    fullName: '',
    avatarUrl: '',
    bio: '',
    country: '',
    university: '',
    preferredLanguage: 'java',
    publicProfile: true,
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['profile', targetUsername, currentUser?.id],
    queryFn: () => apiRequest<ProfileResponse>(`/users/${targetUsername}`),
    enabled: Boolean(targetUsername),
  });

  const updateMutation = useMutation({
    mutationFn: () =>
      apiRequest<User>('/users/me', {
        method: 'PATCH',
        body: JSON.stringify(form),
      }),
    onSuccess: (updatedUser) => {
      if (accessToken && refreshToken) {
        setSession({
          accessToken,
          refreshToken,
          expiresInMs: 900000,
          user: updatedUser,
        });
      }
      setEditError('');
      setEditing(false);
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      if (username && username.toLowerCase() !== updatedUser.username.toLowerCase()) {
        navigate(`/profile/${updatedUser.username}`, { replace: true });
      }
    },
    onError: (err) => setEditError(err instanceof ApiError ? err.message : 'Failed to update profile.'),
  });

  const startEdit = () => {
    if (!data) return;
    setForm({
      username: data.user.username,
      fullName: data.user.fullName,
      avatarUrl: data.user.avatarUrl ?? '',
      bio: data.user.bio ?? '',
      country: data.user.country ?? '',
      university: data.user.university ?? '',
      preferredLanguage: data.user.preferredLanguage ?? 'java',
      publicProfile: data.user.publicProfile,
    });
    setEditError('');
    setEditing(true);
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    updateMutation.mutate();
  };

  if (!targetUsername) {
    return (
      <div className="surface-card max-w-lg p-8">
        <h1 className="font-display text-2xl font-bold text-softWhite">Profile</h1>
        <p className="mt-2 text-sm text-mutedGrey">Sign in to view your stats, achievements, and profile settings.</p>
        <Link to="/auth/login" className="btn-primary mt-4">Sign in</Link>
      </div>
    );
  }

  if (isLoading) return <LoadingSkeleton rows={5} />;
  if (isError || !data) return <ErrorBanner message="Could not load profile." onRetry={() => refetch()} />;

  const { user, solvedCount, totalSubmissions, acceptanceRate, contestCount, currentStreak, longestStreak } = data;
  const xpIntoLevel = user.xp % 250;

  if (data.privateProfile) {
    return (
      <div className="surface-card mx-auto max-w-lg p-8 text-center">
        <Lock className="mx-auto h-10 w-10 text-cerulean-electric" />
        <h1 className="mt-3 font-display text-2xl font-bold text-softWhite">@{user.username}</h1>
        <p className="mt-2 text-sm text-mutedGrey">
          This user has set their profile visibility to private.
        </p>
        <Link to="/leaderboard" className="btn-secondary mt-5 text-xs">Back to Leaderboard</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="banner-cyber surface-card flex flex-wrap items-start justify-between gap-6 p-6">
        <div className="space-y-2">
          <div className="flex items-center gap-4">
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.fullName}
                className="h-14 w-14 rounded-xl border border-cerulean-electric/50 object-cover shadow-glowBlue"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-cerulean-electric/50 bg-cerulean-dim font-mono text-lg font-bold text-cerulean-electric shadow-glowBlue">
                {user.fullName.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-bold text-softWhite">{user.fullName}</h1>
                {!user.publicProfile && (
                  <span className="inline-flex items-center gap-1 rounded border border-edge-strong bg-jet px-2 py-0.5 font-mono text-[10px] text-mutedGrey">
                    <Lock className="h-3 w-3" /> Private
                  </span>
                )}
              </div>
              <div className="font-mono text-xs text-mutedGrey">
                @{user.username} · {user.country} {user.university ? `· ${user.university}` : ''} · Prefers {user.preferredLanguage}
              </div>
            </div>
          </div>
          {user.bio && <p className="max-w-xl text-sm text-mutedGrey">{user.bio}</p>}
        </div>

        <div className="flex w-full max-w-xs flex-col items-end gap-3">
          {isOwnProfile && (
            <button type="button" onClick={startEdit} className="btn-secondary px-3 py-1.5 text-xs">
              <Edit3 className="h-3.5 w-3.5 text-cerulean-electric" />
              Edit Profile &amp; Privacy
            </button>
          )}
          <div className="w-full space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-softWhite">Level {user.level}</span>
              <span className="font-mono tabular-nums text-cerulean-electric">{xpIntoLevel}/250 XP</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-jet ring-1 ring-edge">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cerulean via-cerulean-electric to-neonRose transition-all duration-300"
                style={{ width: `${Math.min(100, (xpIntoLevel / 250) * 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Edit Profile Form */}
      {editing && (
        <form onSubmit={handleSave} className="surface-card space-y-4 p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-softWhite">Edit Profile</h2>
            <button type="button" onClick={() => setEditing(false)} className="text-mutedGrey hover:text-softWhite">
              <X className="h-4 w-4" />
            </button>
          </div>
          {editError && <ErrorBanner message={editError} />}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-mutedGrey">Username</label>
              <input value={form.username} onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-mutedGrey">Full Name</label>
              <input value={form.fullName} onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-mutedGrey">Profile Image URL</label>
              <input value={form.avatarUrl} onChange={(e) => setForm((f) => ({ ...f, avatarUrl: e.target.value }))} placeholder="https://..." className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-mutedGrey">Preferred Language</label>
              <select value={form.preferredLanguage} onChange={(e) => setForm((f) => ({ ...f, preferredLanguage: e.target.value }))} className="input-field">
                <option value="java">Java</option>
                <option value="python">Python</option>
                <option value="c">C</option>
                <option value="cpp">C++</option>
                <option value="javascript">JavaScript</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-mutedGrey">Country</label>
              <input value={form.country} onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-mutedGrey">University / Organization</label>
              <input value={form.university} onChange={(e) => setForm((f) => ({ ...f, university: e.target.value }))} className="input-field" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-mutedGrey">Bio</label>
            <textarea rows={2} value={form.bio} onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))} className="input-field" />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs text-softWhite">
              <input
                type="checkbox"
                checked={form.publicProfile}
                onChange={(e) => setForm((f) => ({ ...f, publicProfile: e.target.checked }))}
                className="accent-[rgb(var(--ca-accent-rgb))]"
              />
              Public profile (visible to other competitors)
            </label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setEditing(false)} className="btn-secondary px-3 py-1.5 text-xs">Cancel</button>
              <button type="submit" disabled={updateMutation.isPending} className="btn-primary px-4 py-1.5 text-xs">
                <Save className="h-3.5 w-3.5" />
                {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Rating', value: user.rating, icon: Award, color: 'text-cerulean-electric' },
          { label: 'Solved / Submissions', value: `${solvedCount} (${acceptanceRate}% AC)`, icon: Target, color: 'text-softWhite' },
          { label: 'Duels / Contests', value: `${user.duelWins}W · ${contestCount}C`, icon: Swords, color: 'text-cerulean-electric' },
          { label: 'Streak', value: `${currentStreak}d (max ${longestStreak}d)`, icon: Flame, color: 'text-neonRose-soft' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="surface-card-hover flex items-start justify-between p-5">
            <div>
              <div className="text-xs text-mutedGrey">{label}</div>
              <div className={`mt-1.5 font-mono text-lg font-bold tabular-nums ${color}`}>{value}</div>
            </div>
            <Icon className="h-4 w-4 text-mutedGrey" strokeWidth={1.75} />
          </div>
        ))}
      </div>

      {/* Heatmap & Language breakdown */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="surface-card p-6 lg:col-span-8">
          <h2 className="mb-3 font-display text-lg font-bold text-softWhite">Activity Calendar</h2>
          <ActivityHeatmap points={data.heatmap ?? []} />
        </section>
        <section className="surface-card space-y-3 p-6 lg:col-span-4">
          <h2 className="font-display text-lg font-bold text-softWhite">Languages Used</h2>
          <div className="font-mono text-xs text-mutedGrey">{totalSubmissions} total official submissions</div>
          {(data.languages ?? []).length === 0 ? (
            <p className="text-xs text-mutedGrey">No language stats yet.</p>
          ) : (
            <div className="space-y-2 pt-1">
              {data.languages.map((lang) => (
                <div key={lang.language} className="flex items-center justify-between rounded-lg border border-edge bg-jet px-3 py-2 font-mono text-xs">
                  <span className="capitalize text-softWhite">{lang.language}</span>
                  <span className="font-bold text-cerulean-electric">{lang.count}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Achievements */}
      <section className="surface-card space-y-4 p-6">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-softWhite">
            <Trophy className="h-5 w-5 text-neonRose" />
            Achievements
          </h2>
          <span className="font-mono text-xs text-mutedGrey">Persisted from live milestones</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(data.achievements ?? []).map((badge) => (
            <div
              key={badge.code}
              className={`rounded-lg border p-4 ${
                badge.unlocked ? 'border-neonRose/45 bg-neonRose-dim' : 'border-edge bg-jet opacity-55'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-bold text-softWhite">{badge.title}</span>
                <span
                  className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                    badge.unlocked ? 'border-neonRose/50 bg-deep text-neonRose' : 'border-edge-strong bg-deep text-mutedGrey'
                  }`}
                >
                  {badge.unlocked ? 'UNLOCKED' : 'LOCKED'}
                </span>
              </div>
              <p className="mt-1 text-xs text-mutedGrey">{badge.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Activity */}
      <section className="surface-card overflow-hidden">
        <div className="border-b border-edge px-6 py-4">
          <h2 className="font-display text-lg font-bold text-softWhite">Recent Activity</h2>
        </div>
        {(data.recentSubmissions ?? []).length === 0 ? (
          <div className="p-6 text-sm text-mutedGrey">No recent official submissions yet.</div>
        ) : (
          <div className="divide-y divide-edge">
            {data.recentSubmissions.map((s) => (
              <Link key={s.id} to={`/problems/${s.problemSlug}`} className="flex items-center justify-between px-6 py-3 text-sm hover:bg-obsidian">
                <div>
                  <div className="font-semibold text-softWhite">#{s.problemNumber} {s.problemTitle}</div>
                  <div className="font-mono text-xs text-mutedGrey">{s.language} · {new Date(s.submittedAt).toLocaleString()}</div>
                </div>
                <span className={`rounded px-2 py-0.5 font-mono text-[10px] font-semibold ${
                  s.verdict === 'ACCEPTED' ? 'badge-accepted' : 'badge-error'
                }`}>
                  {s.verdict}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Clock,
  Copy,
  Flag,
  Link2,
  Play,
  Swords,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { apiRequest, ApiError } from '../services/api';
import type { ArenaMatch, Difficulty, PageResponse, ProblemSummary } from '../types/domain';
import { useAuthStore } from '../store/useAuthStore';
import { DifficultyBadge } from '../components/ui/DifficultyBadge';
import { ErrorBanner } from '../components/ui/StateViews';

function formatCountdown(startedAt: string | null, durationSeconds: number): string {
  if (!startedAt) return `${Math.floor(durationSeconds / 60)}:00`;
  const endMs = new Date(startedAt).getTime() + durationSeconds * 1000;
  const remainSec = Math.max(0, Math.floor((endMs - Date.now()) / 1000));
  const m = Math.floor(remainSec / 60);
  const s = remainSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ArenaPage() {
  const user = useAuthStore((s) => s.user);
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const [difficulty, setDifficulty] = useState<Difficulty>('EASY');
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [roomName, setRoomName] = useState('');
  const [selectedProblemIds, setSelectedProblemIds] = useState<string[]>([]);
  const [roomInput, setRoomInput] = useState(() => (searchParams.get('room') ?? '').toUpperCase());
  const [activeMatch, setActiveMatch] = useState<ArenaMatch | null>(null);
  const [copiedNotice, setCopiedNotice] = useState('');
  const [tick, setTick] = useState(0);
  const [error, setError] = useState('');
  const stompRef = useRef<Client | null>(null);

  useEffect(() => {
    if (activeMatch?.status !== 'ACTIVE') return;
    const timer = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(timer);
  }, [activeMatch?.status]);
  void tick;

  const matchesQ = useQuery({
    queryKey: ['arena-matches', user?.id],
    queryFn: () => apiRequest<ArenaMatch[]>('/arena/matches'),
    refetchInterval: 8000,
  });

  const problemPickerQ = useQuery({
    queryKey: ['arena-problem-picker'],
    queryFn: () => apiRequest<PageResponse<ProblemSummary>>('/problems?size=30'),
  });

  useEffect(() => {
    if (!activeMatch?.roomCode) return;

    const client = new Client({
      webSocketFactory: () => new SockJS('/ws'),
      reconnectDelay: 3000,
      onConnect: () => {
        client.subscribe(`/topic/arena/${activeMatch.roomCode}`, (frame) => {
          const updated = JSON.parse(frame.body) as ArenaMatch;
          setActiveMatch(updated);
          queryClient.invalidateQueries({ queryKey: ['arena-matches'] });
        });
      },
    });
    client.activate();
    stompRef.current = client;

    return () => {
      client.deactivate();
      stompRef.current = null;
    };
  }, [activeMatch?.roomCode, queryClient]);

  const toggleProblemChoice = (id: string) => {
    setSelectedProblemIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length >= 3
          ? prev
          : [...prev, id],
    );
  };

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest<ArenaMatch>('/arena/rooms', {
        method: 'POST',
        body: JSON.stringify({
          difficulty,
          mode: 'CHALLENGE_FRIENDS',
          durationMinutes,
          roomName: roomName.trim() || undefined,
          problemIds: selectedProblemIds.length > 0 ? selectedProblemIds : undefined,
        }),
      }),
    onSuccess: (m) => {
      setError('');
      setActiveMatch(m);
      setRoomName('');
      setSelectedProblemIds([]);
      queryClient.invalidateQueries({ queryKey: ['arena-matches'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Could not create room.'),
  });

  const matchmakeMutation = useMutation({
    mutationFn: () =>
      apiRequest<ArenaMatch>('/arena/matchmaking/join', {
        method: 'POST',
        body: JSON.stringify({ difficulty }),
      }),
    onSuccess: (m) => { setError(''); setActiveMatch(m); queryClient.invalidateQueries({ queryKey: ['arena-matches'] }); },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Matchmaking failed.'),
  });

  const joinMutation = useMutation({
    mutationFn: (code: string) =>
      apiRequest<ArenaMatch>(`/arena/rooms/${encodeURIComponent(code.trim())}/join`, { method: 'POST' }),
    onSuccess: (m) => { setError(''); setActiveMatch(m); setRoomInput(''); queryClient.invalidateQueries({ queryKey: ['arena-matches'] }); },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Room not found or full.'),
  });

  const startMutation = useMutation({
    mutationFn: (code: string) =>
      apiRequest<ArenaMatch>(`/arena/rooms/${encodeURIComponent(code)}/start`, { method: 'POST' }),
    onSuccess: (m) => { setError(''); setActiveMatch(m); queryClient.invalidateQueries({ queryKey: ['arena-matches'] }); },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Could not start room.'),
  });

  const finishMutation = useMutation({
    mutationFn: (code: string) =>
      apiRequest<ArenaMatch>(`/arena/rooms/${encodeURIComponent(code)}/finish`, { method: 'POST' }),
    onSuccess: (m) => { setError(''); setActiveMatch(m); queryClient.invalidateQueries({ queryKey: ['arena-matches'] }); },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Could not finish room.'),
  });

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedNotice('Room code copied');
    window.setTimeout(() => setCopiedNotice(''), 2000);
  };

  const copyInviteLink = (code: string) => {
    const url = `${window.location.origin}/arena?room=${encodeURIComponent(code)}`;
    navigator.clipboard.writeText(url);
    setCopiedNotice('Shareable invite link copied');
    window.setTimeout(() => setCopiedNotice(''), 2000);
  };

  const isHost = Boolean(user && activeMatch && activeMatch.host.id === user.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold uppercase text-softWhite sm:text-4xl">
            Esports <span className="text-cerulean-electric">Arena</span>
          </h1>
          <p className="mt-1 text-sm text-mutedGrey">
            Create private rooms with custom problems, share invite links, and compete live over WebSockets.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(Number(e.target.value))}
            aria-label="Duration"
            className="input-field w-28"
          >
            <option value={15}>15 min</option>
            <option value={30}>30 min</option>
            <option value={45}>45 min</option>
            <option value={60}>60 min</option>
            <option value={90}>90 min</option>
          </select>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as Difficulty)}
            aria-label="Difficulty"
            className="input-field w-32"
          >
            <option value="EASY">Easy</option>
            <option value="MEDIUM">Medium</option>
            <option value="HARD">Hard</option>
          </select>
        </div>
      </div>

      {!user && (
        <div className="surface-card flex flex-wrap items-center justify-between gap-4 p-5">
          <p className="text-sm text-mutedGrey">Sign in to create private rooms, join matchmaking, or duel friends.</p>
          <Link to="/auth/login" className="btn-primary">Sign in to Compete</Link>
        </div>
      )}

      {error && <ErrorBanner message={error} />}

      {/* Active Room / Lobby */}
      {activeMatch && (
        <div className="cyber-gradient-frame shadow-cyber">
          <div className="cyber-frame-inner space-y-5 p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-neonRose/50 bg-neonRose-dim px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-neonRose">
                    {activeMatch.status === 'ACTIVE' && <span className="h-1.5 w-1.5 rounded-full bg-neonRose animate-pulseSlow" />}
                    {activeMatch.status}
                  </span>
                  <DifficultyBadge difficulty={activeMatch.difficulty} />
                  <span className="font-mono text-xs text-mutedGrey">{activeMatch.participants.length} participant(s)</span>
                </div>
                <h2 className="font-display text-2xl font-bold text-softWhite">
                  {activeMatch.roomName ? `${activeMatch.roomName} · ` : 'Room '}
                  <span className="font-mono text-cerulean-electric">{activeMatch.roomCode}</span>
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-3 font-mono text-xs">
                  <span className="border border-edge-strong bg-obsidian px-2.5 py-1 font-bold text-softWhite">
                    @{activeMatch.host.username} ({activeMatch.host.rating})
                  </span>
                  <span className="font-bold text-cerulean-electric">VS</span>
                  <span className="border border-edge-strong bg-obsidian px-2.5 py-1 font-bold text-softWhite">
                    {activeMatch.guest ? `@${activeMatch.guest.username} (${activeMatch.guest.rating})` : 'OPEN SLOT'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-cerulean/40 bg-jet px-3 py-1.5 font-mono text-xs font-bold tabular-nums text-cerulean-electric">
                  <Clock className="h-3.5 w-3.5 text-neonRose" />
                  {formatCountdown(activeMatch.startedAt, activeMatch.durationSeconds)}
                </span>
                <button type="button" onClick={() => copyCode(activeMatch.roomCode)} className="btn-secondary px-3 py-1.5 text-xs">
                  <Copy className="h-3.5 w-3.5" /> Code
                </button>
                <button type="button" onClick={() => copyInviteLink(activeMatch.roomCode)} className="btn-secondary px-3 py-1.5 text-xs">
                  <Link2 className="h-3.5 w-3.5" /> Invite Link
                </button>
                {isHost && activeMatch.status === 'WAITING' && (
                  <button
                    type="button"
                    disabled={startMutation.isPending}
                    onClick={() => startMutation.mutate(activeMatch.roomCode)}
                    className="btn-primary px-3.5 py-1.5 text-xs"
                  >
                    <Play className="h-3.5 w-3.5" /> Start Competition
                  </button>
                )}
                {isHost && activeMatch.status === 'ACTIVE' && (
                  <button
                    type="button"
                    disabled={finishMutation.isPending}
                    onClick={() => finishMutation.mutate(activeMatch.roomCode)}
                    className="btn-rose px-3.5 py-1.5 text-xs"
                  >
                    <Flag className="h-3.5 w-3.5" /> Finish
                  </button>
                )}
              </div>
            </div>

            {copiedNotice && <div className="font-mono text-xs text-cerulean-electric">{copiedNotice}</div>}

            {activeMatch.winnerUsername && (
              <div className="badge-accepted flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm">
                <Trophy className="h-4 w-4" />
                Final Winner: <strong>@{activeMatch.winnerUsername}</strong>
                {activeMatch.ratingDelta > 0 && ` (+${activeMatch.ratingDelta} rating)`}
              </div>
            )}

            <div className="grid gap-4 lg:grid-cols-12">
              {/* Room Problems */}
              <div className="rounded-xl border border-edge bg-jet p-4 lg:col-span-5">
                <div className="mb-3 font-mono text-[10px] font-bold uppercase tracking-widest text-mutedGrey">
                  Competition Problems ({activeMatch.problems.length})
                </div>
                <div className="space-y-2">
                  {activeMatch.problems.map((p) => {
                    const me = activeMatch.participants.find((pt) => pt.userId === user?.id);
                    const solved = me?.solvedSlugs?.includes(p.slug) ?? false;
                    return (
                      <div key={p.id} className="flex items-center justify-between gap-2 rounded-lg border border-edge bg-deep px-3 py-2.5">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 truncate text-xs font-semibold text-softWhite">
                            {solved && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-neonRose" />}
                            <span className="truncate">#{p.problemNumber} {p.title}</span>
                          </div>
                          <div className="mt-0.5"><DifficultyBadge difficulty={p.difficulty} /></div>
                        </div>
                        <Link
                          to={`/problems/${p.slug}?matchId=${activeMatch.id}`}
                          className="btn-primary shrink-0 px-2.5 py-1 text-[11px]"
                        >
                          <Swords className="h-3 w-3" /> Solve
                        </Link>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Live Leaderboard */}
              <div className="overflow-hidden rounded-xl border border-edge bg-jet lg:col-span-7">
                <div className="border-b border-edge px-4 py-2.5 font-mono text-[10px] font-bold uppercase tracking-widest text-mutedGrey">
                  Live Leaderboard &amp; Rankings
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-edge bg-deep font-mono text-mutedGrey">
                      <tr>
                        <th className="px-4 py-2">#</th>
                        <th className="px-4 py-2">Participant</th>
                        <th className="px-4 py-2 text-right">Solved</th>
                        <th className="px-4 py-2 text-right">Subs</th>
                        <th className="px-4 py-2 text-right">Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-edge">
                      {activeMatch.participants.map((pt, idx) => (
                        <tr key={pt.userId}>
                          <td className="px-4 py-2.5 font-mono font-bold text-cerulean-electric">{idx + 1}</td>
                          <td className="px-4 py-2.5 font-semibold text-softWhite">
                            @{pt.username}
                            {pt.userId === activeMatch.host.id && (
                              <span className="ml-1.5 rounded bg-cerulean-dim px-1.5 py-0.5 font-mono text-[9px] text-cerulean-electric">HOST</span>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono">{pt.problemsSolved}/{activeMatch.problems.length}</td>
                          <td className="px-4 py-2.5 text-right font-mono text-mutedGrey">{pt.submissions}</td>
                          <td className="px-4 py-2.5 text-right font-mono font-bold text-cerulean-electric">{pt.score}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Action Panels */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Create Private Friend Room */}
        <div className="surface-card space-y-4 p-6 lg:col-span-7">
          <div className="flex items-center gap-2.5 text-softWhite">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-neonRose/40 bg-neonRose-dim text-neonRose">
              <Zap className="h-4 w-4" strokeWidth={1.75} />
            </span>
            <h2 className="font-display text-lg font-bold">Create Private Room</h2>
          </div>
          <input
            value={roomName}
            onChange={(e) => setRoomName(e.target.value)}
            placeholder="Room name (optional, e.g. Weekend Algo Sprint)"
            className="input-field"
          />
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs text-mutedGrey">
              <span>Select up to 3 problems (leave empty for random)</span>
              <span className="font-mono text-cerulean-electric">{selectedProblemIds.length}/3 selected</span>
            </div>
            <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto rounded-lg border border-edge bg-jet p-2.5">
              {(problemPickerQ.data?.items ?? []).map((p) => {
                const picked = selectedProblemIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleProblemChoice(p.id)}
                    className={`rounded-md border px-2 py-1 font-mono text-[11px] ${
                      picked
                        ? 'border-cerulean-electric bg-cerulean-dim text-cerulean-electric'
                        : 'border-edge-strong bg-deep text-mutedGrey hover:text-softWhite'
                    }`}
                  >
                    #{p.problemNumber} {p.title}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={!user || createMutation.isPending}
              onClick={() => createMutation.mutate()}
              className="btn-primary"
            >
              {createMutation.isPending ? 'Creating...' : 'Create Friend Room'}
            </button>
            <button
              type="button"
              disabled={!user || matchmakeMutation.isPending}
              onClick={() => matchmakeMutation.mutate()}
              className="btn-rose"
            >
              {matchmakeMutation.isPending ? 'Searching...' : 'Quick 1v1 Matchmaking'}
            </button>
          </div>
        </div>

        {/* Join by Code */}
        <div className="surface-card space-y-4 p-6 lg:col-span-5">
          <div className="flex items-center gap-2.5 text-softWhite">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-cerulean/40 bg-cerulean-dim text-cerulean-electric">
              <Users className="h-4 w-4" strokeWidth={1.75} />
            </span>
            <h2 className="font-display text-lg font-bold">Join by Room Code</h2>
          </div>
          <p className="text-sm text-mutedGrey">
            Enter a 6-character code shared by a friend or paste an invite link URL code.
          </p>
          <div className="flex gap-2">
            <input
              value={roomInput}
              onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
              placeholder="e.g. X7K9P2"
              className="input-field font-mono uppercase"
              maxLength={8}
            />
            <button
              type="button"
              disabled={!user || roomInput.trim().length < 4 || joinMutation.isPending}
              onClick={() => joinMutation.mutate(roomInput)}
              className="btn-primary shrink-0"
            >
              Join
            </button>
          </div>
        </div>
      </div>

      {/* Recent accessible rooms */}
      <section className="surface-card overflow-hidden">
        <div className="border-b border-edge px-6 py-4">
          <h2 className="font-display text-lg font-bold text-softWhite">Your &amp; Public Arena Rooms</h2>
        </div>
        {(matchesQ.data ?? []).length === 0 ? (
          <div className="p-6 text-sm text-mutedGrey">
            No accessible rooms yet. Create a private room or start quick matchmaking above.
          </div>
        ) : (
          <div className="divide-y divide-edge">
            {(matchesQ.data ?? []).map((m) => (
              <div key={m.id} className="flex flex-wrap items-center justify-between gap-4 px-6 py-3.5 text-sm hover:bg-obsidian">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-cerulean-electric">{m.roomCode}</span>
                    {m.roomName && <span className="font-semibold text-softWhite">{m.roomName}</span>}
                    <DifficultyBadge difficulty={m.difficulty} />
                    <span className={`font-mono text-[10px] uppercase ${m.status === 'ACTIVE' ? 'text-neonRose' : 'text-mutedGrey'}`}>
                      {m.status}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-mutedGrey">
                    Host @{m.host.username} · {m.participants.length} participant(s) · {m.problems.length} problem(s)
                  </div>
                </div>
                {m.status === 'WAITING' && user && m.host.id !== user.id && !m.participants.some((p) => p.userId === user.id) ? (
                  <button type="button" onClick={() => joinMutation.mutate(m.roomCode)} className="btn-primary px-3 py-1.5 text-xs">
                    Join Room
                  </button>
                ) : (
                  <button type="button" onClick={() => setActiveMatch(m)} className="btn-secondary px-3 py-1.5 text-xs">
                    Open Lobby
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

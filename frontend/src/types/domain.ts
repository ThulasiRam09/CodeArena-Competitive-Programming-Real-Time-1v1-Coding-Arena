export type Role = 'USER' | 'ADMIN';
export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD' | 'EXPERT';
export type Verdict =
  | 'PENDING'
  | 'ACCEPTED'
  | 'WRONG_ANSWER'
  | 'TIME_LIMIT_EXCEEDED'
  | 'MEMORY_LIMIT_EXCEEDED'
  | 'RUNTIME_ERROR'
  | 'COMPILATION_ERROR';

export interface User {
  id: string;
  username: string;
  fullName: string;
  email: string | null;
  role: Role;
  rating: number;
  xp: number;
  level: number;
  duelWins: number;
  duelMatches: number;
  preferredLanguage: string;
  experienceLevel: string;
  bio: string;
  country: string;
  university: string;
  avatarUrl: string | null;
  publicProfile: boolean;
  suspended: boolean;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiresInMs: number;
  user: User;
}

export interface PageResponse<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
}

export interface SampleTestCase {
  id: string;
  input: string;
  expectedOutput: string;
  explanation: string;
}

export interface RelatedProblem {
  slug: string;
  title: string;
  problemNumber: number;
  difficulty: Difficulty;
}

export interface ProblemSummary {
  id: string;
  problemNumber: number;
  slug: string;
  title: string;
  difficulty: Difficulty;
  acceptanceRate: number;
  totalSubmissions: number;
  points: number;
  topics: string[];
  companies: string[];
  solved: boolean;
  attempted: boolean;
  bookmarked: boolean;
  inRevisionList: boolean;
}

export interface ProblemDetail {
  id: string;
  problemNumber: number;
  slug: string;
  title: string;
  difficulty: Difficulty;
  description: string;
  inputFormat: string;
  outputFormat: string;
  constraints: string;
  hints: string[];
  editorial: string;
  starterCodeJson: string | null;
  topics: string[];
  companies: string[];
  timeLimitMs: number;
  memoryLimitMb: number;
  acceptanceRate: number;
  totalSubmissions: number;
  acceptedSubmissions: number;
  points: number;
  hiddenTestCount: number;
  sampleTestCases: SampleTestCase[];
  solved: boolean;
  bookmarked: boolean;
  inRevisionList: boolean;
  likesCount: number;
  dislikesCount: number;
  userReaction: 'LIKE' | 'DISLIKE' | null;
  prevSlug: string | null;
  nextSlug: string | null;
  relatedProblems: RelatedProblem[];
}

export interface ProblemProgress {
  totalProblems: number;
  targetBank: number;
  solvedTotal: number;
  byDifficulty: Record<Difficulty, { solved: number; total: number }>;
}

export interface DailyChallengeResponse {
  date: string;
  problem: ProblemSummary;
}

export interface CaseResult {
  index: number;
  hidden: boolean;
  passed: boolean;
  input: string;
  expectedOutput: string;
  actualOutput: string;
  verdict: Verdict;
  runtimeMs: number;
}

export interface SubmissionExecutionResponse {
  submissionId: string;
  verdict: Verdict;
  passedTests: number;
  totalTests: number;
  runtimeMs: number;
  memoryKb: number;
  errorOutput: string;
  cases: CaseResult[];
  xpAwarded: number;
}

export interface SubmissionSummary {
  id: string;
  problemId: string;
  problemSlug: string;
  problemTitle: string;
  problemNumber: number;
  language: string;
  verdict: Verdict;
  passedTests: number;
  totalTests: number;
  runtimeMs: number;
  memoryKb: number;
  runOnly: boolean;
  submittedAt: string;
}

export interface SubmissionDetail extends SubmissionSummary {
  sourceCode: string;
  errorOutput: string;
}

export interface Contest {
  id: string;
  slug: string;
  title: string;
  description: string;
  type: string;
  difficulty: string;
  status: 'UPCOMING' | 'LIVE' | 'PAST';
  startTime: string;
  endTime: string;
  participantCount: number;
  rules: string;
  registered: boolean;
  isPrivate: boolean;
  problemCount: number;
  durationMinutes: number;
  inviteCode: string | null;
}

export interface ContestProblem {
  problemId: string;
  orderIndex: number;
  problemNumber: number;
  slug: string;
  title: string;
  difficulty: Difficulty;
  points: number;
  solvedByMe: boolean;
}

export interface ContestStandingRow {
  rank: number;
  username: string;
  rating: number;
  score: number;
  solvedCount: number;
  penaltyMinutes: number;
}

export interface ContestDetail {
  contest: Contest;
  problems: ContestProblem[];
  standings: ContestStandingRow[];
  myRank: number | null;
  myScore: number | null;
  mySolvedCount: number | null;
}

export interface ArenaPlayer {
  id: string;
  username: string;
  rating: number;
  submissions: number;
}

export interface RoomProblem {
  id: string;
  problemNumber: number;
  slug: string;
  title: string;
  difficulty: Difficulty;
}

export interface RoomParticipant {
  userId: string;
  username: string;
  rating: number;
  score: number;
  problemsSolved: number;
  submissions: number;
  solvedSlugs: string[];
  joinedAt: string;
  lastSolvedAt: string | null;
}

export interface ArenaMatch {
  id: string;
  roomCode: string;
  roomName: string | null;
  status: 'WAITING' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  difficulty: Difficulty;
  mode: string;
  isPrivate: boolean;
  problemSlug: string;
  problemTitle: string;
  problemId: string;
  problems: RoomProblem[];
  participants: RoomParticipant[];
  host: ArenaPlayer;
  guest: ArenaPlayer | null;
  winnerUsername: string | null;
  durationSeconds: number;
  ratingDelta: number;
  startedAt: string | null;
  endedAt: string | null;
  createdAt: string;
}

export interface LeaderboardEntry {
  rank: number;
  username: string;
  fullName: string;
  country: string;
  rating: number;
  xp: number;
  level: number;
  solvedCount: number;
  duelWins: number;
  duelMatches: number;
  winRate: number;
}

export interface Discussion {
  id: string;
  title: string;
  body: string;
  category: string;
  problemId: string | null;
  authorUsername: string;
  authorRating: number;
  likes: number;
  replies: number;
  createdAt: string;
}

export interface DiscussionReply {
  id: string;
  discussionId: string;
  authorUsername: string;
  authorRating: number;
  body: string;
  createdAt: string;
}

export interface AchievementBadge {
  code: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  unlockedAt: string | null;
}

export interface TopicProgress {
  topic: string;
  total: number;
  solved: number;
}

export interface DashboardMetrics {
  solvedCount: number;
  totalProblems: number;
  totalSubmissions: number;
  acceptanceRate: number;
  contestCount: number;
  rating: number;
  xp: number;
  level: number;
  globalRank: number;
  currentStreak: number;
  longestStreak: number;
  byDifficulty: Record<Difficulty, number>;
  totalByDifficulty: Record<Difficulty, number>;
  languages: Array<{ language: string; count: number }>;
  achievements: AchievementBadge[];
}

export interface HeatmapPoint {
  date: string;
  accepted: number;
  submissions: number;
}

export interface PublicStats {
  totalUsers: number;
  totalProblems: number;
  totalSubmissions: number;
  totalContests: number;
  totalMatches: number;
}

export interface SearchResults {
  problems: Array<{ slug: string; title: string; difficulty: Difficulty; problemNumber: number }>;
  users: Array<{ username: string; fullName: string; rating: number }>;
}

import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './layouts/AppShell';
import { LandingPage } from './pages/LandingPage';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { DashboardPage } from './pages/DashboardPage';
import { ProblemsPage } from './pages/ProblemsPage';
import { ProblemDetailPage } from './pages/ProblemDetailPage';
import { SubmissionsPage } from './pages/SubmissionsPage';
import { ContestsPage } from './pages/ContestsPage';
import { ContestDetailPage } from './pages/ContestDetailPage';
import { ArenaPage } from './pages/ArenaPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { DiscussPage } from './pages/DiscussPage';
import { LearnPage } from './pages/LearnPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';
import { AdminPage } from './pages/AdminPage';
import { useThemeStore } from './store/useThemeStore';

function ThemeSync() {
  const mode = useThemeStore((s) => s.mode);
  useEffect(() => {
    const isDark = mode === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  }, [mode]);
  return null;
}

export function App() {
  return (
    <BrowserRouter>
      <ThemeSync />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/auth/login" element={<LoginPage />} />
        <Route path="/auth/register" element={<RegisterPage />} />

        <Route path="/dashboard" element={<AppShell><DashboardPage /></AppShell>} />
        <Route path="/problems" element={<AppShell><ProblemsPage /></AppShell>} />
        <Route path="/problems/:slug" element={<AppShell><ProblemDetailPage /></AppShell>} />
        <Route path="/submissions" element={<AppShell><SubmissionsPage /></AppShell>} />
        <Route path="/contests" element={<AppShell><ContestsPage /></AppShell>} />
        <Route path="/contests/:slug" element={<AppShell><ContestDetailPage /></AppShell>} />
        <Route path="/arena" element={<AppShell><ArenaPage /></AppShell>} />
        <Route path="/leaderboard" element={<AppShell><LeaderboardPage /></AppShell>} />
        <Route path="/discuss" element={<AppShell><DiscussPage /></AppShell>} />
        <Route path="/learn" element={<AppShell><LearnPage /></AppShell>} />
        <Route path="/profile" element={<AppShell><ProfilePage /></AppShell>} />
        <Route path="/profile/:username" element={<AppShell><ProfilePage /></AppShell>} />
        <Route path="/settings" element={<AppShell><SettingsPage /></AppShell>} />
        <Route path="/admin" element={<AppShell><AdminPage /></AppShell>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

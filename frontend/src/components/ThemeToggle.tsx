import { Moon, Sun } from 'lucide-react';
import { useThemeStore } from '../store/useThemeStore';

export function ThemeToggle({ className = '' }: { className?: string }) {
  const { mode, toggleMode } = useThemeStore();
  const isDark = mode === 'dark';

  return (
    <button
      type="button"
      onClick={toggleMode}
      aria-label={isDark ? 'Switch to Warm Ivory light mode' : 'Switch to Obsidian Gold dark mode'}
      title={isDark ? 'Switch to Warm Ivory (Light)' : 'Switch to Obsidian Gold (Dark)'}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-edge-strong bg-deep text-softWhite hover:border-cerulean-electric hover:text-cerulean-electric focus-visible:outline-none ${className}`}
    >
      {isDark ? (
        <Sun className="h-3.5 w-3.5" strokeWidth={2} />
      ) : (
        <Moon className="h-3.5 w-3.5" strokeWidth={2} />
      )}
    </button>
  );
}

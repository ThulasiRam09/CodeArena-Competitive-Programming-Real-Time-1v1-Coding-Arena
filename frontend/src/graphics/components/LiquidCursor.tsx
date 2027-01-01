import { useEffect, useState } from 'react';
import { useGraphicsSettings } from '../hooks/useGraphicsSettings';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useThemeStore } from '../../store/useThemeStore';

export function LiquidCursor() {
  const cursorEffects = useGraphicsSettings((s) => s.cursorEffects);
  const mode = useThemeStore((s) => s.mode);
  const reducedMotion = useReducedMotion();
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!cursorEffects || reducedMotion) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;

    const handleMove = (event: MouseEvent) => {
      setPos({ x: event.clientX, y: event.clientY });
    };
    const handleLeave = () => setPos(null);

    window.addEventListener('mousemove', handleMove, { passive: true });
    document.addEventListener('mouseleave', handleLeave);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      document.removeEventListener('mouseleave', handleLeave);
    };
  }, [cursorEffects, reducedMotion]);

  if (!cursorEffects || reducedMotion || !pos) return null;

  const gradient =
    mode === 'dark'
      ? 'radial-gradient(circle, rgba(214,184,117,0.30) 0%, rgba(184,155,94,0.12) 48%, rgba(12,12,13,0) 76%)'
      : 'radial-gradient(circle, rgba(168,135,67,0.22) 0%, rgba(128,101,46,0.10) 50%, rgba(245,242,235,0) 76%)';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-50 h-44 w-44 rounded-full opacity-25 transition-transform duration-75"
      style={{
        transform: `translate(${pos.x - 88}px, ${pos.y - 88}px)`,
        background: gradient,
      }}
    />
  );
}

import { Moon, PanelLeft, PanelTop, Sun } from 'lucide-react';
import { useGraphicsSettings, type GraphicsQuality } from '../graphics/hooks/useGraphicsSettings';
import { SHADER_LIBRARY } from '../graphics/shaders';
import { useThemeStore } from '../store/useThemeStore';
import { useLayoutStore } from '../store/useLayoutStore';

export function SettingsPage() {
  const { mode, setMode } = useThemeStore();
  const { navLayout, setNavLayout } = useLayoutStore();
  const gfx = useGraphicsSettings();

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-softWhite">
          System <span className="text-gradient-animated">Settings</span>
        </h1>
        <p className="mt-1 text-sm text-mutedGrey">
          Configure theme palette, navigation layout, accessibility, and WebGL2 shader controls.
        </p>
      </div>

      {/* Dual Theme Selector */}
      <section className="surface-card space-y-4 p-6">
        <div>
          <h2 className="font-display text-lg font-bold text-softWhite">Theme Mode</h2>
          <p className="text-xs text-mutedGrey">
            Saved automatically to localStorage and restored without page flash.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setMode('dark')}
            className={`rounded-xl border p-4 text-left transition-all duration-200 ${
              mode === 'dark'
                ? 'border-cerulean-electric bg-cerulean-dim shadow-glowBlue'
                : 'border-edge bg-jet hover:border-edge-strong'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 font-display text-sm font-bold text-softWhite">
                <Moon className="h-4 w-4 text-cerulean-electric" strokeWidth={1.75} />
                Obsidian Gold (Dark)
              </span>
              <span className="flex gap-1">
                <span className="h-3 w-3 bg-[#0C0C0D] ring-1 ring-white/25" />
                <span className="h-3 w-3 bg-[#1B1B1D] ring-1 ring-white/15" />
                <span className="h-3 w-3 bg-[#B89B5E]" />
                <span className="h-3 w-3 bg-[#D6B875]" />
              </span>
            </div>
            <p className="mt-1.5 font-mono text-[11px] text-mutedGrey">
              #0C0C0D · #1B1B1D · Gold #D6B875 · Highlight #F0D99A
            </p>
          </button>

          <button
            type="button"
            onClick={() => setMode('light')}
            className={`rounded-[4px] border p-4 text-left transition-all duration-150 ${
              mode === 'light'
                ? 'border-cerulean-electric bg-cerulean-dim'
                : 'border-edge bg-jet hover:border-edge-strong'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 font-display text-sm font-bold text-softWhite">
                <Sun className="h-4 w-4 text-cerulean-electric" strokeWidth={1.75} />
                Warm Ivory (Light)
              </span>
              <span className="flex gap-1">
                <span className="h-3 w-3 bg-[#F5F2EB] ring-1 ring-black/15" />
                <span className="h-3 w-3 bg-[#FFFFFF] ring-1 ring-black/15" />
                <span className="h-3 w-3 bg-[#A88743]" />
                <span className="h-3 w-3 bg-[#80652E]" />
              </span>
            </div>
            <p className="mt-1.5 font-mono text-[11px] text-mutedGrey">
              #F5F2EB · #FFFFFF · Gold #A88743 · Deep #80652E
            </p>
          </button>
        </div>
      </section>

      {/* Navigation Layout Toggle (Sideways vs Up) */}
      <section className="surface-card space-y-4 p-6">
        <div>
          <h2 className="font-display text-lg font-bold text-softWhite">Navigation Layout</h2>
          <p className="text-xs text-mutedGrey">
            Choose between a sideways collapsible sidebar or a top horizontally scrollable navigation bar (available for both standard users and admins).
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setNavLayout('sidebar')}
            className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-all ${
              navLayout === 'sidebar'
                ? 'border-cerulean-electric bg-cerulean-dim shadow-glowBlue'
                : 'border-edge bg-jet hover:border-edge-strong'
            }`}
          >
            <PanelLeft className="h-5 w-5 text-cerulean-electric" strokeWidth={1.75} />
            <div>
              <div className="font-display text-sm font-bold text-softWhite">Sideways Sidebar</div>
              <div className="text-xs text-mutedGrey">Collapsible vertical left navigation</div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setNavLayout('topbar')}
            className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-all ${
              navLayout === 'topbar'
                ? 'border-cerulean-electric bg-cerulean-dim shadow-glowBlue'
                : 'border-edge bg-jet hover:border-edge-strong'
            }`}
          >
            <PanelTop className="h-5 w-5 text-cerulean-electric" strokeWidth={1.75} />
            <div>
              <div className="font-display text-sm font-bold text-softWhite">Up Top Bar</div>
              <div className="text-xs text-mutedGrey">Full-width workspace with sideways scroll controls</div>
            </div>
          </button>
        </div>
      </section>

      <section className="surface-card space-y-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-softWhite">Graphics &amp; Effects</h2>
            <p className="text-xs text-mutedGrey">
              {SHADER_LIBRARY.length} WebGL2 shader modules loaded. Respects prefers-reduced-motion.
            </p>
          </div>
          <div className="flex gap-1.5">
            {(['low', 'balanced', 'high'] as GraphicsQuality[]).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => gfx.setQuality(q)}
                className={`rounded-md border px-3 py-1 text-xs font-medium capitalize transition-colors ${
                  gfx.quality === q
                    ? 'border-cerulean-electric/60 bg-cerulean-dim text-cerulean-electric'
                    : 'border-edge-strong bg-jet text-mutedGrey hover:text-softWhite'
                }`}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {[
            { label: 'Particle Intensity', value: gfx.particleIntensity, key: 'particleIntensity' as const },
            { label: 'Bloom Strength', value: gfx.bloomStrength, key: 'bloomStrength' as const },
            { label: 'Liquid Distortion', value: gfx.liquidDistortion, key: 'liquidDistortion' as const },
          ].map((item) => (
            <label key={item.key} className="space-y-1.5 text-xs text-softWhite">
              <span className="flex justify-between font-medium">
                <span>{item.label}</span>
                <span className="font-mono tabular-nums text-cerulean-electric">{Math.round(item.value * 100)}%</span>
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={item.value}
                onChange={(e) => gfx.update({ [item.key]: Number(e.target.value) })}
                className="w-full accent-[rgb(var(--ca-accent-rgb))]"
              />
            </label>
          ))}
        </div>

        <div className="flex flex-wrap gap-5 pt-2 text-sm text-softWhite">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              className="accent-[rgb(var(--ca-accent-rgb))]"
              checked={gfx.cursorEffects}
              onChange={(e) => gfx.update({ cursorEffects: e.target.checked })}
            />
            Cursor effects
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              className="accent-[rgb(var(--ca-accent-rgb))]"
              checked={gfx.backgroundAnimations}
              onChange={(e) => gfx.update({ backgroundAnimations: e.target.checked })}
            />
            Background animations
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              className="accent-[rgb(var(--ca-accent-rgb))]"
              checked={gfx.glassEffects}
              onChange={(e) => gfx.update({ glassEffects: e.target.checked })}
            />
            Glass effects
          </label>
        </div>
      </section>
    </div>
  );
}

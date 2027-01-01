import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type GraphicsQuality = 'low' | 'balanced' | 'high';

export interface GraphicsSettingsState {
  quality: GraphicsQuality;
  particleIntensity: number;
  bloomStrength: number;
  liquidDistortion: number;
  cursorEffects: boolean;
  backgroundAnimations: boolean;
  glassEffects: boolean;
  setQuality: (quality: GraphicsQuality) => void;
  update: (patch: Partial<Omit<GraphicsSettingsState, 'setQuality' | 'update'>>) => void;
}

export const useGraphicsSettings = create<GraphicsSettingsState>()(
  persist(
    (set) => ({
      quality: 'balanced',
      particleIntensity: 0.65,
      bloomStrength: 0.25,
      liquidDistortion: 0.2,
      cursorEffects: true,
      backgroundAnimations: true,
      glassEffects: true,
      setQuality: (quality) => {
        if (quality === 'low') {
          set({
            quality,
            particleIntensity: 0.2,
            bloomStrength: 0,
            liquidDistortion: 0,
            cursorEffects: false,
            backgroundAnimations: false,
            glassEffects: false,
          });
        } else if (quality === 'balanced') {
          set({
            quality,
            particleIntensity: 0.65,
            bloomStrength: 0.25,
            liquidDistortion: 0.2,
            cursorEffects: true,
            backgroundAnimations: true,
            glassEffects: true,
          });
        } else {
          set({
            quality,
            particleIntensity: 1,
            bloomStrength: 0.45,
            liquidDistortion: 0.4,
            cursorEffects: true,
            backgroundAnimations: true,
            glassEffects: true,
          });
        }
      },
      update: (patch) => set((state) => ({ ...state, ...patch })),
    }),
    { name: 'codearena-graphics' },
  ),
);

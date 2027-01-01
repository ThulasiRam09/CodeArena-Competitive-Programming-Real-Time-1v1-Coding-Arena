import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGraphicsSettings } from '../hooks/useGraphicsSettings';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useThemeStore } from '../../store/useThemeStore';

interface SwarmProps {
  count: number;
  speedMultiplier: number;
  isDark: boolean;
}

function TetrahedronSwarm({ count, speedMultiplier, isDark }: SwarmProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const particles = useMemo(() => {
    const data = new Array<{
      x: number;
      y: number;
      z: number;
      speed: number;
      offset: number;
      scale: number;
      color: THREE.Color;
    }>(count);

    const palette = isDark
      ? [
          new THREE.Color('#D6B875'),
          new THREE.Color('#B89B5E'),
          new THREE.Color('#F0D99A'),
          new THREE.Color('#35332E'),
        ]
      : [
          new THREE.Color('#A88743'),
          new THREE.Color('#80652E'),
          new THREE.Color('#D6B875'),
          new THREE.Color('#DDD6C8'),
        ];

    for (let i = 0; i < count; i++) {
      data[i] = {
        x: (Math.random() - 0.5) * 18,
        y: (Math.random() - 0.5) * 10,
        z: (Math.random() - 0.5) * 10 - 2,
        speed: 0.25 + Math.random() * 0.55,
        offset: Math.random() * Math.PI * 2,
        scale: 0.05 + Math.random() * 0.11,
        color: palette[i % palette.length],
      };
    }
    return data;
  }, [count, isDark]);

  const geometry = useMemo(() => new THREE.TetrahedronGeometry(1, 0), []);
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        roughness: 0.45,
        metalness: 0.15,
        transparent: true,
        opacity: 0.85,
      }),
    [],
  );

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    particles.forEach((p, idx) => {
      mesh.setColorAt(idx, p.color);
    });
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material, particles]);

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = state.clock.elapsedTime * speedMultiplier;
    const mx = state.pointer.x * 0.8;
    const my = state.pointer.y * 0.5;

    for (let i = 0; i < count; i++) {
      const p = particles[i];
      dummy.position.set(
        p.x + Math.sin(t * p.speed + p.offset) * 0.35 + mx * (p.scale * 3.5),
        p.y + Math.cos(t * p.speed * 0.9 + p.offset) * 0.35 + my * (p.scale * 3.5),
        p.z,
      );
      dummy.rotation.set(t * p.speed * 0.7 + p.offset, t * p.speed * 0.5, p.offset);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={meshRef} args={[geometry, material, count]} />;
}

export function ParticleUniverse({ className = '' }: { className?: string }) {
  const { quality, particleIntensity, backgroundAnimations } = useGraphicsSettings();
  const mode = useThemeStore((s) => s.mode);
  const reducedMotion = useReducedMotion();
  const isDark = mode === 'dark';

  if (reducedMotion || !backgroundAnimations || particleIntensity <= 0.05) {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 bg-jet ${className}`}
      />
    );
  }

  const baseCount = quality === 'high' ? 420 : quality === 'balanced' ? 240 : 90;
  const count = Math.max(40, Math.round(baseCount * particleIntensity));

  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 ${className}`}>
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 7.5], fov: 50 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      >
        <ambientLight intensity={isDark ? 0.7 : 0.95} />
        <directionalLight position={[5, 6, 4]} intensity={1.0} color={isDark ? '#F0D99A' : '#A88743'} />
        <directionalLight position={[-6, -3, 2]} intensity={0.75} color={isDark ? '#B89B5E' : '#80652E'} />
        <TetrahedronSwarm count={count} speedMultiplier={quality === 'high' ? 0.9 : 0.65} isDark={isDark} />
      </Canvas>
    </div>
  );
}

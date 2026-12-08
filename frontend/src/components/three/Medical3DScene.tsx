import React, { useRef, useMemo, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, MeshDistortMaterial, OrbitControls, Sparkles, Torus } from '@react-three/drei';
import * as THREE from 'three';

export type MedicalModelMode = 'dna' | 'neural' | 'molecular';

interface Medical3DSceneProps {
  mode: MedicalModelMode;
  urgency?: 'Low' | 'Moderate' | 'High';
}

const URGENCY_COLOR: Record<'Low' | 'Moderate' | 'High', string> = {
  Low: '#10b981',
  Moderate: '#f59e0b',
  High: '#f43f5e',
};

function DnaDiagnosticHelix({ color }: { color: string }) {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  const pairs = useMemo(() => {
    return Array.from({ length: 16 }).map((_, i) => {
      const t = (i / 15) * Math.PI * 3;
      const y = (i - 7.5) * 0.25;
      return {
        pos1: [Math.cos(t) * 0.95, y, Math.sin(t) * 0.95] as [number, number, number],
        pos2: [Math.cos(t + Math.PI) * 0.95, y, Math.sin(t + Math.PI) * 0.95] as [number, number, number],
        y,
        rot: t,
      };
    });
  }, []);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * (hovered ? 0.95 : 0.45);
    }
  });

  return (
    <group
      ref={groupRef}
      rotation={[0.18, 0, 0.22]}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
      scale={hovered ? 1.07 : 1}
    >
      {pairs.map((p, idx) => (
        <group key={idx}>
          <mesh position={p.pos1}>
            <sphereGeometry args={[0.1, 16, 16]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.85} />
          </mesh>
          <mesh position={p.pos2}>
            <sphereGeometry args={[0.1, 16, 16]} />
            <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={0.8} />
          </mesh>
          <mesh position={[0, p.y, 0]} rotation={[0, -p.rot, Math.PI / 2]}>
            <cylinderGeometry args={[0.016, 0.016, 1.9, 8]} />
            <meshStandardMaterial color="#64748b" transparent opacity={0.55} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function NeuralDiagnosticCore({ color }: { color: string }) {
  const coreRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    if (coreRef.current) {
      coreRef.current.rotation.y += delta * (hovered ? 0.9 : 0.4);
    }
    if (ringRef.current) {
      ringRef.current.rotation.x = t * 0.6;
      ringRef.current.rotation.z = t * 0.35;
    }
  });

  return (
    <Float speed={2.2} rotationIntensity={0.35} floatIntensity={0.45}>
      <group
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
        scale={hovered ? 1.08 : 1}
      >
        <mesh ref={coreRef}>
          <icosahedronGeometry args={[1.1, 2]} />
          <MeshDistortMaterial
            color={color}
            emissive={color}
            emissiveIntensity={0.55}
            roughness={0.2}
            metalness={0.85}
            distort={0.28}
            speed={2.2}
          />
        </mesh>
        <Torus ref={ringRef} args={[1.7, 0.03, 16, 80]}>
          <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1} />
        </Torus>
      </group>
    </Float>
  );
}

function MolecularShield({ color }: { color: string }) {
  const ref = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  useFrame((_, delta) => {
    if (ref.current) {
      ref.current.rotation.y += delta * (hovered ? 0.85 : 0.38);
      ref.current.rotation.x += delta * 0.12;
    }
  });

  return (
    <Float speed={2} rotationIntensity={0.4} floatIntensity={0.4}>
      <group
        ref={ref}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
        scale={hovered ? 1.08 : 1}
      >
        <mesh>
          <torusKnotGeometry args={[0.85, 0.25, 140, 24]} />
          <MeshDistortMaterial
            color={color}
            emissive="#6366f1"
            emissiveIntensity={0.5}
            metalness={0.85}
            roughness={0.18}
            distort={0.22}
            speed={2}
          />
        </mesh>
      </group>
    </Float>
  );
}

export const Medical3DScene: React.FC<Medical3DSceneProps> = ({ mode, urgency = 'Low' }) => {
  const color = URGENCY_COLOR[urgency];
  return (
    <div className="w-full h-full cursor-grab active:cursor-grabbing">
      <Canvas dpr={[1, 1.6]} camera={{ position: [0, 0, 5.2], fov: 45 }} gl={{ antialias: true, alpha: true }}>
        <ambientLight intensity={0.55} />
        <directionalLight position={[4, 5, 5]} intensity={1.5} />
        <pointLight position={[-4, -3, 3]} intensity={1.5} color={color} />
        <pointLight position={[4, 3, -3]} intensity={1.2} color="#38bdf8" />
        <Sparkles count={45} scale={6.5} size={1.8} speed={0.45} color={color} opacity={0.6} />

        {mode === 'dna' && <DnaDiagnosticHelix color={color} />}
        {mode === 'neural' && <NeuralDiagnosticCore color={color} />}
        {mode === 'molecular' && <MolecularShield color={color} />}

        <OrbitControls enableZoom={false} enablePan={false} rotateSpeed={0.75} />
      </Canvas>
    </div>
  );
};

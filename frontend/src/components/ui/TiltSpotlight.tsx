import React, { useRef, useState } from 'react';

interface TiltSpotlightProps {
  children: React.ReactNode;
  className?: string;
  spotlight?: string;
}

export const TiltSpotlight: React.FC<TiltSpotlightProps> = ({
  children,
  className = '',
  spotlight = 'rgba(45, 212, 191, 0.16)',
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState('perspective(1000px) rotateX(0deg) rotateY(0deg)');
  const [pos, setPos] = useState({ x: 50, y: 50 });
  const [hovered, setHovered] = useState(false);

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rx = ((y - rect.height / 2) / (rect.height / 2)) * -4.5;
    const ry = ((x - rect.width / 2) / (rect.width / 2)) * 4.5;
    setPos({ x: (x / rect.width) * 100, y: (y / rect.height) * 100 });
    setTransform(`perspective(1000px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale3d(1.01,1.01,1.01)`);
  };

  const onLeave = () => {
    setHovered(false);
    setTransform('perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)');
  };

  return (
    <div
      ref={ref}
      onMouseEnter={() => setHovered(true)}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      style={{
        transform,
        transition: hovered ? 'transform 0.1s ease-out' : 'transform 0.45s cubic-bezier(0.22,1,0.36,1)',
      }}
      className={`relative overflow-hidden rounded-2xl glass-card border border-white/10 hover:border-teal-400/40 transition-colors ${className}`}
    >
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: hovered ? 1 : 0,
          background: `radial-gradient(400px circle at ${pos.x}% ${pos.y}%, ${spotlight}, transparent 65%)`,
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
};

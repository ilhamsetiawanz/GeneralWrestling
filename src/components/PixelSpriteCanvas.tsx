import React, { useEffect, useRef } from 'react';
import { PixelAnimationState, PixelSpriteDNA } from '../types/game';
import { buildWrestlerPixelGrid, drawPixelGridToContext } from '../engine/pixelRenderer';

interface PixelSpriteCanvasProps {
  dna: PixelSpriteDNA;
  state?: PixelAnimationState;
  isChampion?: boolean;
  size?: number; // rendered square CSS px (should ideally be multiple of 24)
  flipX?: boolean;
  fps?: number;
  className?: string;
}

export const PixelSpriteCanvas: React.FC<PixelSpriteCanvasProps> = ({
  dna,
  state = 'idle',
  isChampion = false,
  size = 96,
  flipX = false,
  fps = 5,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let frame = 0;
    const render = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const scale = Math.max(1, Math.floor(size / 24));
      const internalSize = 24 * scale;
      if (canvas.width !== internalSize || canvas.height !== internalSize) {
        canvas.width = internalSize;
        canvas.height = internalSize;
      }

      ctx.clearRect(0, 0, internalSize, internalSize);
      const grid = buildWrestlerPixelGrid({ dna, state, frame, isChampion });
      drawPixelGridToContext(ctx, grid, 0, 0, scale, flipX);
    };

    render();
    const timer = window.setInterval(() => {
      frame = (frame + 1) % 4;
      render();
    }, Math.round(1000 / fps));

    return () => window.clearInterval(timer);
  }, [dna, state, isChampion, size, flipX, fps]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className={`pixelated select-none ${className}`}
    />
  );
};

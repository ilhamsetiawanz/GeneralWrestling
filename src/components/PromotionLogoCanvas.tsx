import React, { useEffect, useRef } from 'react';
import { PromotionLogo } from '../types/game';
import { buildPromotionLogoGrid, drawPixelGridToContext } from '../engine/pixelRenderer';

interface PromotionLogoCanvasProps {
  logo: PromotionLogo;
  size?: number;
  className?: string;
}

export const PromotionLogoCanvas: React.FC<PromotionLogoCanvasProps> = ({
  logo,
  size = 48,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const scale = Math.max(1, Math.floor(size / 16));
    const dim = 16 * scale;
    if (canvas.width !== dim || canvas.height !== dim) {
      canvas.width = dim;
      canvas.height = dim;
    }

    ctx.clearRect(0, 0, dim, dim);
    const grid = buildPromotionLogoGrid(logo);
    drawPixelGridToContext(ctx, grid, 0, 0, scale, false);
  }, [logo, size]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className={`pixelated select-none ${className}`}
    />
  );
};

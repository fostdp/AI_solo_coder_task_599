import React, { useRef, useEffect } from 'react';
import { CombustionState, temperatureToColor, noRateToColor } from '../engine/combustionEngine';

interface CombustionCanvasProps {
  state: CombustionState;
  showNORate: boolean;
}

const CombustionCanvas: React.FC<CombustionCanvasProps> = ({ state, showNORate }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(width, height) * 0.42;

    ctx.fillStyle = '#0a1628';
    ctx.fillRect(0, 0, width, height);

    const gridSize = state.temperatureField.length;
    const cellSize = (radius * 2) / gridSize;
    const startX = centerX - radius;
    const startY = centerY - radius;

    for (let i = 0; i < gridSize; i++) {
      for (let j = 0; j < gridSize; j++) {
        const x = startX + j * cellSize;
        const y = startY + i * cellSize;
        
        const dx = (x - centerX) / radius;
        const dy = (y - centerY) / radius;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist <= 1.0) {
          const temp = state.temperatureField[i][j];
          ctx.fillStyle = temperatureToColor(temp);
          ctx.fillRect(x, y, cellSize + 0.5, cellSize + 0.5);
          
          if (showNORate && state.noRateField[i][j] > 1) {
            ctx.fillStyle = noRateToColor(state.noRateField[i][j]);
            ctx.fillRect(x, y, cellSize + 0.5, cellSize + 0.5);
          }
        }
      }
    }

    const flameRadiusPixels = state.flameRadius * radius;
    if (flameRadiusPixels > 0) {
      const gradient = ctx.createRadialGradient(
        centerX, centerY, flameRadiusPixels * 0.8,
        centerX, centerY, flameRadiusPixels * 1.1
      );
      gradient.addColorStop(0, 'rgba(255, 200, 100, 0)');
      gradient.addColorStop(0.5, 'rgba(255, 150, 50, 0.4)');
      gradient.addColorStop(1, 'rgba(255, 100, 0, 0)');
      
      ctx.beginPath();
      ctx.arc(centerX, centerY, flameRadiusPixels * 1.1, 0, Math.PI * 2);
      ctx.fillStyle = gradient;
      ctx.fill();
      
      ctx.beginPath();
      ctx.arc(centerX, centerY, flameRadiusPixels, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 220, 150, 0.8)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(100, 150, 200, 0.6)';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(centerX, centerY, radius + 8, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(80, 120, 160, 0.3)';
    ctx.lineWidth = 12;
    ctx.stroke();

    const sparkAngle = -state.ignitionTiming;
    const angleRad = (sparkAngle - 90) * Math.PI / 180;
    const sparkX = centerX + Math.cos(angleRad) * (radius - 20);
    const sparkY = centerY + Math.sin(angleRad) * (radius - 20);
    
    if (state.crankAngle >= sparkAngle - 5 && state.crankAngle <= sparkAngle + 5) {
      const sparkIntensity = Math.max(0, 1 - Math.abs(state.crankAngle - sparkAngle) / 5);
      ctx.beginPath();
      ctx.arc(centerX, centerY, 5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${sparkIntensity})`;
      ctx.fill();
      
      ctx.beginPath();
      ctx.arc(centerX, centerY, 15, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0, 200, 255, ${sparkIntensity * 0.5})`;
      ctx.fill();
    }

    const displayAngle = ((state.crankAngle + 360) % 360);
    const tdcAngle = -90 * Math.PI / 180;
    const currentAngle = tdcAngle + (state.crankAngle) * Math.PI / 180;
    
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(
      centerX + Math.cos(currentAngle) * (radius - 30),
      centerY + Math.sin(currentAngle) * (radius - 30)
    );
    ctx.strokeStyle = '#00d4ff';
    ctx.lineWidth = 2;
    ctx.stroke();

    const crankX = centerX + Math.cos(currentAngle) * (radius - 30);
    const crankY = centerY + Math.sin(currentAngle) * (radius - 30);
    ctx.beginPath();
    ctx.arc(crankX, crankY, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#00d4ff';
    ctx.fill();

    ctx.fillStyle = '#8899aa';
    ctx.font = '12px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`TDC`, centerX, centerY - radius - 15);
    ctx.fillText(`${displayAngle.toFixed(0)}°CA`, centerX, centerY + radius + 25);

    const legendWidth = 20;
    const legendHeight = height * 0.6;
    const legendX = width - 40;
    const legendY = (height - legendHeight) / 2;

    const tempGradient = ctx.createLinearGradient(legendX, legendY + legendHeight, legendX, legendY);
    tempGradient.addColorStop(0, temperatureToColor(300));
    tempGradient.addColorStop(0.25, temperatureToColor(900));
    tempGradient.addColorStop(0.5, temperatureToColor(1500));
    tempGradient.addColorStop(0.75, temperatureToColor(2100));
    tempGradient.addColorStop(1, temperatureToColor(2800));
    
    ctx.fillStyle = tempGradient;
    ctx.fillRect(legendX, legendY, legendWidth, legendHeight);
    
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 1;
    ctx.strokeRect(legendX, legendY, legendWidth, legendHeight);

    ctx.fillStyle = '#8899aa';
    ctx.font = '10px JetBrains Mono, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('2800K', legendX + legendWidth + 8, legendY + 5);
    ctx.fillText('2000K', legendX + legendWidth + 8, legendY + legendHeight * 0.33);
    ctx.fillText('1200K', legendX + legendWidth + 8, legendY + legendHeight * 0.66);
    ctx.fillText('300K', legendX + legendWidth + 8, legendY + legendHeight - 2);

    if (showNORate) {
      ctx.fillStyle = 'rgba(150, 50, 200, 0.8)';
      ctx.fillRect(15, 15, 12, 12);
      ctx.fillStyle = '#aa99bb';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('NO生成速率', 32, 25);
    }

  }, [state, showNORate]);

  return (
    <canvas
      ref={canvasRef}
      width={500}
      height={500}
      className="rounded-xl shadow-2xl border border-slate-700/50"
    />
  );
};

export default CombustionCanvas;

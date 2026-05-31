import React, { useMemo } from 'react';
import { Activity, TrendingUp } from 'lucide-react';
import { TimeSeriesPoint } from '../engine/combustionEngine';

interface NOxRateChartProps {
  timeSeries: TimeSeriesPoint[];
}

const NOxRateChart: React.FC<NOxRateChartProps> = ({ timeSeries }) => {
  const canvasWidth = 500;
  const canvasHeight = 220;
  const padding = { top: 20, right: 20, bottom: 40, left: 55 };
  const chartWidth = canvasWidth - padding.left - padding.right;
  const chartHeight = canvasHeight - padding.top - padding.bottom;

  const scales = useMemo(() => {
    if (timeSeries.length === 0) {
      return {
        xMin: 0, xMax: 1,
        yTempMin: 0, yTempMax: 1,
        yNOxMin: 0, yNOxMax: 1,
        yConcMin: 0, yConcMax: 1,
      };
    }

    const xValues = timeSeries.map(p => p.crankAngle);
    const tempValues = timeSeries.map(p => p.temperature);
    const noxValues = timeSeries.map(p => p.noxRate);
    const concValues = timeSeries.map(p => p.noConcentration + p.no2Concentration);

    return {
      xMin: Math.min(...xValues),
      xMax: Math.max(...xValues),
      yTempMin: Math.min(...tempValues) - 100,
      yTempMax: Math.max(...tempValues) + 100,
      yNOxMin: 0,
      yNOxMax: Math.max(...noxValues, 10) * 1.2,
      yConcMin: 0,
      yConcMax: Math.max(...concValues, 10) * 1.2,
    };
  }, [timeSeries]);

  const toCanvasX = (x: number) => {
    const range = scales.xMax - scales.xMin || 1;
    return padding.left + ((x - scales.xMin) / range) * chartWidth;
  };

  const toCanvasY = (y: number, yMin: number, yMax: number) => {
    const range = yMax - yMin || 1;
    return padding.top + chartHeight - ((y - yMin) / range) * chartHeight;
  };

  const generatePath = (
    accessor: (p: TimeSeriesPoint) => number,
    yMin: number,
    yMax: number
  ) => {
    if (timeSeries.length < 2) return '';
    return timeSeries.map((p, i) => {
      const x = toCanvasX(p.crankAngle);
      const y = toCanvasY(accessor(p), yMin, yMax);
      return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
    }).join(' ');
  };

  const tempPath = generatePath(p => p.temperature, scales.yTempMin, scales.yTempMax);
  const noxPath = generatePath(p => p.noxRate, scales.yNOxMin, scales.yNOxMax);
  const concPath = generatePath(p => p.noConcentration + p.no2Concentration, scales.yConcMin, scales.yConcMax);

  const xTicks = useMemo(() => {
    const ticks = [];
    const step = Math.ceil((scales.xMax - scales.xMin) / 5);
    for (let i = Math.floor(scales.xMin); i <= Math.ceil(scales.xMax); i += Math.max(1, step)) {
      ticks.push(i);
    }
    return ticks;
  }, [scales]);

  return (
    <div className="bg-slate-800/80 backdrop-blur-sm rounded-xl p-5 border border-slate-700/50 shadow-xl">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-cyan-400" />
          <h2 className="text-lg font-semibold text-white">NOx生成速率实时曲线</h2>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-0.5 bg-orange-400 rounded" />
            <span className="text-slate-400">温度</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-0.5 bg-cyan-400 rounded" />
            <span className="text-slate-400">NOx生成速率</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-0.5 bg-purple-400 rounded" />
            <span className="text-slate-400">NOx浓度</span>
          </div>
        </div>
      </div>

      <div className="relative">
        <svg width={canvasWidth} height={canvasHeight} className="w-full h-auto">
          {[0, 0.25, 0.5, 0.75, 1].map(f => (
            <line
              key={f}
              x1={padding.left}
              x2={canvasWidth - padding.right}
              y1={padding.top + chartHeight * f}
              y2={padding.top + chartHeight * f}
              stroke="rgba(255,255,255,0.05)"
              strokeDasharray="4,4"
            />
          ))}

          {xTicks.map(tick => (
            <g key={tick}>
              <line
                x1={toCanvasX(tick)}
                x2={toCanvasX(tick)}
                y1={padding.top}
                y2={padding.top + chartHeight}
                stroke="rgba(255,255,255,0.05)"
              />
              <text
                x={toCanvasX(tick)}
                y={canvasHeight - padding.bottom + 20}
                textAnchor="middle"
                fill="rgba(255,255,255,0.4)"
                fontSize="10"
                fontFamily="monospace"
              >
                {tick}°
              </text>
            </g>
          ))}

          <text
            x={padding.left / 2}
            y={canvasHeight / 2}
            textAnchor="middle"
            fill="rgba(255,255,255,0.4)"
            fontSize="10"
            transform={`rotate(-90, ${padding.left / 2}, ${canvasHeight / 2})`}
          >
            曲轴转角 (°CA)
          </text>

          <path
            d={tempPath}
            fill="none"
            stroke="#f97316"
            strokeWidth="2"
            opacity="0.8"
          />

          <path
            d={noxPath}
            fill="none"
            stroke="#22d3ee"
            strokeWidth="2"
          />

          <path
            d={concPath}
            fill="none"
            stroke="#a855f7"
            strokeWidth="2"
            strokeDasharray="6,3"
          />
        </svg>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-3">
        <div className="bg-slate-700/50 rounded-lg p-2 flex items-center justify-between">
          <div>
            <div className="text-[10px] text-slate-500">峰值温度</div>
            <div className="text-orange-400 font-mono text-sm font-bold">
              {timeSeries.length > 0 
                ? Math.max(...timeSeries.map(p => p.temperature)).toFixed(0) 
                : 0}K
            </div>
          </div>
          <TrendingUp className="w-4 h-4 text-orange-400/50" />
        </div>
        <div className="bg-slate-700/50 rounded-lg p-2 flex items-center justify-between">
          <div>
            <div className="text-[10px] text-slate-500">峰值速率</div>
            <div className="text-cyan-400 font-mono text-sm font-bold">
              {timeSeries.length > 0 
                ? Math.max(...timeSeries.map(p => p.noxRate)).toFixed(2) 
                : 0}
            </div>
          </div>
          <Activity className="w-4 h-4 text-cyan-400/50" />
        </div>
        <div className="bg-slate-700/50 rounded-lg p-2 flex items-center justify-between">
          <div>
            <div className="text-[10px] text-slate-500">累计NOx</div>
            <div className="text-purple-400 font-mono text-sm font-bold">
              {timeSeries.length > 0 
                ? Math.max(...timeSeries.map(p => p.noConcentration + p.no2Concentration)).toFixed(1) 
                : 0}ppm
            </div>
          </div>
          <Activity className="w-4 h-4 text-purple-400/50" />
        </div>
      </div>
    </div>
  );
};

export default NOxRateChart;

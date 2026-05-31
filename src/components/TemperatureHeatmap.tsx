import React from 'react';
import { Thermometer } from 'lucide-react';

interface TemperatureHeatmapProps {
  temperatureField: number[][];
}

const TemperatureHeatmap: React.FC<TemperatureHeatmapProps> = ({ temperatureField }) => {
  const getColor = (temp: number) => {
    const t = Math.max(0, Math.min(1, (temp - 300) / 2500));
    
    if (t < 0.2) {
      const f = t / 0.2;
      return `rgb(${Math.floor(30 + 50 * f)}, ${Math.floor(80 + 100 * f)}, ${Math.floor(150 + 105 * f)})`;
    } else if (t < 0.4) {
      const f = (t - 0.2) / 0.2;
      return `rgb(${Math.floor(80 + 100 * f)}, ${Math.floor(180 + 50 * f)}, ${Math.floor(255 - 100 * f)})`;
    } else if (t < 0.6) {
      const f = (t - 0.4) / 0.2;
      return `rgb(${Math.floor(180 + 75 * f)}, ${Math.floor(230 - 30 * f)}, ${Math.floor(155 - 100 * f)})`;
    } else if (t < 0.8) {
      const f = (t - 0.6) / 0.2;
      return `rgb(${Math.floor(255)}, ${Math.floor(200 - 100 * f)}, ${Math.floor(55 - 40 * f)})`;
    } else {
      const f = (t - 0.8) / 0.2;
      return `rgb(${Math.floor(255)}, ${Math.floor(100 - 60 * f)}, ${Math.floor(15 + 10 * f)})`;
    }
  };

  const getTempStats = () => {
    const temps = temperatureField.flat().filter(t => t > 300);
    if (temps.length === 0) return { avg: 300, max: 300, min: 300 };
    return {
      avg: temps.reduce((a, b) => a + b, 0) / temps.length,
      max: Math.max(...temps),
      min: Math.min(...temps),
    };
  };

  const stats = getTempStats();

  return (
    <div className="bg-slate-800/80 backdrop-blur-sm rounded-xl p-5 border border-slate-700/50 shadow-xl">
      <div className="flex items-center gap-2 mb-4">
        <Thermometer className="w-5 h-5 text-orange-400" />
        <h2 className="text-lg font-semibold text-white">温度场热力图</h2>
      </div>

      <div className="relative">
        <div 
          className="grid gap-px bg-slate-700/50 rounded-lg overflow-hidden"
          style={{ 
            gridTemplateColumns: `repeat(${temperatureField[0]?.length || 50}, 1fr)`,
          }}
        >
          {temperatureField.map((row, i) =>
            row.map((temp, j) => (
              <div
                key={`${i}-${j}`}
                className="aspect-square transition-colors duration-75"
                style={{ backgroundColor: getColor(temp) }}
                title={`${temp.toFixed(0)}K`}
              />
            ))
          )}
        </div>

        <div className="absolute bottom-2 left-2 right-2 flex items-center gap-2">
          <span className="text-[10px] text-slate-400 font-mono">300K</span>
          <div className="flex-1 h-2 rounded-full bg-gradient-to-r from-blue-400 via-cyan-400 via-green-400 via-yellow-400 via-orange-400 to-red-600" />
          <span className="text-[10px] text-slate-400 font-mono">2800K</span>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3">
        <div className="bg-slate-700/50 rounded-lg p-2 text-center">
          <div className="text-[10px] text-slate-500 mb-1">最高温度</div>
          <div className="text-orange-400 font-mono text-sm font-bold">
            {stats.max.toFixed(0)}K
          </div>
        </div>
        <div className="bg-slate-700/50 rounded-lg p-2 text-center">
          <div className="text-[10px] text-slate-500 mb-1">平均温度</div>
          <div className="text-yellow-400 font-mono text-sm font-bold">
            {stats.avg.toFixed(0)}K
          </div>
        </div>
        <div className="bg-slate-700/50 rounded-lg p-2 text-center">
          <div className="text-[10px] text-slate-500 mb-1">最低温度</div>
          <div className="text-blue-400 font-mono text-sm font-bold">
            {stats.min.toFixed(0)}K
          </div>
        </div>
      </div>
    </div>
  );
};

export default TemperatureHeatmap;

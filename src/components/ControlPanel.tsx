import React from 'react';
import { Settings, RotateCcw, Flame, Gauge } from 'lucide-react';

interface ControlPanelProps {
  equivalenceRatio: number;
  ignitionTiming: number;
  onEquivalenceRatioChange: (value: number) => void;
  onIgnitionTimingChange: (value: number) => void;
  onReset: () => void;
}

const ControlPanel: React.FC<ControlPanelProps> = ({
  equivalenceRatio,
  ignitionTiming,
  onEquivalenceRatioChange,
  onIgnitionTimingChange,
  onReset,
}) => {
  return (
    <div className="bg-slate-800/80 backdrop-blur-sm rounded-xl p-5 border border-slate-700/50 shadow-xl">
      <div className="flex items-center gap-2 mb-5">
        <Settings className="w-5 h-5 text-cyan-400" />
        <h2 className="text-lg font-semibold text-white">燃烧参数控制</h2>
      </div>

      <div className="space-y-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-orange-400" />
              <label className="text-sm text-slate-300">当量比 (φ)</label>
            </div>
            <span className="text-lg font-mono text-cyan-400 font-bold">
              {equivalenceRatio.toFixed(2)}
            </span>
          </div>
          <input
            type="range"
            min="0.5"
            max="2.0"
            step="0.01"
            value={equivalenceRatio}
            onChange={(e) => onEquivalenceRatioChange(parseFloat(e.target.value))}
            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer slider"
          />
          <div className="flex justify-between text-xs text-slate-500">
            <span>0.5 稀燃</span>
            <span className="text-green-400">1.0 理论</span>
            <span>2.0 浓燃</span>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Gauge className="w-4 h-4 text-yellow-400" />
              <label className="text-sm text-slate-300">点火正时</label>
            </div>
            <span className="text-lg font-mono text-cyan-400 font-bold">
              {ignitionTiming.toFixed(0)}°CA BTDC
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="40"
            step="1"
            value={ignitionTiming}
            onChange={(e) => onIgnitionTimingChange(parseFloat(e.target.value))}
            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer slider"
          />
          <div className="flex justify-between text-xs text-slate-500">
            <span>0° TDC</span>
            <span>20°</span>
            <span>40°</span>
          </div>
        </div>

        <div className="pt-2">
          <button
            onClick={onReset}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-all duration-200 hover:shadow-lg hover:shadow-cyan-500/20"
          >
            <RotateCcw className="w-4 h-4" />
            重置参数
          </button>
        </div>
      </div>

      <style>{`
        .slider::-webkit-slider-thumb {
          appearance: none;
          width: 18px;
          height: 18px;
          background: linear-gradient(135deg, #00d4ff 0%, #0099cc 100%);
          border-radius: 50%;
          cursor: pointer;
          box-shadow: 0 0 10px rgba(0, 212, 255, 0.5);
          transition: transform 0.2s;
        }
        .slider::-webkit-slider-thumb:hover {
          transform: scale(1.1);
        }
        .slider::-moz-range-thumb {
          width: 18px;
          height: 18px;
          background: linear-gradient(135deg, #00d4ff 0%, #0099cc 100%);
          border-radius: 50%;
          cursor: pointer;
          border: none;
          box-shadow: 0 0 10px rgba(0, 212, 255, 0.5);
        }
      `}</style>
    </div>
  );
};

export default ControlPanel;

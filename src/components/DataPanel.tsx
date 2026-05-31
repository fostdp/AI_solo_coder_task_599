import React from 'react';
import { Thermometer, Wind, Zap, TrendingUp, Activity, Eye, EyeOff, Atom, Cloud } from 'lucide-react';
import { CombustionState } from '../engine/combustionEngine';

interface DataPanelProps {
  state: CombustionState;
  showNORate: boolean;
  onToggleNORate: () => void;
}

const DataPanel: React.FC<DataPanelProps> = ({ state, showNORate, onToggleNORate }) => {
  const dataCards = [
    {
      icon: Thermometer,
      label: '最高温度',
      value: `${state.maxTemperature.toFixed(0)} K`,
      color: 'text-orange-400',
      bgColor: 'bg-orange-500/10',
    },
    {
      icon: Atom,
      label: 'NO 浓度',
      value: `${state.noConcentration.toFixed(1)} ppm`,
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/10',
    },
    {
      icon: Cloud,
      label: 'NO2 浓度',
      value: `${state.no2Concentration.toFixed(1)} ppm`,
      color: 'text-amber-400',
      bgColor: 'bg-amber-500/10',
    },
    {
      icon: Wind,
      label: 'NOx 总浓度',
      value: `${state.noxConcentration.toFixed(1)} ppm`,
      color: 'text-purple-400',
      bgColor: 'bg-purple-500/10',
    },
    {
      icon: TrendingUp,
      label: '热NOx',
      value: `${state.thermalNOx.toFixed(1)} ppm`,
      color: 'text-red-400',
      bgColor: 'bg-red-500/10',
    },
    {
      icon: Zap,
      label: '燃料NOx',
      value: `${state.fuelNOx.toFixed(1)} ppm`,
      color: 'text-yellow-400',
      bgColor: 'bg-yellow-500/10',
    },
    {
      icon: Activity,
      label: '燃烧效率',
      value: `${state.combustionEfficiency.toFixed(1)} %`,
      color: 'text-green-400',
      bgColor: 'bg-green-500/10',
    },
  ];

  return (
    <div className="bg-slate-800/80 backdrop-blur-sm rounded-xl p-5 border border-slate-700/50 shadow-xl">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-lg font-semibold text-white">实时数据</h2>
        <button
          onClick={onToggleNORate}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-all ${
            showNORate
              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
              : 'bg-slate-700/50 text-slate-400 hover:bg-slate-700'
          }`}
        >
          {showNORate ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
          NO速率
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3">
        {dataCards.map((card, index) => (
          <div
            key={index}
            className={`${card.bgColor} rounded-lg p-3 border border-white/5 hover:border-white/10 transition-all`}
          >
            <div className="flex items-center gap-2 mb-1">
              <card.icon className={`w-4 h-4 ${card.color}`} />
              <span className="text-xs text-slate-400">{card.label}</span>
            </div>
            <div className={`text-2xl font-mono font-bold ${card.color}`}>
              {card.value}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 pt-4 border-t border-slate-700/50">
        <div className="text-xs text-slate-500 space-y-1">
          <div className="flex justify-between">
            <span>火焰半径:</span>
            <span className="text-slate-400">{(state.flameRadius * 100).toFixed(0)}%</span>
          </div>
          <div className="flex justify-between">
            <span>燃烧进度:</span>
            <span className="text-slate-400">{(state.combustionProgress * 100).toFixed(0)}%</span>
          </div>
          <div className="flex justify-between">
            <span>点火状态:</span>
            <span className={state.isIgnited ? 'text-green-400' : 'text-slate-400'}>
              {state.isIgnited ? '已点火' : '等待'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DataPanel;

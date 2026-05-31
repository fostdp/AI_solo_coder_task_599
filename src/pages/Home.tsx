import { useState, useEffect, useCallback } from 'react';
import { Beaker, Play, Pause, RefreshCw, LayoutGrid, LineChart } from 'lucide-react';
import CombustionCanvas from '../components/CombustionCanvas';
import ControlPanel from '../components/ControlPanel';
import DataPanel from '../components/DataPanel';
import SnapshotManager from '../components/SnapshotManager';
import TemperatureHeatmap from '../components/TemperatureHeatmap';
import NOxRateChart from '../components/NOxRateChart';
import {
  createInitialState,
  simulateCombustionStep,
  CombustionState,
  SimulationParams,
} from '../engine/combustionEngine';

const DEFAULT_PARAMS: SimulationParams = {
  equivalenceRatio: 1.0,
  ignitionTiming: 20,
};

interface Snapshot {
  id: number;
  equivalenceRatio: number;
  ignitionTiming: number;
  maxTemperature: number;
  noConcentration: number;
  no2Concentration: number;
  noxConcentration: number;
  thermalNOx: number;
  fuelNOx: number;
  combustionEfficiency: number;
  flameRadius: number;
  crankAngle: number;
  createdAt: string;
}

export default function Home() {
  const [params, setParams] = useState<SimulationParams>(DEFAULT_PARAMS);
  const [combustionState, setCombustionState] = useState<CombustionState>(() =>
    createInitialState(DEFAULT_PARAMS)
  );
  const [isRunning, setIsRunning] = useState(true);
  const [showNORate, setShowNORate] = useState(false);
  const [activeTab, setActiveTab] = useState<'canvas' | 'heatmap' | 'chart'>('canvas');

  useEffect(() => {
    if (!isRunning) return;

    const animationFrame = setInterval(() => {
      setCombustionState((prevState) =>
        simulateCombustionStep(prevState, params, 0.15)
      );
    }, 50);

    return () => clearInterval(animationFrame);
  }, [isRunning, params]);

  const handleEquivalenceRatioChange = useCallback((value: number) => {
    setParams((prev) => ({ ...prev, equivalenceRatio: value }));
  }, []);

  const handleIgnitionTimingChange = useCallback((value: number) => {
    setParams((prev) => ({ ...prev, ignitionTiming: value }));
  }, []);

  const handleReset = useCallback(() => {
    setParams(DEFAULT_PARAMS);
    setCombustionState(createInitialState(DEFAULT_PARAMS));
  }, []);

  const handleRestart = useCallback(() => {
    setCombustionState(createInitialState(params));
  }, [params]);

  const handleLoadSnapshot = useCallback((snapshot: Snapshot) => {
    setParams({
      equivalenceRatio: snapshot.equivalenceRatio,
      ignitionTiming: snapshot.ignitionTiming,
    });
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <header className="border-b border-slate-700/50 bg-slate-900/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
                <Beaker className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">氨燃料内燃机 NOx 生成模拟</h1>
                <p className="text-xs text-slate-400">Ammonia Fuel Combustion NOx Emission Simulator</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsRunning(!isRunning)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
                  isRunning
                    ? 'bg-orange-500/20 text-orange-300 hover:bg-orange-500/30 border border-orange-500/30'
                    : 'bg-green-500/20 text-green-300 hover:bg-green-500/30 border border-green-500/30'
                }`}
              >
                {isRunning ? (
                  <>
                    <Pause className="w-4 h-4" />
                    暂停
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    运行
                  </>
                )}
              </button>
              <button
                onClick={handleRestart}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-700/50 text-slate-300 hover:bg-slate-700 transition-all border border-slate-600/30"
              >
                <RefreshCw className="w-4 h-4" />
                重启动画
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-3 space-y-4">
            <ControlPanel
              equivalenceRatio={params.equivalenceRatio}
              ignitionTiming={params.ignitionTiming}
              onEquivalenceRatioChange={handleEquivalenceRatioChange}
              onIgnitionTimingChange={handleIgnitionTimingChange}
              onReset={handleReset}
            />
            
            <div className="bg-slate-800/80 backdrop-blur-sm rounded-xl p-4 border border-slate-700/50">
              <h3 className="text-sm font-medium text-slate-300 mb-3">NOx生成机理</h3>
              <div className="space-y-2 text-xs text-slate-400">
                <div className="p-2 bg-slate-700/30 rounded">
                  <span className="text-red-400 font-semibold">热NOx (Zeldovich):</span>
                  <p className="mt-1">高温下N₂与O₂反应生成，T{'>'}1800K时显著</p>
                </div>
                <div className="p-2 bg-slate-700/30 rounded">
                  <span className="text-yellow-400 font-semibold">燃料NOx:</span>
                  <p className="mt-1">氨(NH₃)氧化生成，NH₃→NH₂→NH→N→NO</p>
                </div>
              </div>
            </div>

            <div className="bg-slate-800/80 backdrop-blur-sm rounded-xl p-4 border border-slate-700/50">
              <h3 className="text-sm font-medium text-slate-300 mb-3">低NOx燃烧策略</h3>
              <div className="space-y-2 text-xs text-slate-400">
                <div className="p-2 bg-green-900/30 rounded border border-green-500/30">
                  <span className="text-green-400 font-semibold">• 稀燃策略</span>
                  <p className="mt-1">φ=0.8~0.9，降低峰值温度</p>
                </div>
                <div className="p-2 bg-blue-900/30 rounded border border-blue-500/30">
                  <span className="text-blue-400 font-semibold">• 点火正时推迟</span>
                  <p className="mt-1">TDC附近点火，减少高温停留时间</p>
                </div>
                <div className="p-2 bg-purple-900/30 rounded border border-purple-500/30">
                  <span className="text-purple-400 font-semibold">• 当量比优化</span>
                  <p className="mt-1">避开φ=1.0~1.2的NOx高发区</p>
                </div>
              </div>
            </div>
          </div>

          <div className="col-span-6 flex flex-col items-center">
            <div className="w-full mb-4">
              <div className="flex gap-2 p-1 bg-slate-800/50 rounded-lg w-fit">
                <button
                  onClick={() => setActiveTab('canvas')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm transition-all ${
                    activeTab === 'canvas'
                      ? 'bg-slate-700 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Beaker className="w-4 h-4" />
                  燃烧动画
                </button>
                <button
                  onClick={() => setActiveTab('heatmap')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm transition-all ${
                    activeTab === 'heatmap'
                      ? 'bg-slate-700 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                  温度热力图
                </button>
                <button
                  onClick={() => setActiveTab('chart')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm transition-all ${
                    activeTab === 'chart'
                      ? 'bg-slate-700 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <LineChart className="w-4 h-4" />
                  实时曲线
                </button>
              </div>
            </div>

            <div className="w-full min-h-[400px]">
              {activeTab === 'canvas' && (
                <div className="relative">
                  <CombustionCanvas state={combustionState} showNORate={showNORate} />
                  
                  <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-4 px-4 py-2 bg-slate-900/90 backdrop-blur-sm rounded-full border border-slate-700/50">
                    <div className="text-center">
                      <div className="text-[10px] text-slate-500">曲轴转角</div>
                      <div className="text-cyan-400 font-mono text-sm font-bold">
                        {combustionState.crankAngle >= 0 ? '+' : ''}{combustionState.crankAngle.toFixed(1)}°
                      </div>
                    </div>
                    <div className="w-px h-8 bg-slate-700" />
                    <div className="text-center">
                      <div className="text-[10px] text-slate-500">当量比 φ</div>
                      <div className="text-orange-400 font-mono text-sm font-bold">
                        {combustionState.equivalenceRatio.toFixed(2)}
                      </div>
                    </div>
                    <div className="w-px h-8 bg-slate-700" />
                    <div className="text-center">
                      <div className="text-[10px] text-slate-500">点火正时</div>
                      <div className="text-green-400 font-mono text-sm font-bold">
                        {combustionState.ignitionTiming}°BTDC
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'heatmap' && (
                <TemperatureHeatmap temperatureField={combustionState.temperatureField} />
              )}

              {activeTab === 'chart' && (
                <NOxRateChart timeSeries={combustionState.timeSeries} />
              )}
            </div>

            <div className="mt-6 text-center text-slate-500 text-xs max-w-md">
              <p>拖动左侧滑块调整燃烧参数，观察火焰传播、温度场分布及NOx生成变化</p>
              <p className="mt-1">点击"保存"按钮可将当前燃烧状态和时间序列数据存入数据库</p>
            </div>
          </div>

          <div className="col-span-4 space-y-4">
            <DataPanel
              state={combustionState}
              showNORate={showNORate}
              onToggleNORate={() => setShowNORate(!showNORate)}
            />
            <SnapshotManager
              currentState={combustionState}
              onLoadSnapshot={handleLoadSnapshot}
            />
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-700/50 mt-8 py-4">
        <div className="max-w-7xl mx-auto px-4 text-center text-xs text-slate-500">
          <p>基于简化热NOx(Zeldovich)机理和燃料NOx机理的氨燃料燃烧模拟</p>
          <p className="mt-1">本模拟为教学演示用途，实际排放需结合详细化学反应动力学计算</p>
        </div>
      </footer>
    </div>
  );
}

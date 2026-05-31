import React, { useState, useEffect } from 'react';
import { Save, FolderOpen, Trash2, History, Loader2 } from 'lucide-react';
import { CombustionState } from '../engine/combustionEngine';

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

interface SnapshotManagerProps {
  currentState: CombustionState;
  onLoadSnapshot: (snapshot: Snapshot) => void;
}

const SnapshotManager: React.FC<SnapshotManagerProps> = ({ currentState, onLoadSnapshot }) => {
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchSnapshots = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/snapshots');
      const data = await response.json();
      setSnapshots(data);
    } catch (error) {
      console.error('Failed to fetch snapshots:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSnapshots();
  }, []);

  const handleSaveSnapshot = async () => {
    setSaving(true);
    try {
      const response = await fetch('/api/snapshots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          equivalenceRatio: currentState.equivalenceRatio,
          ignitionTiming: currentState.ignitionTiming,
          maxTemperature: currentState.maxTemperature,
          noConcentration: currentState.noConcentration,
          no2Concentration: currentState.no2Concentration,
          noxConcentration: currentState.noxConcentration,
          thermalNOx: currentState.thermalNOx,
          fuelNOx: currentState.fuelNOx,
          combustionEfficiency: currentState.combustionEfficiency,
          flameRadius: currentState.flameRadius,
          crankAngle: currentState.crankAngle,
        }),
      });
      
      if (response.ok) {
        const snapshot = await response.json();
        
        if (currentState.timeSeries && currentState.timeSeries.length > 0) {
          const timeSeriesData = currentState.timeSeries.map(point => ({
            snapshotId: snapshot.id,
            crankAngle: point.crankAngle,
            temperature: point.temperature,
            noConcentration: point.noConcentration,
            no2Concentration: point.no2Concentration,
            noxRate: point.noxRate,
            thermalNOx: point.thermalNOx,
            fuelNOx: point.fuelNOx,
          }));
          
          await fetch('/api/time-series', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(timeSeriesData),
          });
        }
        
        fetchSnapshots();
      }
    } catch (error) {
      console.error('Failed to save snapshot:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSnapshot = async (id: number) => {
    try {
      await fetch(`/api/snapshots/${id}`, { method: 'DELETE' });
      fetchSnapshots();
    } catch (error) {
      console.error('Failed to delete snapshot:', error);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  return (
    <div className="bg-slate-800/80 backdrop-blur-sm rounded-xl p-5 border border-slate-700/50 shadow-xl">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-cyan-400" />
          <h2 className="text-lg font-semibold text-white">排放快照</h2>
        </div>
        <button
          onClick={handleSaveSnapshot}
          disabled={saving}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 rounded-lg text-sm transition-all border border-cyan-500/30 disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          保存
        </button>
      </div>

      <div className="h-64 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="w-6 h-6 text-cyan-400 animate-spin" />
          </div>
        ) : snapshots.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-500">
            <FolderOpen className="w-10 h-10 mb-2 opacity-50" />
            <span className="text-sm">暂无快照</span>
          </div>
        ) : (
          snapshots.map((snapshot) => (
            <div
              key={snapshot.id}
              className="bg-slate-700/50 rounded-lg p-3 border border-slate-600/30 hover:border-cyan-500/30 transition-all group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-slate-400 font-mono">
                  #{snapshot.id} {formatDate(snapshot.createdAt)}
                </span>
                <div className="flex gap-1">
                  <button
                    onClick={() => onLoadSnapshot(snapshot)}
                    className="p-1.5 text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/20 rounded transition-all"
                    title="加载参数"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDeleteSnapshot(snapshot.id)}
                    className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/20 rounded transition-all"
                    title="删除"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">当量比:</span>
                  <span className="text-slate-300 font-mono">{snapshot.equivalenceRatio.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">点火正时:</span>
                  <span className="text-slate-300 font-mono">{snapshot.ignitionTiming}°</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">温度:</span>
                  <span className="text-orange-400 font-mono">{snapshot.maxTemperature.toFixed(0)}K</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">NO:</span>
                  <span className="text-blue-400 font-mono">{snapshot.noConcentration.toFixed(1)}ppm</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">NO₂:</span>
                  <span className="text-amber-400 font-mono">{snapshot.no2Concentration.toFixed(1)}ppm</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">NOx:</span>
                  <span className="text-purple-400 font-mono">{snapshot.noxConcentration.toFixed(1)}ppm</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.05);
          border-radius: 2px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.2);
          border-radius: 2px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.3);
        }
      `}</style>
    </div>
  );
};

export default SnapshotManager;

import { describe, it, expect } from 'vitest';
import {
  createInitialState,
  simulateCombustionStep,
  CombustionState,
  SimulationParams,
} from '../src/engine/combustionEngine';

describe('燃烧引擎单元测试', () => {
  const runFullCombustion = (params: SimulationParams): CombustionState => {
    let state = createInitialState(params);
    for (let i = 0; i < 200; i++) {
      state = simulateCombustionStep(state, params, 0.1);
    }
    return state;
  };

  describe('测试1: 当量比从0.8到1.4变化时NOx是否呈双峰曲线', () => {
    const equivalenceRatios = [0.8, 0.9, 1.0, 1.1, 1.2, 1.3, 1.4];
    const results: { phi: number; nox: number; fuelNOx: number; thermalNOx: number }[] = [];

    equivalenceRatios.forEach((phi) => {
      const params: SimulationParams = {
        equivalenceRatio: phi,
        ignitionTiming: 20,
      };
      const state = runFullCombustion(params);
      results.push({
        phi,
        nox: state.noxConcentration,
        fuelNOx: state.fuelNOx,
        thermalNOx: state.thermalNOx,
      });
    });

    console.log('\n=== 测试1: 当量比变化NOx输出 ===');
    results.forEach((r) => {
      console.log(`φ=${r.phi.toFixed(1)}: NOx=${r.nox.toFixed(1)}ppm (热:${r.thermalNOx.toFixed(1)} + 燃料:${r.fuelNOx.toFixed(1)})`);
    });

    it('断言1.1: 稀燃区(0.8-1.0)热NOx随当量比增加而上升', () => {
      const leanRegion = results.filter((r) => r.phi <= 1.0);
      for (let i = 1; i < leanRegion.length; i++) {
        expect(leanRegion[i].thermalNOx).toBeGreaterThan(leanRegion[i - 1].thermalNOx);
      }
    });

    it('断言1.2: 富燃区(1.0-1.4)燃料NOx随当量比增加而显著上升', () => {
      const richRegion = results.filter((r) => r.phi >= 1.0);
      for (let i = 1; i < richRegion.length; i++) {
        expect(richRegion[i].fuelNOx).toBeGreaterThan(richRegion[i - 1].fuelNOx);
      }
    });

    it('断言1.3: 当量比>1.2时燃料NOx增量应超过20%', () => {
      const phi10 = results.find((r) => r.phi === 1.0);
      const phi12 = results.find((r) => r.phi === 1.2);
      const phi14 = results.find((r) => r.phi === 1.4);

      expect(phi10).toBeDefined();
      expect(phi12).toBeDefined();
      expect(phi14).toBeDefined();

      const increase12 = ((phi12!.fuelNOx - phi10!.fuelNOx) / phi10!.fuelNOx) * 100;
      const increase14 = ((phi14!.fuelNOx - phi10!.fuelNOx) / phi10!.fuelNOx) * 100;

      console.log(`  φ1.0→φ1.2 燃料NOx增幅: ${increase12.toFixed(1)}%`);
      console.log(`  φ1.0→φ1.4 燃料NOx增幅: ${increase14.toFixed(1)}%`);

      expect(increase14).toBeGreaterThan(20);
    });

    it('断言1.4: NOx总浓度在φ=1.0附近和φ>1.3处呈现双峰特征', () => {
      const sortedByNox = [...results].sort((a, b) => b.nox - a.nox);
      const top2 = sortedByNox.slice(0, 2);
      const topPhis = top2.map((t) => t.phi).sort();

      console.log(`  NOx峰值位置: φ=${topPhis[0].toFixed(1)} 和 φ=${topPhis[1].toFixed(1)}`);

      expect(topPhis[0]).toBeLessThanOrEqual(1.1);
      expect(topPhis[1]).toBeGreaterThanOrEqual(1.2);
    });
  });

  describe('测试2: 点火正时从上止点前30度推迟到上止点后10度时NOx是否下降', () => {
    const ignitionTimings = [30, 20, 10, 0, -10];
    const results: { timing: number; nox: number; maxTemp: number; progress: number }[] = [];

    ignitionTimings.forEach((timing) => {
      const params: SimulationParams = {
        equivalenceRatio: 1.0,
        ignitionTiming: Math.abs(timing),
      };
      
      let state = createInitialState(params);
      if (timing < 0) {
        state.crankAngle = -timing - 5;
      }
      
      for (let i = 0; i < 150; i++) {
        state = simulateCombustionStep(state, params, 0.1);
      }
      results.push({
        timing,
        nox: state.noxConcentration,
        maxTemp: state.maxTemperature,
        progress: state.combustionProgress,
      });
    });

    console.log('\n=== 测试2: 点火正时变化NOx输出 ===');
    results.forEach((r) => {
      const timingStr = r.timing > 0 ? `${r.timing}°BTDC` : r.timing === 0 ? 'TDC' : `${Math.abs(r.timing)}°ATDC`;
      console.log(`点火正时${timingStr}: NOx=${r.nox.toFixed(1)}ppm, 最高温=${r.maxTemp.toFixed(0)}K`);
    });

    it('断言2.1: 点火正时从30°BTDC推迟到TDC时，NOx浓度应下降', () => {
      const btdc30 = results.find((r) => r.timing === 30);
      const tdc = results.find((r) => r.timing === 0);

      expect(btdc30).toBeDefined();
      expect(tdc).toBeDefined();
      expect(tdc!.nox).toBeLessThan(btdc30!.nox);

      const decrease = ((btdc30!.nox - tdc!.nox) / btdc30!.nox) * 100;
      console.log(`  30°BTDC→TDC NOx下降: ${decrease.toFixed(1)}%`);
    });

    it('断言2.2: 点火正时进一步推迟到10°ATDC时，NOx应继续下降', () => {
      const tdc = results.find((r) => r.timing === 0);
      const atdc10 = results.find((r) => r.timing === -10);

      expect(tdc).toBeDefined();
      expect(atdc10).toBeDefined();
      expect(atdc10!.nox).toBeLessThan(tdc!.nox);

      const decrease = ((tdc!.nox - atdc10!.nox) / tdc!.nox) * 100;
      console.log(`  TDC→10°ATDC NOx下降: ${decrease.toFixed(1)}%`);
    });

    it('断言2.3: 总降幅(30°BTDC→10°ATDC)应超过30%', () => {
      const btdc30 = results.find((r) => r.timing === 30);
      const atdc10 = results.find((r) => r.timing === -10);

      expect(btdc30).toBeDefined();
      expect(atdc10).toBeDefined();

      const totalDecrease = ((btdc30!.nox - atdc10!.nox) / btdc30!.nox) * 100;
      console.log(`  总降幅(30°BTDC→10°ATDC): ${totalDecrease.toFixed(1)}%`);

      expect(totalDecrease).toBeGreaterThan(30);
    });

    it('断言2.4: 推迟点火时最高温度应同步下降', () => {
      const btdc30 = results.find((r) => r.timing === 30);
      const atdc10 = results.find((r) => r.timing === -10);

      expect(btdc30).toBeDefined();
      expect(atdc10).toBeDefined();
      expect(atdc10!.maxTemp).toBeLessThan(btdc30!.maxTemp);

      const tempDecrease = btdc30!.maxTemp - atdc10!.maxTemp;
      console.log(`  最高温度下降: ${tempDecrease.toFixed(0)}K`);
    });
  });

  describe('测试3: 燃烧状态包含NO和NO2分浓度数据', () => {
    const params: SimulationParams = {
      equivalenceRatio: 1.0,
      ignitionTiming: 20,
    };
    const state = runFullCombustion(params);

    it('断言3.1: 状态对象应包含noConcentration字段', () => {
      expect(state).toHaveProperty('noConcentration');
      expect(typeof state.noConcentration).toBe('number');
    });

    it('断言3.2: 状态对象应包含no2Concentration字段', () => {
      expect(state).toHaveProperty('no2Concentration');
      expect(typeof state.no2Concentration).toBe('number');
    });

    it('断言3.3: NO浓度应大于0', () => {
      expect(state.noConcentration).toBeGreaterThan(0);
    });

    it('断言3.4: NO2浓度应大于0', () => {
      expect(state.no2Concentration).toBeGreaterThan(0);
    });

    it('断言3.5: NO + NO2 应约等于 NOx总浓度', () => {
      const sum = state.noConcentration + state.no2Concentration;
      const diff = Math.abs(sum - state.noxConcentration) / state.noxConcentration;

      console.log(`  NO=${state.noConcentration.toFixed(1)}ppm, NO2=${state.no2Concentration.toFixed(1)}ppm`);
      console.log(`  NO+NO2=${sum.toFixed(1)}ppm, NOx总=${state.noxConcentration.toFixed(1)}ppm, 误差=${(diff * 100).toFixed(2)}%`);

      expect(diff).toBeLessThan(0.01);
    });

    it('断言3.6: NO2/NOx比例应在5%-30%范围内', () => {
      const ratio = state.no2Concentration / state.noxConcentration;
      console.log(`  NO2/NOx比例: ${(ratio * 100).toFixed(1)}%`);

      expect(ratio).toBeGreaterThanOrEqual(0.05);
      expect(ratio).toBeLessThanOrEqual(0.30);
    });
  });
});

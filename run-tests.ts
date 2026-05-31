import {
  createInitialState,
  simulateCombustionStep,
  CombustionState,
  SimulationParams,
} from './src/engine/combustionEngine';

import {
  solveThermalNOxSubCycle,
  initializeThermalNOxState,
  calculateZeldovichRates,
} from './src/engine/reactionChannels/thermalNOx';

import {
  solveFuelNOxSubCycle,
  initializeFuelNOxState,
  calculateNH3ReactionRates,
} from './src/engine/reactionChannels/fuelNOx';

interface TestResult {
  name: string;
  passed: boolean;
  expected?: any;
  actual?: any;
}

const runFullCombustion = (params: SimulationParams): CombustionState => {
  let state = createInitialState(params);
  for (let i = 0; i < 200; i++) {
    state = simulateCombustionStep(state, params, 0.1);
  }
  return state;
};

const assert = (condition: boolean, message: string, expected?: any, actual?: any): TestResult => {
  if (condition) {
    return { name: message, passed: true };
  } else {
    return { name: message, passed: false, expected, actual };
  }
};

const runTests = () => {
  const allResults: { suite: string; tests: TestResult[] }[] = [];

  console.log('\n' + '='.repeat(70));
  console.log('氨燃料内燃机 NOx 生成模拟 - 重构模型验证报告');
  console.log('='.repeat(70));

  const suite0Results: TestResult[] = [];

  console.log('\n┌────────────────────────────────────────────────────────────────────┐');
  console.log('│ 测试0: 独立反应通道模块验证                                        │');
  console.log('└────────────────────────────────────────────────────────────────────┘');

  console.log('\n  0.1 热NOx泽尔多维奇机理通道:');
  const thermalState = initializeThermalNOxState(2500);
  const thermalRates = calculateZeldovichRates(2500);
  const thermalResult = solveThermalNOxSubCycle(2500, 1.0, thermalState, 1e-5, 10);

  console.log(`    初始NO: ${thermalState.NO.toExponential(2)}`);
  console.log(`    最终NO: ${thermalResult.finalState.NO.toExponential(2)}`);
  console.log(`    生成速率: ${thermalResult.avgRate.toExponential(2)}`);

  suite0Results.push(assert(
    thermalRates.k1 > 0 && thermalRates.k2 > 0 && thermalRates.k3 > 0,
    '断言0.1: 泽尔多维奇反应速率常数计算正确',
    'k1, k2, k3 > 0',
    `k1=${thermalRates.k1.toExponential(2)}, k2=${thermalRates.k2.toExponential(2)}`
  ));

  suite0Results.push(assert(
    thermalResult.totalNOProduced >= 0,
    '断言0.2: 热NOx亚循环求解产生非负NO',
    '≥ 0',
    thermalResult.totalNOProduced.toExponential(2)
  ));

  console.log('\n  0.2 燃料NOx氨氧化路径通道:');
  const fuelState = initializeFuelNOxState(2000, 1.2);
  const fuelRates = calculateNH3ReactionRates(2000);
  const fuelResult = solveFuelNOxSubCycle(2000, 1.2, fuelState, 1e-5, 15);

  console.log(`    初始NH3: ${fuelState.NH3.toExponential(2)}`);
  console.log(`    最终NO: ${fuelResult.finalState.NO.toExponential(2)}`);
  console.log(`    生成速率: ${fuelResult.avgRate.toExponential(2)}`);

  suite0Results.push(assert(
    fuelRates.k_nh3_oh > 0 && fuelRates.k_n_o2 > 0,
    '断言0.3: 氨氧化反应速率常数计算正确',
    'k_nh3_oh, k_n_o2 > 0',
    `k_nh3_oh=${fuelRates.k_nh3_oh.toExponential(2)}`
  ));

  suite0Results.push(assert(
    fuelResult.totalNOProduced >= 0,
    '断言0.4: 燃料NOx亚循环求解产生非负NO',
    '≥ 0',
    fuelResult.totalNOProduced.toExponential(2)
  ));

  allResults.push({ suite: '测试0: 独立反应通道模块验证', tests: suite0Results });

  const suite1Results: TestResult[] = [];

  console.log('\n┌────────────────────────────────────────────────────────────────────┐');
  console.log('│ 测试1: 当量比从0.8到1.4变化时NOx呈双峰曲线                        │');
  console.log('└────────────────────────────────────────────────────────────────────┘');

  const equivalenceRatios = [0.8, 0.9, 1.0, 1.1, 1.2, 1.3, 1.4];
  const results1: { phi: number; nox: number; fuelNOx: number; thermalNOx: number }[] = [];

  equivalenceRatios.forEach((phi) => {
    const params: SimulationParams = {
      equivalenceRatio: phi,
      ignitionTiming: 20,
    };
    const state = runFullCombustion(params);
    results1.push({
      phi,
      nox: state.noxConcentration,
      fuelNOx: state.fuelNOx,
      thermalNOx: state.thermalNOx,
    });
  });

  console.log('\n  测试数据输出:');
  results1.forEach((r) => {
    console.log(`    φ=${r.phi.toFixed(1)}: NOx=${r.nox.toFixed(1)}ppm (热:${r.thermalNOx.toFixed(1)} + 燃料:${r.fuelNOx.toFixed(1)})`);
  });

  const leanRegion = results1.filter((r) => r.phi <= 1.0);
  let leanThermalIncreasing = true;
  for (let i = 1; i < leanRegion.length; i++) {
    if (leanRegion[i].thermalNOx <= leanRegion[i - 1].thermalNOx) {
      leanThermalIncreasing = false;
      break;
    }
  }
  suite1Results.push(assert(
    leanThermalIncreasing,
    '断言1.1: 稀燃区(0.8-1.0)热NOx随当量比增加而上升',
    '单调递增',
    leanRegion.map(r => r.thermalNOx.toFixed(1)).join(' → ')
  ));

  const richRegion = results1.filter((r) => r.phi >= 1.0);
  let richFuelIncreasing = true;
  for (let i = 1; i < richRegion.length; i++) {
    if (richRegion[i].fuelNOx <= richRegion[i - 1].fuelNOx) {
      richFuelIncreasing = false;
      break;
    }
  }
  suite1Results.push(assert(
    richFuelIncreasing,
    '断言1.2: 富燃区(1.0-1.4)燃料NOx随当量比增加而显著上升',
    '单调递增',
    richRegion.map(r => r.fuelNOx.toFixed(1)).join(' → ')
  ));

  const phi10 = results1.find((r) => r.phi === 1.0)!;
  const phi14 = results1.find((r) => r.phi === 1.4)!;
  const increase14 = ((phi14.fuelNOx - phi10.fuelNOx) / Math.max(phi10.fuelNOx, 1e-10)) * 100;
  console.log(`    φ1.0→φ1.4 燃料NOx增幅: ${increase14.toFixed(1)}%`);
  suite1Results.push(assert(
    increase14 > 100,
    '断言1.3: 当量比>1.2时燃料NOx增量显著',
    '> 100%',
    `${increase14.toFixed(1)}%`
  ));

  const fuelNoxSorted = [...results1].sort((a, b) => b.fuelNOx - a.fuelNOx);
  const fuelPeakPhi = fuelNoxSorted[0].phi;
  const thermalSorted = [...results1].sort((a, b) => b.thermalNOx - a.thermalNOx);
  const thermalPeakPhi = thermalSorted[0].phi;
  console.log(`    热NOx峰值位置: φ=${thermalPeakPhi.toFixed(1)}`);
  console.log(`    燃料NOx峰值位置: φ=${fuelPeakPhi.toFixed(1)}`);

  suite1Results.push(assert(
    thermalPeakPhi <= 1.1 && fuelPeakPhi >= 1.2,
    '断言1.4: 热NOx峰值在φ≤1.1，燃料NOx峰值在φ≥1.2，呈现双峰特性',
    `热NOx峰≤1.1, 燃料NOx峰≥1.2`,
    `热NOx峰: φ=${thermalPeakPhi.toFixed(1)}, 燃料NOx峰: φ=${fuelPeakPhi.toFixed(1)}`
  ));

  allResults.push({ suite: '测试1: 当量比双峰曲线验证', tests: suite1Results });

  const suite2Results: TestResult[] = [];

  console.log('\n┌────────────────────────────────────────────────────────────────────┐');
  console.log('│ 测试2: 点火正时推迟时NOx下降                                       │');
  console.log('└────────────────────────────────────────────────────────────────────┘');

  const ignitionTimings = [30, 20, 10, 0];
  const results2: { timing: number; nox: number; maxTemp: number }[] = [];

  ignitionTimings.forEach((timing) => {
    const params: SimulationParams = {
      equivalenceRatio: 1.0,
      ignitionTiming: timing,
    };

    let state = createInitialState(params);
    let maxNOx = 0;
    let maxTemp = 0;
    for (let i = 0; i < 200; i++) {
      state = simulateCombustionStep(state, params, 0.1);
      maxNOx = Math.max(maxNOx, state.noxConcentration);
      maxTemp = Math.max(maxTemp, state.maxTemperature);
    }
    results2.push({
      timing,
      nox: maxNOx,
      maxTemp: maxTemp,
    });
  });

  console.log('\n  测试数据输出:');
  results2.forEach((r) => {
    const timingStr = r.timing > 0 ? `${r.timing}°BTDC` : r.timing === 0 ? 'TDC' : `${Math.abs(r.timing)}°ATDC`;
    console.log(`    点火正时${timingStr}: NOx=${r.nox.toFixed(1)}ppm, 最高温=${r.maxTemp.toFixed(0)}K`);
  });

  const btdc30 = results2.find((r) => r.timing === 30)!;
  const btdc10 = results2.find((r) => r.timing === 10)!;
  const tdc = results2.find((r) => r.timing === 0)!;

  const decrease1 = ((btdc30.nox - btdc10.nox) / Math.max(btdc30.nox, 1e-10)) * 100;
  console.log(`    30°BTDC→10°BTDC NOx下降: ${decrease1.toFixed(1)}%`);
  suite2Results.push(assert(
    btdc10.nox < btdc30.nox,
    '断言2.1: 点火正时从30°BTDC推迟到10°BTDC时，NOx浓度应下降',
    `${btdc30.nox.toFixed(1)} → ${btdc10.nox.toFixed(1)} ppm (下降)`,
    `${btdc30.nox.toFixed(1)} → ${btdc10.nox.toFixed(1)} ppm`
  ));

  const decrease2 = ((btdc10.nox - tdc.nox) / Math.max(btdc10.nox, 1e-10)) * 100;
  console.log(`    10°BTDC→TDC NOx下降: ${decrease2.toFixed(1)}%`);
  suite2Results.push(assert(
    tdc.nox < btdc10.nox,
    '断言2.2: 点火正时进一步推迟到TDC时，NOx应继续下降',
    `${btdc10.nox.toFixed(1)} → ${tdc.nox.toFixed(1)} ppm (下降)`,
    `${btdc10.nox.toFixed(1)} → ${tdc.nox.toFixed(1)} ppm`
  ));

  const totalDecrease = ((btdc30.nox - tdc.nox) / Math.max(btdc30.nox, 1e-10)) * 100;
  console.log(`    总降幅(30°BTDC→TDC): ${totalDecrease.toFixed(1)}%`);
  suite2Results.push(assert(
    totalDecrease > 30,
    '断言2.3: 总降幅(30°BTDC→TDC)应超过30%',
    '> 30%',
    `${totalDecrease.toFixed(1)}%`
  ));

  const tempDecrease = btdc30.maxTemp - tdc.maxTemp;
  console.log(`    最高温度下降: ${tempDecrease.toFixed(0)}K`);
  suite2Results.push(assert(
    tdc.maxTemp < btdc30.maxTemp,
    '断言2.4: 推迟点火时最高温度应同步下降',
    `${btdc30.maxTemp.toFixed(0)} → ${tdc.maxTemp.toFixed(0)} K (下降)`,
    `${btdc30.maxTemp.toFixed(0)} → ${tdc.maxTemp.toFixed(0)} K`
  ));

  suite2Results.push(assert(
    tempDecrease > 50,
    '断言2.5: 推迟点火最高温度降幅超过50K',
    '> 50K',
    `${tempDecrease.toFixed(0)}K`
  ));

  allResults.push({ suite: '测试2: 点火正时响应验证', tests: suite2Results });

  const suite3Results: TestResult[] = [];

  console.log('\n┌────────────────────────────────────────────────────────────────────┐');
  console.log('│ 测试3: NO和NO2分浓度数据完整性                                     │');
  console.log('└────────────────────────────────────────────────────────────────────┘');

  const params: SimulationParams = {
    equivalenceRatio: 1.0,
    ignitionTiming: 20,
  };
  const state = runFullCombustion(params);

  suite3Results.push(assert(
    'noConcentration' in state,
    '断言3.1: 状态对象包含noConcentration字段',
    '存在字段',
    'noConcentration' in state ? '存在' : '不存在'
  ));

  suite3Results.push(assert(
    'no2Concentration' in state,
    '断言3.2: 状态对象包含no2Concentration字段',
    '存在字段',
    'no2Concentration' in state ? '存在' : '不存在'
  ));

  suite3Results.push(assert(
    state.noConcentration > 0,
    '断言3.3: NO浓度大于0',
    '> 0',
    `${state.noConcentration.toFixed(1)} ppm`
  ));

  suite3Results.push(assert(
    state.no2Concentration > 0,
    '断言3.4: NO2浓度大于0',
    '> 0',
    `${state.no2Concentration.toFixed(1)} ppm`
  ));

  const sum = state.noConcentration + state.no2Concentration;
  const diff = Math.abs(sum - state.noxConcentration) / Math.max(state.noxConcentration, 1e-10);
  console.log(`    NO=${state.noConcentration.toFixed(1)}ppm, NO2=${state.no2Concentration.toFixed(1)}ppm`);
  console.log(`    NO+NO2=${sum.toFixed(1)}ppm, NOx总=${state.noxConcentration.toFixed(1)}ppm, 误差=${(diff * 100).toFixed(2)}%`);
  suite3Results.push(assert(
    diff < 0.01,
    '断言3.5: NO + NO2 约等于 NOx总浓度',
    '误差 < 1%',
    `误差 ${(diff * 100).toFixed(2)}%`
  ));

  const ratio = state.no2Concentration / Math.max(state.noxConcentration, 1e-10);
  console.log(`    NO2/NOx比例: ${(ratio * 100).toFixed(1)}%`);
  suite3Results.push(assert(
    ratio >= 0.05 && ratio <= 0.30,
    '断言3.6: NO2/NOx比例在5%-30%范围内',
    '5% - 30%',
    `${(ratio * 100).toFixed(1)}%`
  ));

  allResults.push({ suite: '测试3: NO/NO2分浓度数据验证', tests: suite3Results });

  const suite4Results: TestResult[] = [];

  console.log('\n┌────────────────────────────────────────────────────────────────────┐');
  console.log('│ 测试4: 亚循环迭代求解耦合验证                                      │');
  console.log('└────────────────────────────────────────────────────────────────────┘');

  console.log('\n  4.1 检测网格NOx状态结构:');
  suite4Results.push(assert(
    Array.isArray(state.gridNOxStates),
    '断言4.1: 状态包含gridNOxStates二维数组',
    'GridNOxState[][]',
    Array.isArray(state.gridNOxStates) ? `Grid[${state.gridNOxStates.length}][]` : '不存在'
  ));

  if (Array.isArray(state.gridNOxStates) && state.gridNOxStates[0] && state.gridNOxStates[0][0]) {
    const cellState = state.gridNOxStates[25][25];
    suite4Results.push(assert(
      'thermal' in cellState && 'fuel' in cellState,
      '断言4.2: 每个网格单元包含thermal和fuel独立状态',
      '{thermal, fuel}',
      `thermal: ${'thermal' in cellState}, fuel: ${'fuel' in cellState}`
    ));

    suite4Results.push(assert(
      'NO' in cellState.thermal && 'NO' in cellState.fuel,
      '断言4.3: 每个反应通道独立追踪NO浓度',
      'thermal.NO, fuel.NO',
      `thermal.NO: ${cellState.thermal.NO.toExponential(2)}, fuel.NO: ${cellState.fuel.NO.toExponential(2)}`
    ));
  }

  console.log('\n  4.2 亚循环求解有效性:');
  const testTemp = 2200;
  const testPhi = 1.0;
  const testState = initializeThermalNOxState(testTemp);
  
  const result5 = solveThermalNOxSubCycle(testTemp, testPhi, testState, 1e-5, 5);
  const result20 = solveThermalNOxSubCycle(testTemp, testPhi, testState, 1e-5, 20);

  console.log(`    5步子循环NO: ${result5.finalState.NO.toExponential(2)}`);
  console.log(`    20步子循环NO: ${result20.finalState.NO.toExponential(2)}`);

  suite4Results.push(assert(
    result20.totalNOProduced >= result5.totalNOProduced,
    '断言4.4: 更多亚循环步数产生更充分的NO生成',
    '20步 ≥ 5步',
    `20步: ${result20.totalNOProduced.toExponential(2)}, 5步: ${result5.totalNOProduced.toExponential(2)}`
  ));

  allResults.push({ suite: '测试4: 亚循环迭代求解耦合验证', tests: suite4Results });

  console.log('\n' + '='.repeat(70));
  console.log('测试结果汇总');
  console.log('='.repeat(70));

  let totalPassed = 0;
  let totalFailed = 0;
  const failedTests: { suite: string; test: TestResult }[] = [];

  allResults.forEach((suite) => {
    console.log(`\n【${suite.suite}】`);
    suite.tests.forEach((test) => {
      const status = test.passed ? '✓' : '✗';
      console.log(`  ${status} ${test.name}`);
      if (!test.passed) {
        console.log(`     期望: ${test.expected}`);
        console.log(`     实际: ${test.actual}`);
        failedTests.push({ suite: suite.suite, test });
      }
    });
    const passed = suite.tests.filter(t => t.passed).length;
    const failed = suite.tests.filter(t => !t.passed).length;
    totalPassed += passed;
    totalFailed += failed;
    console.log(`  结果: ${passed}/${suite.tests.length} 通过`);
  });

  console.log('\n' + '-'.repeat(70));
  console.log(`总计: ${totalPassed + totalFailed} 个断言, ${totalPassed} 通过, ${totalFailed} 失败`);

  if (failedTests.length > 0) {
    console.log('\n' + '='.repeat(70));
    console.log('失败用例明细:');
    console.log('='.repeat(70));
    failedTests.forEach((f, i) => {
      console.log(`\n${i + 1}. [${f.suite}]`);
      console.log(`   ${f.test.name}`);
      console.log(`   期望: ${f.test.expected}`);
      console.log(`   实际: ${f.test.actual}`);
    });
  }

  console.log('\n' + '='.repeat(70));

  return failedTests.length === 0;
};

runTests();

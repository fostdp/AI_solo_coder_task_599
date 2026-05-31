export interface ThermalNOxState {
  O: number;
  N: number;
  NO: number;
  O2: number;
  N2: number;
}

export interface ReactionRate {
  k1: number;
  k1r: number;
  k2: number;
  k2r: number;
  k3: number;
  k3r: number;
}

export interface RadicalConcentrations {
  H: number;
  OH: number;
  O: number;
}

const R = 8.314;
const ATM = 101325;
const MAX_CONC = 1e8;
const MIN_CONC = 1e-15;

export function arrhenius(A: number, Ea: number, T: number): number {
  const result = A * Math.exp(-Ea / (R * T));
  return isFinite(result) ? Math.min(1e10, result) : 0;
}

export function calculateZeldovichRates(T: number): ReactionRate {
  return {
    k1: arrhenius(1.8e11, 38370, T),
    k1r: arrhenius(3.8e10, 425, T),
    k2: arrhenius(6.4e9, 3150, T),
    k2r: arrhenius(1.5e9, 19500, T),
    k3: arrhenius(2.6e10, 6300, T),
    k3r: arrhenius(4.1e10, 18680, T),
  };
}

export function calculateEquilibriumConcentrations(
  T: number,
  pressure: number = 50 * ATM
): { O2: number; N2: number; O_eq: number } {
  const n_total = Math.min(1e2, pressure / (R * T));
  const O2 = 0.05 * n_total;
  const N2 = 0.7 * n_total;
  const O_eq = Math.sqrt(Math.max(1e-10, O2)) * Math.exp(-30700 / T) * 5e8;
  return { 
    O2: Math.max(MIN_CONC, Math.min(MAX_CONC, O2)), 
    N2: Math.max(MIN_CONC, Math.min(MAX_CONC, N2)), 
    O_eq: Math.max(MIN_CONC, Math.min(MAX_CONC, O_eq)) 
  };
}

export function estimateRadicalConcentrations(
  T: number,
  equivalenceRatio: number
): RadicalConcentrations {
  const baseConc = 1e-6 * Math.exp(-5000 / T);
  const phiFactor = equivalenceRatio < 1.0 ? 1.0 + (1 - equivalenceRatio) * 0.5 : 0.8;
  
  return {
    H: Math.max(MIN_CONC, Math.min(1e-3, baseConc * phiFactor)),
    OH: Math.max(MIN_CONC, Math.min(1e-3, baseConc * 1.5 * phiFactor)),
    O: Math.max(MIN_CONC, Math.min(1e-3, baseConc * 0.8 * phiFactor)),
  };
}

export function initializeThermalNOxState(
  T: number,
  pressure: number = 50 * ATM
): ThermalNOxState {
  const { O2, N2, O_eq } = calculateEquilibriumConcentrations(T, pressure);
  return {
    O: O_eq,
    N: 0,
    NO: 0,
    O2,
    N2,
  };
}

function clampConcentration(value: number): number {
  if (!isFinite(value)) return MIN_CONC;
  return Math.max(MIN_CONC, Math.min(MAX_CONC, value));
}

export function solveThermalNOxSubCycle(
  T: number,
  equivalenceRatio: number,
  initialState: ThermalNOxState,
  totalTime: number,
  subSteps: number = 10
): { finalState: ThermalNOxState; avgRate: number; totalNOProduced: number } {
  if (T < 1800 || !isFinite(T)) {
    return { finalState: initialState, avgRate: 0, totalNOProduced: 0 };
  }

  const rates = calculateZeldovichRates(T);
  const dt = Math.max(1e-12, totalTime / subSteps);
  let state = { ...initialState };

  const radicals = estimateRadicalConcentrations(T, equivalenceRatio);
  const H = radicals.H;
  const OH = radicals.OH;

  const initialNO = state.NO;
  let maxNO = initialNO;

  for (let i = 0; i < subSteps; i++) {
    const { O, N, NO, O2, N2 } = state;
    const { k1, k1r, k2, k2r, k3, k3r } = rates;

    const r1_f = Math.min(1e2, k1 * O * N2);
    const r1_r = Math.min(1e2, k1r * NO * N) * 0.5;
    const r2_f = Math.min(1e2, k2 * N * O2);
    const r2_r = Math.min(1e2, k2r * NO * O) * 0.5;
    const r3_f = Math.min(1e2, k3 * N * OH);
    const r3_r = Math.min(1e2, k3r * NO * H) * 0.5;

    const dOdt = r1_r - r1_f + r2_r - r2_f + r3_r - Math.min(1e2, k3 * O * OH);
    const dNdt = r1_f - r1_r + r2_r - r2_f + r3_r - r3_f;
    const dNOdt = r1_f - r1_r + r2_f - r2_r + r3_f - r3_r;

    state = {
      O: clampConcentration(O + dOdt * dt),
      N: clampConcentration(N + dNdt * dt),
      NO: clampConcentration(NO + dNOdt * dt),
      O2: clampConcentration(O2),
      N2: clampConcentration(N2),
    };
    
    maxNO = Math.max(maxNO, state.NO);
  }

  state.NO = maxNO;
  const totalNOProduced = Math.max(0, state.NO - initialNO);
  const avgRate = isFinite(totalNOProduced) ? totalNOProduced / Math.max(totalTime, 1e-15) : 0;

  return { finalState: state, avgRate: isFinite(avgRate) ? avgRate : 0, totalNOProduced: isFinite(totalNOProduced) ? totalNOProduced : 0 };
}

export function getThermalNORateSimple(T: number, equivalenceRatio: number = 1.0): number {
  if (T < 1800 || !isFinite(T)) return 0;
  
  const { O2, N2, O_eq } = calculateEquilibriumConcentrations(T);
  const k1 = arrhenius(1.8e8, 38370, T);
  const result = k1 * O_eq * N2;
  
  return isFinite(result) ? result : 0;
}

export default {
  arrhenius,
  calculateZeldovichRates,
  calculateEquilibriumConcentrations,
  estimateRadicalConcentrations,
  initializeThermalNOxState,
  solveThermalNOxSubCycle,
  getThermalNORateSimple,
};

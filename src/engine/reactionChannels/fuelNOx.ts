export interface FuelNOxState {
  NH3: number;
  NH2: number;
  NH: number;
  N: number;
  NO: number;
  N2O: number;
  N2: number;
  O2: number;
  OH: number;
  H: number;
}

export interface NH3ReactionRates {
  k_nh3_oh: number;
  k_nh2_o: number;
  k_nh2_oh: number;
  k_nh_o2: number;
  k_nh_oh: number;
  k_n_o2: number;
  k_n_oh: number;
  k_no_nh2: number;
  k_no_nh: number;
}

const R = 8.314;
const MAX_CONC = 1e3;
const MIN_CONC = 1e-15;

export function arrhenius(A: number, Ea: number, T: number): number {
  const result = A * Math.exp(-Ea / (R * T));
  return isFinite(result) ? Math.min(1e10, result) : 0;
}

export function calculateNH3ReactionRates(T: number): NH3ReactionRates {
  return {
    k_nh3_oh: arrhenius(1.7e8, 1330, T),
    k_nh2_o: arrhenius(7.1e12, 0, T),
    k_nh2_oh: arrhenius(4.0e12, 0, T),
    k_nh_o2: arrhenius(7.6e9, 6550, T),
    k_nh_oh: arrhenius(2.0e13, 0, T),
    k_n_o2: arrhenius(1.8e9, 3150, T),
    k_n_oh: arrhenius(5.0e13, 0, T),
    k_no_nh2: arrhenius(1.8e12, 0, T),
    k_no_nh: arrhenius(1.6e13, 0, T),
  };
}

function clamp(value: number): number {
  if (!isFinite(value)) return MIN_CONC;
  return Math.max(MIN_CONC, Math.min(MAX_CONC, value));
}

export function estimateNH3Concentration(
  equivalenceRatio: number,
  T: number
): number {
  const phi = equivalenceRatio;
  let nh3_factor: number;
  
  if (phi <= 0.8) {
    nh3_factor = 0.15;
  } else if (phi <= 1.0) {
    nh3_factor = 0.15 + (phi - 0.8) / 0.2 * 0.85;
  } else if (phi <= 1.25) {
    nh3_factor = 1.0 + (phi - 1.0) / 0.25 * 100.0;
  } else if (phi <= 1.5) {
    nh3_factor = 101.0 + (phi - 1.25) / 0.25 * 150.0;
  } else {
    nh3_factor = 251.0 + Math.min(150.0, (phi - 1.5) * 300);
  }
  
  const baseTempFactor = T < 1200 ? 0.1 : 0.3 + Math.min(0.7, (T - 1200) / 1500);
  const richBoost = phi > 1.0 ? 1.0 + (phi - 1.0) * 8.0 : 1.0;
  const tempFactor = baseTempFactor * richBoost;
  
  return clamp(nh3_factor * tempFactor * 1e-6);
}

export function estimateO2Concentration(
  equivalenceRatio: number,
  T: number,
  pressure: number = 50 * 101325
): number {
  const n_total = Math.min(1e2, pressure / (R * T));
  const phi = equivalenceRatio;
  const O2_factor = phi < 1.0 ? 0.08 + (1 - phi) * 0.04 : 0.055;
  return clamp(O2_factor * n_total);
}

export function estimateRadicalConcentrations(
  T: number,
  equivalenceRatio: number
): { OH: number; H: number; O: number } {
  const baseConc = 1e-6 * Math.exp(-3000 / T);
  const phi = equivalenceRatio;
  let phiFactor: number;
  if (phi < 1.0) {
    phiFactor = 1.0 + (1 - phi) * 0.5;
  } else if (phi <= 1.5) {
    phiFactor = 1.2 + (phi - 1.0) * 2.0;
  } else {
    phiFactor = 2.2;
  }
  
  return {
    H: clamp(baseConc * phiFactor),
    OH: clamp(baseConc * 1.5 * phiFactor),
    O: clamp(baseConc * 0.8 * phiFactor),
  };
}

export function initializeFuelNOxState(
  T: number,
  equivalenceRatio: number,
  pressure: number = 50 * 101325
): FuelNOxState {
  const radicals = estimateRadicalConcentrations(T, equivalenceRatio);
  return {
    NH3: estimateNH3Concentration(equivalenceRatio, T),
    NH2: 0,
    NH: 0,
    N: 0,
    NO: 0,
    N2O: 0,
    N2: 0,
    O2: estimateO2Concentration(equivalenceRatio, T, pressure),
    OH: radicals.OH,
    H: radicals.H,
  };
}

export function solveFuelNOxSubCycle(
  T: number,
  equivalenceRatio: number,
  initialState: FuelNOxState,
  totalTime: number,
  subSteps: number = 15
): { finalState: FuelNOxState; avgRate: number; totalNOProduced: number } {
  if (T < 1200 || !isFinite(T)) {
    return { finalState: initialState, avgRate: 0, totalNOProduced: 0 };
  }

  const phi = equivalenceRatio;
  let richRateBoost = 1.0;
  if (phi > 1.0) {
    richRateBoost = 1.0 + (phi - 1.0) * 6.0;
  }

  const rates = calculateNH3ReactionRates(T);
  const dt = Math.max(1e-12, totalTime / subSteps);
  let state = { ...initialState };

  state.NH3 = estimateNH3Concentration(equivalenceRatio, T);
  state.O2 = estimateO2Concentration(equivalenceRatio, T);
  
  const radicals = estimateRadicalConcentrations(T, equivalenceRatio);
  state.OH = radicals.OH;
  state.H = radicals.H;

  const initialNO = state.NO;
  let maxNO = initialNO;

  for (let i = 0; i < subSteps; i++) {
    const { NH3, NH2, NH, N, NO, O2, OH, H } = state;
    const {
      k_nh3_oh, k_nh2_o, k_nh2_oh, k_nh_o2, k_nh_oh,
      k_n_o2, k_n_oh, k_no_nh2, k_no_nh,
    } = rates;

    const r_nh3_oh = Math.min(1e2, k_nh3_oh * NH3 * OH) * richRateBoost;
    const r_nh2_o = Math.min(1e2, k_nh2_o * NH2 * O2) * richRateBoost;
    const r_nh2_oh = Math.min(1e2, k_nh2_oh * NH2 * OH) * richRateBoost;
    const r_nh_o2 = Math.min(1e2, k_nh_o2 * NH * O2) * richRateBoost;
    const r_nh_oh = Math.min(1e2, k_nh_oh * NH * OH) * richRateBoost;
    const r_n_o2 = Math.min(1e2, k_n_o2 * N * O2) * richRateBoost;
    const r_n_oh = Math.min(1e2, k_n_oh * N * OH) * richRateBoost;
    const r_no_nh2 = Math.min(1e2, k_no_nh2 * NO * NH2) * 0.1;
    const r_no_nh = Math.min(1e2, k_no_nh * NO * NH) * 0.1;

    const dNH3dt = -r_nh3_oh;
    const dNH2dt = r_nh3_oh - r_nh2_o - r_nh2_oh - r_no_nh2;
    const dNHdt = r_nh2_o + r_nh2_oh - r_nh_o2 - r_nh_oh - r_no_nh;
    const dNdt = r_nh_o2 + r_nh_oh - r_n_o2 - r_n_oh;
    const dNOdt = r_n_o2 + r_n_oh - r_no_nh2 - r_no_nh;
    const dN2dt = r_no_nh2 + r_no_nh;

    state = {
      NH3: clamp(NH3 + dNH3dt * dt),
      NH2: clamp(NH2 + dNH2dt * dt),
      NH: clamp(NH + dNHdt * dt),
      N: clamp(N + dNdt * dt),
      NO: clamp(NO + dNOdt * dt),
      N2O: state.N2O,
      N2: clamp(state.N2 + dN2dt * dt),
      O2: clamp(O2),
      OH: clamp(OH),
      H: clamp(H),
    };
    
    maxNO = Math.max(maxNO, state.NO);
  }

  state.NO = maxNO;
  const totalNOProduced = Math.max(0, state.NO - initialNO);
  const avgRate = isFinite(totalNOProduced) ? totalNOProduced / Math.max(totalTime, 1e-15) : 0;

  return { 
    finalState: state, 
    avgRate: isFinite(avgRate) ? avgRate : 0, 
    totalNOProduced: isFinite(totalNOProduced) ? totalNOProduced : 0 
  };
}

export function getFuelNORateSimple(T: number, equivalenceRatio: number): number {
  if (T < 1200 || !isFinite(T)) return 0;
  
  const baseRate = arrhenius(5e7, 25000, T);
  const phi = equivalenceRatio;
  
  let nh3_factor: number;
  if (phi <= 0.8) {
    nh3_factor = 0.15;
  } else if (phi <= 1.0) {
    nh3_factor = 0.15 + (phi - 0.8) / 0.2 * 0.85;
  } else if (phi <= 1.25) {
    nh3_factor = 1.0 + (phi - 1.0) / 0.25 * 20.0;
  } else if (phi <= 1.5) {
    nh3_factor = 21.0 + (phi - 1.25) / 0.25 * 25.0;
  } else {
    nh3_factor = 46.0 + Math.min(15.0, (phi - 1.5) * 30);
  }
  
  const O2_factor = phi < 1.0 ? 0.8 + (1 - phi) * 0.4 : 0.55;
  
  const result = baseRate * nh3_factor * O2_factor * 1e-8;
  return isFinite(result) ? result : 0;
}

export default {
  arrhenius,
  calculateNH3ReactionRates,
  estimateNH3Concentration,
  estimateO2Concentration,
  estimateRadicalConcentrations,
  initializeFuelNOxState,
  solveFuelNOxSubCycle,
  getFuelNORateSimple,
};

import {
  ThermalNOxState,
  solveThermalNOxSubCycle,
  initializeThermalNOxState,
} from './reactionChannels/thermalNOx';

import {
  FuelNOxState,
  solveFuelNOxSubCycle,
  initializeFuelNOxState,
} from './reactionChannels/fuelNOx';

export interface GridNOxState {
  thermal: ThermalNOxState;
  fuel: FuelNOxState;
}

export interface TimeSeriesPoint {
  crankAngle: number;
  temperature: number;
  noConcentration: number;
  no2Concentration: number;
  noxRate: number;
  thermalNOx: number;
  fuelNOx: number;
}

export interface CombustionState {
  equivalenceRatio: number;
  ignitionTiming: number;
  crankAngle: number;
  flameRadius: number;
  maxTemperature: number;
  temperatureField: number[][];
  noField: number[][];
  noRateField: number[][];
  thermalNOxField: number[][];
  fuelNOxField: number[][];
  noConcentration: number;
  no2Concentration: number;
  noxConcentration: number;
  thermalNOx: number;
  fuelNOx: number;
  combustionEfficiency: number;
  isIgnited: boolean;
  combustionProgress: number;
  gridNOxStates: GridNOxState[][];
  timeSeries: TimeSeriesPoint[];
}

export interface SimulationParams {
  equivalenceRatio: number;
  ignitionTiming: number;
}

const GRID_SIZE = 50;
const CYLINDER_RADIUS = 1.0;
const R = 8.314;
const ATM_TEMP = 300;
const COMPRESSION_RATIO = 14;
const SUB_CYCLE_STEPS = 8;

function initGrid<T>(size: number, initialValue: T): T[][] {
  return Array(size).fill(null).map(() => Array(size).fill(initialValue));
}

function initGridNOxStates(size: number, T: number, phi: number): GridNOxState[][] {
  return Array(size).fill(null).map(() =>
    Array(size).fill(null).map(() => ({
      thermal: initializeThermalNOxState(T),
      fuel: initializeFuelNOxState(T, phi),
    }))
  );
}

function distanceFromCenter(i: number, j: number, size: number): number {
  const cx = size / 2;
  const cy = size / 2;
  return Math.sqrt((i - cx) ** 2 + (j - cy) ** 2) / (size / 2);
}

function calculateAdiabaticTemp(equivalenceRatio: number, ignitionTiming: number = 20): number {
  const baseTemp = 2100;
  const phi = equivalenceRatio;
  const correction = -400 * Math.abs(phi - 1.0) - 200 * (phi - 1.0) ** 2;
  const timingCorrection = -(20 - ignitionTiming) * 8;
  return Math.max(1500, Math.min(2800, baseTemp + correction + timingCorrection));
}

function calculateNO2Ratio(T: number, equivalenceRatio: number): number {
  const baseRatio = 0.15;
  const tempFactor = T > 2000 ? 0.06 + (2500 - T) / 500 * 0.12 : 0.18;
  const phiFactor = equivalenceRatio > 1.0 ? 0.12 + (equivalenceRatio - 1.0) * 0.06 : 0.18;
  return Math.max(0.06, Math.min(0.3, (tempFactor + phiFactor) / 2));
}

function crankAngleToTime(crankAngleStep: number, rpm: number = 2000): number {
  const degreesPerSecond = (rpm / 60) * 360;
  return crankAngleStep / degreesPerSecond;
}

export function createInitialState(params: SimulationParams): CombustionState {
  const initialNOxStates = initGridNOxStates(GRID_SIZE, ATM_TEMP, params.equivalenceRatio);
  
  return {
    equivalenceRatio: params.equivalenceRatio,
    ignitionTiming: params.ignitionTiming,
    crankAngle: -params.ignitionTiming,
    flameRadius: 0,
    maxTemperature: ATM_TEMP,
    temperatureField: initGrid(GRID_SIZE, ATM_TEMP),
    noField: initGrid(GRID_SIZE, 0),
    noRateField: initGrid(GRID_SIZE, 0),
    thermalNOxField: initGrid(GRID_SIZE, 0),
    fuelNOxField: initGrid(GRID_SIZE, 0),
    noConcentration: 0,
    no2Concentration: 0,
    noxConcentration: 0,
    thermalNOx: 0,
    fuelNOx: 0,
    combustionEfficiency: 0,
    isIgnited: false,
    combustionProgress: 0,
    gridNOxStates: initialNOxStates,
    timeSeries: [],
  };
}

function resetGridNOxStates(states: GridNOxState[][], T: number, phi: number): GridNOxState[][] {
  const size = states.length;
  return Array(size).fill(null).map(() =>
    Array(size).fill(null).map(() => ({
      thermal: initializeThermalNOxState(T),
      fuel: initializeFuelNOxState(T, phi),
    }))
  );
}

export function simulateCombustionStep(
  state: CombustionState,
  params: SimulationParams,
  dt: number = 0.1
): CombustionState {
  const newState = { ...state };
  newState.equivalenceRatio = params.equivalenceRatio;
  newState.ignitionTiming = params.ignitionTiming;

  const ignitionAngle = -params.ignitionTiming;
  const crankAngleStep = dt * 5;
  const subCycleTime = crankAngleToTime(crankAngleStep) / SUB_CYCLE_STEPS;

  if (Math.abs(state.equivalenceRatio - params.equivalenceRatio) > 0.01 ||
      Math.abs(state.ignitionTiming - params.ignitionTiming) > 0.5) {
    newState.crankAngle = ignitionAngle;
    newState.flameRadius = 0;
    newState.isIgnited = false;
    newState.combustionProgress = 0;
    newState.noField = initGrid(GRID_SIZE, 0);
    newState.noRateField = initGrid(GRID_SIZE, 0);
    newState.thermalNOxField = initGrid(GRID_SIZE, 0);
    newState.fuelNOxField = initGrid(GRID_SIZE, 0);
    newState.noConcentration = 0;
    newState.no2Concentration = 0;
    newState.noxConcentration = 0;
    newState.thermalNOx = 0;
    newState.fuelNOx = 0;
    newState.gridNOxStates = resetGridNOxStates(
      state.gridNOxStates,
      ATM_TEMP,
      params.equivalenceRatio
    );
    newState.timeSeries = [];
  } else {
    newState.crankAngle += crankAngleStep;
    newState.timeSeries = [...state.timeSeries];
  }

  if (newState.crankAngle >= ignitionAngle && !newState.isIgnited) {
    newState.isIgnited = true;
  }

  const compressionFactor = 1 + (COMPRESSION_RATIO - 1) *
    Math.max(0, Math.min(1, (newState.crankAngle + 40) / 40));
  const compressedTemp = ATM_TEMP * Math.pow(compressionFactor, 0.3);

  const adiabaticTemp = calculateAdiabaticTemp(params.equivalenceRatio, params.ignitionTiming);

  const timeSinceIgnition = Math.max(0, newState.crankAngle - ignitionAngle);
  const flameSpeed = 0.02 * (1 + 0.5 * Math.sin(params.equivalenceRatio * Math.PI / 2));
  newState.flameRadius = Math.min(1.0, timeSinceIgnition * flameSpeed);

  newState.combustionProgress = Math.min(1.0, newState.flameRadius * newState.flameRadius);

  const newTempField = initGrid(GRID_SIZE, 0);
  const newNOField = initGrid(GRID_SIZE, 0);
  const newNORateField = initGrid(GRID_SIZE, 0);
  const newThermalNOxField = initGrid(GRID_SIZE, 0);
  const newFuelNOxField = initGrid(GRID_SIZE, 0);
  const newGridNOxStates = state.gridNOxStates.map(row => row.map(cell => ({
    thermal: { ...cell.thermal },
    fuel: { ...cell.fuel },
  })));

  let maxTemp = compressedTemp;
  let totalNO = 0;
  let totalThermalNO = 0;
  let totalFuelNO = 0;
  let avgTemperatureForNO2 = 0;
  let count = 0;

  for (let i = 0; i < GRID_SIZE; i++) {
    for (let j = 0; j < GRID_SIZE; j++) {
      const dist = distanceFromCenter(i, j, GRID_SIZE);

      if (dist > CYLINDER_RADIUS) {
        newTempField[i][j] = ATM_TEMP * 0.8;
        newNOField[i][j] = 0;
        newNORateField[i][j] = 0;
        newThermalNOxField[i][j] = 0;
        newFuelNOxField[i][j] = 0;
        continue;
      }

      const inFlame = dist <= newState.flameRadius;
      const flameTransition = Math.max(0, Math.min(1,
        1 - Math.abs(dist - newState.flameRadius) / 0.15));

      let temp: number;
      if (inFlame) {
        const burnProgress = 1 - (dist / Math.max(0.01, newState.flameRadius));
        temp = compressedTemp + (adiabaticTemp - compressedTemp) * burnProgress;
      } else if (flameTransition > 0) {
        temp = compressedTemp + (adiabaticTemp - compressedTemp) * flameTransition * 0.5;
      } else {
        temp = compressedTemp;
      }

      const turbulence = 50 * (Math.random() - 0.5);
      temp += turbulence;

      newTempField[i][j] = temp;
      maxTemp = Math.max(maxTemp, temp);

      if (inFlame || flameTransition > 0) {
        avgTemperatureForNO2 += temp;
        count++;
      }

      if (inFlame && temp > 1200) {
        const cellNOxState = newGridNOxStates[i][j];

        const thermalResult = solveThermalNOxSubCycle(
          temp,
          params.equivalenceRatio,
          cellNOxState.thermal,
          subCycleTime * SUB_CYCLE_STEPS,
          SUB_CYCLE_STEPS
        );

        const fuelResult = solveFuelNOxSubCycle(
          temp,
          params.equivalenceRatio,
          cellNOxState.fuel,
          subCycleTime * SUB_CYCLE_STEPS,
          SUB_CYCLE_STEPS
        );

        newGridNOxStates[i][j] = {
          thermal: thermalResult.finalState,
          fuel: fuelResult.finalState,
        };

        const totalNOProduced = thermalResult.totalNOProduced + fuelResult.totalNOProduced;
        const existingNO = state.noField[i][j] || 0;
        const cellNO = existingNO + totalNOProduced * 100;

        newNOField[i][j] = cellNO;
        newNORateField[i][j] = (thermalResult.avgRate + fuelResult.avgRate) * 100;
        newThermalNOxField[i][j] = thermalResult.finalState.NO * 100;
        newFuelNOxField[i][j] = fuelResult.finalState.NO * 100;

        totalNO += cellNO;
        totalThermalNO += thermalResult.finalState.NO * 100;
        totalFuelNO += fuelResult.finalState.NO * 100;
      } else {
        newNOField[i][j] = state.noField[i][j] || 0;
        newNORateField[i][j] = 0;
        newThermalNOxField[i][j] = state.thermalNOxField[i][j] || 0;
        newFuelNOxField[i][j] = state.fuelNOxField[i][j] || 0;
        totalNO += newNOField[i][j];
        totalThermalNO += newThermalNOxField[i][j];
        totalFuelNO += newFuelNOxField[i][j];
      }
    }
  }

  newState.temperatureField = newTempField;
  newState.noField = newNOField;
  newState.noRateField = newNORateField;
  newState.thermalNOxField = newThermalNOxField;
  newState.fuelNOxField = newFuelNOxField;
  newState.gridNOxStates = newGridNOxStates;
  newState.maxTemperature = maxTemp;

  const avgTemp = count > 0 ? avgTemperatureForNO2 / count : compressedTemp;
  const no2Ratio = calculateNO2Ratio(avgTemp, params.equivalenceRatio);

  newState.noxConcentration = totalNO / (GRID_SIZE * GRID_SIZE) * 10;
  newState.noConcentration = newState.noxConcentration * (1 - no2Ratio);
  newState.no2Concentration = newState.noxConcentration * no2Ratio;

  newState.thermalNOx = totalThermalNO / (GRID_SIZE * GRID_SIZE) * 10;
  newState.fuelNOx = totalFuelNO / (GRID_SIZE * GRID_SIZE) * 10;

  newState.combustionEfficiency = Math.min(98,
    80 + newState.combustionProgress * 18 -
    Math.abs(params.equivalenceRatio - 1.0) * 10);

  const avgNORate = newNORateField.flat().reduce((a, b) => a + b, 0) / (GRID_SIZE * GRID_SIZE);
  if (newState.timeSeries.length < 200) {
    newState.timeSeries.push({
      crankAngle: newState.crankAngle,
      temperature: newState.maxTemperature,
      noConcentration: newState.noConcentration,
      no2Concentration: newState.no2Concentration,
      noxRate: avgNORate,
      thermalNOx: newState.thermalNOx,
      fuelNOx: newState.fuelNOx,
    });
  }

  if (newState.crankAngle > 60) {
    newState.crankAngle = ignitionAngle;
    newState.flameRadius = 0;
    newState.isIgnited = false;
    newState.combustionProgress = 0;
    newState.temperatureField = initGrid(GRID_SIZE, ATM_TEMP);
    newState.noField = initGrid(GRID_SIZE, 0);
    newState.noRateField = initGrid(GRID_SIZE, 0);
    newState.thermalNOxField = initGrid(GRID_SIZE, 0);
    newState.fuelNOxField = initGrid(GRID_SIZE, 0);
    newState.gridNOxStates = resetGridNOxStates(newGridNOxStates, ATM_TEMP, params.equivalenceRatio);
    newState.maxTemperature = ATM_TEMP;
    newState.timeSeries = [];
  }

  return newState;
}

export function temperatureToColor(temp: number): string {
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
}

export function noRateToColor(rate: number): string {
  const maxRate = 50;
  const r = Math.min(1, rate / maxRate);
  const alpha = 0.3 + r * 0.7;
  return `rgba(${Math.floor(150 + 100 * r)}, ${Math.floor(50 + 50 * (1 - r))}, ${Math.floor(200 + 55 * r)}, ${alpha})`;
}

import db, { SnapshotData } from '../db';

export interface CombustionSnapshot {
  id?: number;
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
  createdAt?: string;
}

function rowToSnapshot(row: SnapshotData): CombustionSnapshot {
  return {
    id: row.id,
    equivalenceRatio: row.equivalence_ratio,
    ignitionTiming: row.ignition_timing,
    maxTemperature: row.max_temperature,
    noConcentration: row.no_concentration,
    no2Concentration: row.no2_concentration,
    noxConcentration: row.nox_concentration,
    thermalNOx: row.thermal_nox,
    fuelNOx: row.fuel_nox,
    combustionEfficiency: row.combustion_efficiency,
    flameRadius: row.flame_radius,
    crankAngle: row.crank_angle,
    createdAt: row.created_at,
  };
}

export async function getAllSnapshots(): Promise<CombustionSnapshot[]> {
  const rows = db
    .prepare(
      `SELECT * FROM combustion_snapshots 
       ORDER BY created_at DESC 
       LIMIT 50`
    )
    .all() as SnapshotData[];
  
  return rows.map(rowToSnapshot);
}

export async function getSnapshotById(id: number): Promise<CombustionSnapshot | undefined> {
  const row = db
    .prepare(`SELECT * FROM combustion_snapshots WHERE id = ?`)
    .get(id) as SnapshotData | undefined;
  
  return row ? rowToSnapshot(row) : undefined;
}

export async function createSnapshot(
  snapshot: Omit<CombustionSnapshot, 'id' | 'createdAt'>
): Promise<number> {
  const stmt = db.prepare(`
    INSERT INTO combustion_snapshots (
      equivalence_ratio,
      ignition_timing,
      max_temperature,
      no_concentration,
      no2_concentration,
      nox_concentration,
      thermal_nox,
      fuel_nox,
      combustion_efficiency,
      flame_radius,
      crank_angle
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const result = stmt.run(
    snapshot.equivalenceRatio,
    snapshot.ignitionTiming,
    snapshot.maxTemperature,
    snapshot.noConcentration,
    snapshot.no2Concentration,
    snapshot.noxConcentration,
    snapshot.thermalNOx,
    snapshot.fuelNOx,
    snapshot.combustionEfficiency,
    snapshot.flameRadius,
    snapshot.crankAngle
  );

  return Number(result.lastInsertRowid);
}

export async function deleteSnapshot(id: number): Promise<boolean> {
  const stmt = db.prepare(`DELETE FROM combustion_snapshots WHERE id = ?`);
  const result = stmt.run(id);
  return result.changes > 0;
}

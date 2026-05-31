import db, { TimeSeriesData } from '../db';

export interface CombustionTimeSeriesPoint {
  id?: number;
  snapshotId: number;
  crankAngle: number;
  temperature: number;
  noConcentration: number;
  no2Concentration: number;
  noxRate: number;
  thermalNOx: number;
  fuelNOx: number;
}

function rowToTimeSeries(row: TimeSeriesData): CombustionTimeSeriesPoint {
  return {
    id: row.id,
    snapshotId: row.snapshot_id,
    crankAngle: row.crank_angle,
    temperature: row.temperature,
    noConcentration: row.no_concentration,
    no2Concentration: row.no2_concentration,
    noxRate: row.nox_rate,
    thermalNOx: row.thermal_nox,
    fuelNOx: row.fuel_nox,
  };
}

export async function getTimeSeriesBySnapshotId(
  snapshotId: number
): Promise<CombustionTimeSeriesPoint[]> {
  const rows = db
    .prepare(
      `SELECT * FROM combustion_time_series 
       WHERE snapshot_id = ? 
       ORDER BY crank_angle ASC`
    )
    .all(snapshotId) as TimeSeriesData[];

  return rows.map(rowToTimeSeries);
}

export async function createTimeSeriesPoints(
  points: Omit<CombustionTimeSeriesPoint, 'id'>[]
): Promise<void> {
  if (points.length === 0) return;

  const stmt = db.prepare(`
    INSERT INTO combustion_time_series (
      snapshot_id,
      crank_angle,
      temperature,
      no_concentration,
      no2_concentration,
      nox_rate,
      thermal_nox,
      fuel_nox
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertMany = db.transaction((pts) => {
    for (const p of pts) {
      stmt.run(
        p.snapshotId,
        p.crankAngle,
        p.temperature,
        p.noConcentration,
        p.no2Concentration,
        p.noxRate,
        p.thermalNOx,
        p.fuelNOx
      );
    }
  });

  insertMany(points);
}

export async function deleteTimeSeriesBySnapshotId(
  snapshotId: number
): Promise<boolean> {
  const stmt = db.prepare(`DELETE FROM combustion_time_series WHERE snapshot_id = ?`);
  const result = stmt.run(snapshotId);
  return result.changes > 0;
}

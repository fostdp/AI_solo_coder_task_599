import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface SnapshotData {
  id: number;
  equivalence_ratio: number;
  ignition_timing: number;
  max_temperature: number;
  no_concentration: number;
  no2_concentration: number;
  nox_concentration: number;
  thermal_nox: number;
  fuel_nox: number;
  combustion_efficiency: number;
  flame_radius: number;
  crank_angle: number;
  created_at: string;
}

export interface TimeSeriesData {
  id: number;
  snapshot_id: number;
  crank_angle: number;
  temperature: number;
  no_concentration: number;
  no2_concentration: number;
  nox_rate: number;
  thermal_nox: number;
  fuel_nox: number;
}

const dbPath = path.join(__dirname, '..', 'combustion.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');

const initTables = () => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS combustion_snapshots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      equivalence_ratio REAL NOT NULL,
      ignition_timing REAL NOT NULL,
      max_temperature REAL NOT NULL,
      no_concentration REAL NOT NULL DEFAULT 0,
      no2_concentration REAL NOT NULL DEFAULT 0,
      nox_concentration REAL NOT NULL,
      thermal_nox REAL NOT NULL,
      fuel_nox REAL NOT NULL,
      combustion_efficiency REAL NOT NULL,
      flame_radius REAL NOT NULL,
      crank_angle REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS combustion_time_series (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      snapshot_id INTEGER NOT NULL,
      crank_angle REAL NOT NULL,
      temperature REAL NOT NULL,
      no_concentration REAL NOT NULL DEFAULT 0,
      no2_concentration REAL NOT NULL DEFAULT 0,
      nox_rate REAL NOT NULL DEFAULT 0,
      thermal_nox REAL NOT NULL DEFAULT 0,
      fuel_nox REAL NOT NULL DEFAULT 0,
      FOREIGN KEY (snapshot_id) REFERENCES combustion_snapshots(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_snapshots_created 
    ON combustion_snapshots(created_at DESC);
    
    CREATE INDEX IF NOT EXISTS idx_time_series_snapshot 
    ON combustion_time_series(snapshot_id);
  `);
};

initTables();

export default db;

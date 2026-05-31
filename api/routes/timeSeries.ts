import { Router } from 'express';
import {
  getTimeSeriesBySnapshotId,
  createTimeSeriesPoints,
  deleteTimeSeriesBySnapshotId,
  CombustionTimeSeriesPoint,
} from '../models/timeSeries';

const router = Router();

router.get('/snapshot/:snapshotId', async (req, res) => {
  try {
    const snapshotId = parseInt(req.params.snapshotId);
    if (isNaN(snapshotId)) {
      return res.status(400).json({ error: 'Invalid snapshot ID' });
    }

    const timeSeries = await getTimeSeriesBySnapshotId(snapshotId);
    res.json(timeSeries);
  } catch (error) {
    console.error('Error fetching time series:', error);
    res.status(500).json({ error: 'Failed to fetch time series' });
  }
});

router.post('/', async (req, res) => {
  try {
    const points: Omit<CombustionTimeSeriesPoint, 'id'>[] = req.body;

    if (!Array.isArray(points) || points.length === 0) {
      return res.status(400).json({ error: 'Invalid time series data' });
    }

    for (const point of points) {
      if (point.snapshotId === undefined) {
        return res.status(400).json({ error: 'Missing snapshotId' });
      }
    }

    await createTimeSeriesPoints(points);
    res.status(201).json({ message: 'Time series created successfully' });
  } catch (error) {
    console.error('Error creating time series:', error);
    res.status(500).json({ error: 'Failed to create time series' });
  }
});

router.delete('/snapshot/:snapshotId', async (req, res) => {
  try {
    const snapshotId = parseInt(req.params.snapshotId);
    if (isNaN(snapshotId)) {
      return res.status(400).json({ error: 'Invalid snapshot ID' });
    }

    const deleted = await deleteTimeSeriesBySnapshotId(snapshotId);
    if (!deleted) {
      return res.status(404).json({ error: 'Time series not found' });
    }

    res.json({ message: 'Time series deleted successfully' });
  } catch (error) {
    console.error('Error deleting time series:', error);
    res.status(500).json({ error: 'Failed to delete time series' });
  }
});

export default router;

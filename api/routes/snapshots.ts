import { Router } from 'express';
import { 
  getAllSnapshots, 
  getSnapshotById, 
  createSnapshot, 
  deleteSnapshot,
  CombustionSnapshot 
} from '../models/snapshot';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const snapshots = await getAllSnapshots();
    res.json(snapshots);
  } catch (error) {
    console.error('Error fetching snapshots:', error);
    res.status(500).json({ error: 'Failed to fetch snapshots' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid snapshot ID' });
    }
    
    const snapshot = await getSnapshotById(id);
    if (!snapshot) {
      return res.status(404).json({ error: 'Snapshot not found' });
    }
    
    res.json(snapshot);
  } catch (error) {
    console.error('Error fetching snapshot:', error);
    res.status(500).json({ error: 'Failed to fetch snapshot' });
  }
});

router.post('/', async (req, res) => {
  try {
    const snapshotData: Omit<CombustionSnapshot, 'id' | 'createdAt'> = req.body;
    
    const requiredFields: (keyof typeof snapshotData)[] = [
      'equivalenceRatio', 'ignitionTiming', 'maxTemperature',
      'noConcentration', 'no2Concentration', 'noxConcentration', 
      'thermalNOx', 'fuelNOx', 'combustionEfficiency', 
      'flameRadius', 'crankAngle'
    ];
    
    for (const field of requiredFields) {
      if (snapshotData[field] === undefined) {
        return res.status(400).json({ error: `Missing required field: ${field}` });
      }
    }
    
    const id = await createSnapshot(snapshotData);
    const createdSnapshot = await getSnapshotById(id);
    
    res.status(201).json(createdSnapshot);
  } catch (error) {
    console.error('Error creating snapshot:', error);
    res.status(500).json({ error: 'Failed to create snapshot' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid snapshot ID' });
    }
    
    const deleted = await deleteSnapshot(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Snapshot not found' });
    }
    
    res.json({ message: 'Snapshot deleted successfully' });
  } catch (error) {
    console.error('Error deleting snapshot:', error);
    res.status(500).json({ error: 'Failed to delete snapshot' });
  }
});

export default router;

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import app from '../api/app';
import type { Server } from 'http';

const TEST_PORT = 3099;
const BASE_URL = `http://localhost:${TEST_PORT}`;

describe('后端API集成测试', () => {
  let server: Server;

  beforeAll(async () => {
    server = app.listen(TEST_PORT);
    await new Promise((resolve) => setTimeout(resolve, 100));
  });

  afterAll(() => {
    if (server) {
      server.close();
    }
  });

  describe('测试3: 后端排放数据包含NO和NO2分浓度时间序列', () => {
    const testSnapshot = {
      equivalenceRatio: 1.0,
      ignitionTiming: 20,
      maxTemperature: 2400,
      noConcentration: 85.5,
      no2Concentration: 14.5,
      noxConcentration: 100.0,
      thermalNOx: 65.0,
      fuelNOx: 35.0,
      combustionEfficiency: 92.5,
      flameRadius: 0.75,
      crankAngle: 15,
    };

    let createdSnapshotId: number;

    it('断言3.1: POST /api/snapshots 接受包含NO和NO2分浓度的数据', async () => {
      const response = await fetch(`${BASE_URL}/api/snapshots`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(testSnapshot),
      });

      expect(response.status).toBe(201);

      const data = await response.json();
      createdSnapshotId = data.id;

      console.log('\n=== 测试3: 后端API快照数据 ===');
      console.log('  创建快照ID:', createdSnapshotId);
    });

    it('断言3.2: GET /api/snapshots/:id 返回的数据包含noConcentration字段', async () => {
      expect(createdSnapshotId).toBeDefined();

      const response = await fetch(`${BASE_URL}/api/snapshots/${createdSnapshotId}`);
      expect(response.status).toBe(200);

      const data = await response.json();
      expect(data).toHaveProperty('noConcentration');
      expect(typeof data.noConcentration).toBe('number');
      expect(data.noConcentration).toBe(testSnapshot.noConcentration);

      console.log('  NO浓度:', data.noConcentration, 'ppm');
    });

    it('断言3.3: GET /api/snapshots/:id 返回的数据包含no2Concentration字段', async () => {
      expect(createdSnapshotId).toBeDefined();

      const response = await fetch(`${BASE_URL}/api/snapshots/${createdSnapshotId}`);
      expect(response.status).toBe(200);

      const data = await response.json();
      expect(data).toHaveProperty('no2Concentration');
      expect(typeof data.no2Concentration).toBe('number');
      expect(data.no2Concentration).toBe(testSnapshot.no2Concentration);

      console.log('  NO2浓度:', data.no2Concentration, 'ppm');
    });

    it('断言3.4: GET /api/snapshots 返回的列表中每个快照都包含分浓度数据', async () => {
      const response = await fetch(`${BASE_URL}/api/snapshots`);
      expect(response.status).toBe(200);

      const data = await response.json();
      expect(Array.isArray(data)).toBe(true);
      expect(data.length).toBeGreaterThan(0);

      data.forEach((snapshot: any, index: number) => {
        expect(snapshot).toHaveProperty('noConcentration');
        expect(snapshot).toHaveProperty('no2Concentration');
        expect(typeof snapshot.noConcentration).toBe('number');
        expect(typeof snapshot.no2Concentration).toBe('number');
      });

      console.log('  快照列表数量:', data.length);
      console.log('  所有快照均包含NO和NO2分浓度字段: ✓');
    });

    it('断言3.5: 数据完整性验证 - NO + NO2 应约等于 NOx总浓度', async () => {
      expect(createdSnapshotId).toBeDefined();

      const response = await fetch(`${BASE_URL}/api/snapshots/${createdSnapshotId}`);
      const data = await response.json();

      const sum = data.noConcentration + data.no2Concentration;
      const diff = Math.abs(sum - data.noxConcentration);

      console.log('  NO + NO2 =', sum.toFixed(1), 'ppm');
      console.log('  NOx总浓度 =', data.noxConcentration.toFixed(1), 'ppm');
      console.log('  差值 =', diff.toFixed(2), 'ppm');

      expect(diff).toBeLessThan(1.0);
    });

    it('断言3.6: 创建多个快照验证时间序列数据存储', async () => {
      const snapshots = [
        { ...testSnapshot, crankAngle: -20, noConcentration: 10, no2Concentration: 2 },
        { ...testSnapshot, crankAngle: -10, noConcentration: 35, no2Concentration: 6 },
        { ...testSnapshot, crankAngle: 0, noConcentration: 70, no2Concentration: 12 },
        { ...testSnapshot, crankAngle: 10, noConcentration: 90, no2Concentration: 15 },
        { ...testSnapshot, crankAngle: 20, noConcentration: 95, no2Concentration: 16 },
      ];

      const createdIds: number[] = [];

      for (const snap of snapshots) {
        const response = await fetch(`${BASE_URL}/api/snapshots`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(snap),
        });
        const data = await response.json();
        createdIds.push(data.id);
      }

      expect(createdIds.length).toBe(5);

      const listResponse = await fetch(`${BASE_URL}/api/snapshots`);
      const listData = await listResponse.json();

      const timeSeries = listData
        .filter((s: any) => createdIds.includes(s.id))
        .sort((a: any, b: any) => a.crankAngle - b.crankAngle);

      console.log('\n  时间序列数据验证:');
      timeSeries.forEach((s: any) => {
        console.log(`    曲轴转角${s.crankAngle >= 0 ? '+' : ''}${s.crankAngle}°: NO=${s.noConcentration.toFixed(1)}, NO2=${s.no2Concentration.toFixed(1)} ppm`);
      });

      expect(timeSeries.length).toBe(5);

      for (let i = 1; i < timeSeries.length; i++) {
        expect(timeSeries[i].noConcentration).toBeGreaterThan(timeSeries[i - 1].noConcentration);
      }
      console.log('  NO浓度随曲轴转角增加: ✓');
    });

    it('断言3.7: 清理测试数据', async () => {
      const response = await fetch(`${BASE_URL}/api/snapshots`);
      const data = await response.json();

      for (const snapshot of data) {
        await fetch(`${BASE_URL}/api/snapshots/${snapshot.id}`, { method: 'DELETE' });
      }

      const finalResponse = await fetch(`${BASE_URL}/api/snapshots`);
      const finalData = await finalResponse.json();
      
      console.log('  清理后快照数量:', finalData.length);
    });
  });
});

import { describe, test, expect, beforeEach } from 'bun:test';
import { PathScaler } from '../../src/converter/scaler';
import { PathSegment, ViewBox } from '../../src/types';

describe('PathScaler', () => {
  let scaler: PathScaler;

  beforeEach(() => {
    scaler = new PathScaler();
  });

  describe('clipPaths', () => {
    test('should clip paths to viewBox bounds', () => {
      const viewBox: ViewBox = { minX: 0, minY: 0, width: 100, height: 100 };
      const paths: PathSegment[] = [
        {
          points: [
            { x: -10, y: 50 }, // Outside left
            { x: 50, y: 50 },  // Inside
            { x: 110, y: 50 }  // Outside right
          ]
        }
      ];

      const result = scaler.clipPaths(paths, viewBox);

      expect(result.length).toBeGreaterThan(0);
      // Should have clipped segments within bounds
      for (const segment of result) {
        for (const point of segment.points) {
          expect(point.x).toBeGreaterThanOrEqual(0);
          expect(point.x).toBeLessThanOrEqual(100);
          expect(point.y).toBeGreaterThanOrEqual(0);
          expect(point.y).toBeLessThanOrEqual(100);
        }
      }
    });

    test('should preserve path properties through clipping', () => {
      const viewBox: ViewBox = { minX: 0, minY: 0, width: 100, height: 100 };
      const paths: PathSegment[] = [
        {
          points: [{ x: 10, y: 10 }, { x: 90, y: 90 }],
          fill: 'red',
          needsFilling: true
        }
      ];

      const result = scaler.clipPaths(paths, viewBox);

      expect(result[0].fill).toBe('red');
      expect(result[0].needsFilling).toBe(true);
    });
  });

  describe('normalizeToOrigin', () => {
    test('should translate paths to origin based on viewBox', () => {
      const viewBox: ViewBox = { minX: 10, minY: 20, width: 100, height: 100 };
      const paths: PathSegment[] = [
        {
          points: [
            { x: 15, y: 25 },
            { x: 25, y: 35 }
          ]
        }
      ];

      const result = scaler['normalizeToOrigin'](paths, viewBox);

      expect(result[0].points[0]).toEqual({ x: 5, y: 5 }); // 15-10, 25-20
      expect(result[0].points[1]).toEqual({ x: 15, y: 15 }); // 25-10, 35-20
    });

    test('should preserve path properties', () => {
      const viewBox: ViewBox = { minX: 10, minY: 20, width: 100, height: 100 };
      const paths: PathSegment[] = [
        {
          points: [{ x: 15, y: 25 }],
          fill: 'blue',
          needsFilling: false
        }
      ];

      const result = scaler['normalizeToOrigin'](paths, viewBox);

      expect(result[0].fill).toBe('blue');
      expect(result[0].needsFilling).toBe(false);
    });
  });

  describe('clipToBounds', () => {
    test('should clip segments to specified bounds', () => {
      const paths: PathSegment[] = [
        {
          points: [
            { x: -5, y: 50 },
            { x: 50, y: 50 },
            { x: 105, y: 50 }
          ]
        }
      ];

      const result = scaler['clipToBounds'](paths, 0, 0, 100, 100);

      expect(result.length).toBeGreaterThan(0);
      for (const segment of result) {
        for (const point of segment.points) {
          expect(point.x).toBeGreaterThanOrEqual(0);
          expect(point.x).toBeLessThanOrEqual(100);
          expect(point.y).toBeGreaterThanOrEqual(0);
          expect(point.y).toBeLessThanOrEqual(100);
        }
      }
    });
  });

  describe('clipSegment', () => {
    test('should return empty array for empty segment', () => {
      const segment: PathSegment = { points: [] };
      const result = scaler['clipSegment'](segment, 0, 0, 100, 100);
      expect(result).toEqual([]);
    });

    test('should include single point if within bounds', () => {
      const segment: PathSegment = { points: [{ x: 50, y: 50 }] };
      const result = scaler['clipSegment'](segment, 0, 0, 100, 100);
      expect(result).toEqual([segment]);
    });

    test('should exclude single point if outside bounds', () => {
      const segment: PathSegment = { points: [{ x: 150, y: 150 }] };
      const result = scaler['clipSegment'](segment, 0, 0, 100, 100);
      expect(result).toEqual([]);
    });

    test('should clip line segments at boundaries', () => {
      const segment: PathSegment = {
        points: [
          { x: -10, y: 50 },
          { x: 50, y: 50 },
          { x: 110, y: 50 }
        ]
      };

      const result = scaler['clipSegment'](segment, 0, 0, 100, 100);

      expect(result.length).toBeGreaterThan(0);
      for (const clippedSegment of result) {
        for (const point of clippedSegment.points) {
          expect(point.x).toBeGreaterThanOrEqual(0);
          expect(point.x).toBeLessThanOrEqual(100);
        }
      }
    });

    test('should preserve path properties in clipped segments', () => {
      const segment: PathSegment = {
        points: [{ x: 50, y: 50 }, { x: 60, y: 60 }],
        fill: 'green',
        needsFilling: true
      };

      const result = scaler['clipSegment'](segment, 0, 0, 100, 100);

      expect(result[0].fill).toBe('green');
      expect(result[0].needsFilling).toBe(true);
    });
  });

  describe('isPointInBounds', () => {
    test('should return true for point inside bounds', () => {
      const result = scaler['isPointInBounds']({ x: 50, y: 50 }, 0, 0, 100, 100);
      expect(result).toBe(true);
    });

    test('should return false for point outside bounds', () => {
      expect(scaler['isPointInBounds']({ x: -1, y: 50 }, 0, 0, 100, 100)).toBe(false);
      expect(scaler['isPointInBounds']({ x: 50, y: -1 }, 0, 0, 100, 100)).toBe(false);
      expect(scaler['isPointInBounds']({ x: 101, y: 50 }, 0, 0, 100, 100)).toBe(false);
      expect(scaler['isPointInBounds']({ x: 50, y: 101 }, 0, 0, 100, 100)).toBe(false);
    });

    test('should return true for point on boundary', () => {
      expect(scaler['isPointInBounds']({ x: 0, y: 50 }, 0, 0, 100, 100)).toBe(true);
      expect(scaler['isPointInBounds']({ x: 100, y: 50 }, 0, 0, 100, 100)).toBe(true);
      expect(scaler['isPointInBounds']({ x: 50, y: 0 }, 0, 0, 100, 100)).toBe(true);
      expect(scaler['isPointInBounds']({ x: 50, y: 100 }, 0, 0, 100, 100)).toBe(true);
    });
  });

  describe('clipLine', () => {
    test('should return line segment if both points inside', () => {
      const result = scaler['clipLine'](
        { x: 20, y: 20 },
        { x: 80, y: 80 },
        0, 0, 100, 100
      );

      expect(result).toEqual({
        start: { x: 20, y: 20 },
        end: { x: 80, y: 80 }
      });
    });

    test('should return null if line completely outside', () => {
      const result = scaler['clipLine'](
        { x: -10, y: -10 },
        { x: -20, y: -20 },
        0, 0, 100, 100
      );

      expect(result).toBeNull();
    });

    test('should clip line that crosses boundaries', () => {
      const result = scaler['clipLine'](
        { x: -10, y: 50 },
        { x: 110, y: 50 },
        0, 0, 100, 100
      );

      expect(result).toEqual({
        start: { x: 0, y: 50 },
        end: { x: 100, y: 50 }
      });
    });

    test('should handle vertical lines', () => {
      const result = scaler['clipLine'](
        { x: 50, y: -10 },
        { x: 50, y: 110 },
        0, 0, 100, 100
      );

      expect(result).toEqual({
        start: { x: 50, y: 0 },
        end: { x: 50, y: 100 }
      });
    });

    test('should handle horizontal lines', () => {
      const result = scaler['clipLine'](
        { x: -10, y: 50 },
        { x: 110, y: 50 },
        0, 0, 100, 100
      );

      expect(result).toEqual({
        start: { x: 0, y: 50 },
        end: { x: 100, y: 50 }
      });
    });
  });

  describe('getBounds', () => {
    test('should calculate correct bounds for multiple paths', () => {
      const paths: PathSegment[] = [
        {
          points: [
            { x: 10, y: 20 },
            { x: 30, y: 40 }
          ]
        },
        {
          points: [
            { x: 50, y: 5 },
            { x: 70, y: 60 }
          ]
        }
      ];

      const bounds = scaler.getBounds(paths);

      expect(bounds.minX).toBe(10);
      expect(bounds.maxX).toBe(70);
      expect(bounds.minY).toBe(5);
      expect(bounds.maxY).toBe(60);
    });

    test('should handle single point', () => {
      const paths: PathSegment[] = [
        { points: [{ x: 42, y: 84 }] }
      ];

      const bounds = scaler.getBounds(paths);

      expect(bounds.minX).toBe(42);
      expect(bounds.maxX).toBe(42);
      expect(bounds.minY).toBe(84);
      expect(bounds.maxY).toBe(84);
    });

    test('should handle empty paths', () => {
      const bounds = scaler.getBounds([]);

      expect(bounds.minX).toBe(Infinity);
      expect(bounds.maxX).toBe(-Infinity);
      expect(bounds.minY).toBe(Infinity);
      expect(bounds.maxY).toBe(-Infinity);
    });
  });

  describe('validateBounds', () => {
    test('should return valid when all points are within bounds', () => {
      const paths: PathSegment[] = [
        {
          points: [
            { x: 10, y: 20 },
            { x: 30, y: 40 }
          ]
        }
      ];

      const result = scaler.validateBounds(paths, 100, 100);

      expect(result.valid).toBe(true);
      expect(result.violations).toEqual([]);
    });

    test('should return violations when points are outside bounds', () => {
      const paths: PathSegment[] = [
        {
          points: [
            { x: 10, y: 20 },
            { x: 30, y: 40 },
            { x: 110, y: 50 } // Outside bounds
          ]
        }
      ];

      const result = scaler.validateBounds(paths, 100, 100);

      expect(result.valid).toBe(false);
      expect(result.violations).toContainEqual({ x: 110, y: 50 });
    });

    test('should handle negative coordinates', () => {
      const paths: PathSegment[] = [
        {
          points: [{ x: -10, y: 20 }]
        }
      ];

      const result = scaler.validateBounds(paths, 100, 100);

      expect(result.valid).toBe(false);
      expect(result.violations).toContainEqual({ x: -10, y: 20 });
    });
  });
});
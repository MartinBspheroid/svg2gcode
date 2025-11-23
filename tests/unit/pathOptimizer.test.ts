import { describe, test, expect } from 'bun:test';
import { optimizePathOrder } from '../../src/utils/pathOptimizer';
import { PathSegment, Point } from '../../src/types';
import { calculateTotalPathLength } from '../helpers/fillTestUtils';

describe('pathOptimizer', () => {
  describe('optimizePathOrder - basic functionality', () => {
    test('should return same length array', () => {
      const paths: PathSegment[] = [
        { points: [{ x: 0, y: 0 }, { x: 10, y: 10 }] },
        { points: [{ x: 100, y: 100 }, { x: 110, y: 110 }] },
        { points: [{ x: 50, y: 50 }, { x: 60, y: 60 }] }
      ];

      const result = optimizePathOrder(paths);

      expect(result.length).toBe(paths.length);
    });

    test('should handle single path', () => {
      const paths: PathSegment[] = [{ points: [{ x: 0, y: 0 }, { x: 10, y: 10 }] }];

      const result = optimizePathOrder(paths);

      expect(result.length).toBe(1);
      expect(result[0]).toEqual(paths[0]);
    });

    test('should handle two paths', () => {
      const paths: PathSegment[] = [
        { points: [{ x: 100, y: 100 }, { x: 110, y: 110 }] },
        { points: [{ x: 0, y: 0 }, { x: 10, y: 10 }] }
      ];

      const result = optimizePathOrder(paths);

      expect(result.length).toBe(2);
      // TSP starts from first path and visits nearest next
      // So first path stays as is (100, 100), second is nearest neighbor
      expect(result[0].points[0].x).toBe(100);
      expect(result[0].points[0].y).toBe(100);
      expect(result[1].points[0].x).toBe(0);
      expect(result[1].points[0].y).toBe(0);
    });
  });

  describe('optimizePathOrder - nearest neighbor heuristic', () => {
    test('should reorder paths to minimize travel distance', () => {
      const paths: PathSegment[] = [
        { points: [{ x: 90, y: 90 }, { x: 95, y: 95 }] },
        { points: [{ x: 5, y: 5 }, { x: 10, y: 10 }] },
        { points: [{ x: 50, y: 50 }, { x: 55, y: 55 }] }
      ];

      const optimized = optimizePathOrder(paths);

      // Verify all paths are present
      expect(optimized.length).toBe(3);
      // First path stays as is (TSP starts from first)
      expect(optimized[0].points[0].x).toBe(90);
      // Other paths are reordered to minimize distance
      expect(optimized[1].points[0].x).toBe(50); // Nearest to 90
      expect(optimized[2].points[0].x).toBe(5);  // Furthest from start
    });

    test('should apply nearest neighbor principle', () => {
      // Create paths in bad order: far -> near -> middle
      const paths: PathSegment[] = [
        { points: [{ x: 100, y: 0 }, { x: 100, y: 10 }] },
        { points: [{ x: 0, y: 0 }, { x: 0, y: 10 }] },
        { points: [{ x: 50, y: 0 }, { x: 50, y: 10 }] }
      ];

      const optimized = optimizePathOrder(paths);

      // First path remains at 100, 0
      expect(optimized[0].points[0].x).toBe(100);
      // Then goes to nearest (50)
      expect(optimized[1].points[0].x).toBe(50);
      // Finally to farthest (0)
      expect(optimized[2].points[0].x).toBe(0);
    });
  });

  describe('optimizePathOrder - 2-opt improvement', () => {
    test('should improve path order from initial heuristic', () => {
      // Create paths that benefit from 2-opt (crossing edges)
      const paths: PathSegment[] = [
        { points: [{ x: 0, y: 0 }, { x: 5, y: 5 }] },
        { points: [{ x: 100, y: 100 }, { x: 105, y: 105 }] },
        { points: [{ x: 100, y: 0 }, { x: 105, y: 5 }] },
        { points: [{ x: 0, y: 100 }, { x: 5, y: 105 }] }
      ];

      const optimized = optimizePathOrder(paths);

      // Verify all segments are present
      expect(optimized.length).toBe(4);

      // Verify order is more optimal (less crossing)
      const initialDistance = calculateTotalPathLength(paths);
      const optimizedDistance = calculateTotalPathLength(optimized);

      // After 2-opt, distance should be better or equal
      expect(optimizedDistance).toBeLessThanOrEqual(initialDistance + 1); // +1 for floating point
    });

    test('should eliminate crossing paths', () => {
      // Create deliberately crossing pattern
      const paths: PathSegment[] = [
        { points: [{ x: 0, y: 100 }, { x: 10, y: 100 }] }, // Top-left
        { points: [{ x: 100, y: 0 }, { x: 110, y: 10 }] }, // Bottom-right
        { points: [{ x: 100, y: 100 }, { x: 110, y: 110 }] }, // Top-right
        { points: [{ x: 0, y: 0 }, { x: 10, y: 10 }] } // Bottom-left
      ];

      const optimized = optimizePathOrder(paths);

      const initialDist = calculateTotalPathLength(paths);
      const optimizedDist = calculateTotalPathLength(optimized);

      // Optimized should be significantly better (eliminating crossing)
      expect(optimizedDist).toBeLessThanOrEqual(initialDist + 1);
    });
  });

  describe('optimizePathOrder - edge cases', () => {
    test('should handle paths at same point', () => {
      const paths: PathSegment[] = [
        { points: [{ x: 50, y: 50 }, { x: 50, y: 60 }] },
        { points: [{ x: 50, y: 50 }, { x: 50, y: 70 }] },
        { points: [{ x: 50, y: 50 }, { x: 60, y: 50 }] }
      ];

      const result = optimizePathOrder(paths);

      expect(result.length).toBe(3);
      // All start from same point
      for (const path of result) {
        expect(path.points[0].x).toBe(50);
        expect(path.points[0].y).toBe(50);
      }
    });

    test('should handle empty array', () => {
      const paths: PathSegment[] = [];

      const result = optimizePathOrder(paths);

      expect(result.length).toBe(0);
    });

    test('should preserve path point data', () => {
      const originalPoints1 = [
        { x: 0, y: 0 },
        { x: 10, y: 10 }
      ];
      const originalPoints2 = [
        { x: 100, y: 100 },
        { x: 110, y: 110 }
      ];

      const paths: PathSegment[] = [
        { points: originalPoints1, fill: '#ff0000', needsFilling: true },
        { points: originalPoints2 }
      ];

      const result = optimizePathOrder(paths);

      // Verify metadata is preserved
      const path1 = result.find(
        p => p.points[0].x === 0 && p.points[0].y === 0
      );
      expect(path1?.fill).toBe('#ff0000');
      expect(path1?.needsFilling).toBe(true);
    });
  });

  describe('optimizePathOrder - performance characteristics', () => {
    test('should handle 10 paths efficiently', () => {
      const paths: PathSegment[] = [];
      for (let i = 0; i < 10; i++) {
        const x = Math.random() * 100;
        const y = Math.random() * 100;
        paths.push({
          points: [
            { x, y },
            { x: x + 5, y: y + 5 }
          ]
        });
      }

      const start = performance.now();
      const result = optimizePathOrder(paths);
      const elapsed = performance.now() - start;

      expect(result.length).toBe(10);
      expect(elapsed).toBeLessThan(100); // Should complete in < 100ms
    });

    test('should handle 50 paths', () => {
      const paths: PathSegment[] = [];
      for (let i = 0; i < 50; i++) {
        const x = Math.random() * 100;
        const y = Math.random() * 100;
        paths.push({
          points: [
            { x, y },
            { x: x + 5, y: y + 5 }
          ]
        });
      }

      const start = performance.now();
      const result = optimizePathOrder(paths);
      const elapsed = performance.now() - start;

      expect(result.length).toBe(50);
      expect(elapsed).toBeLessThan(500); // Should complete in < 500ms
    });
  });

  describe('optimizePathOrder - distance reduction', () => {
    test('should reduce travel distance for scattered paths', () => {
      const paths: PathSegment[] = [
        { points: [{ x: 95, y: 95 }, { x: 99, y: 99 }] },
        { points: [{ x: 5, y: 5 }, { x: 9, y: 9 }] },
        { points: [{ x: 50, y: 50 }, { x: 54, y: 54 }] },
        { points: [{ x: 80, y: 20 }, { x: 84, y: 24 }] },
        { points: [{ x: 20, y: 80 }, { x: 24, y: 84 }] }
      ];

      const initialDist = calculateTotalPathLength(paths);
      const optimized = optimizePathOrder(paths);
      const optimizedDist = calculateTotalPathLength(optimized);

      // Optimized should be better or equal
      expect(optimizedDist).toBeLessThanOrEqual(initialDist + 0.1);
    });

    test('should handle already optimal order', () => {
      // Create paths in already good order (nearest neighbor)
      const paths: PathSegment[] = [
        { points: [{ x: 0, y: 0 }, { x: 5, y: 0 }] },
        { points: [{ x: 10, y: 0 }, { x: 15, y: 0 }] },
        { points: [{ x: 20, y: 0 }, { x: 25, y: 0 }] }
      ];

      const initialDist = calculateTotalPathLength(paths);
      const optimized = optimizePathOrder(paths);
      const optimizedDist = calculateTotalPathLength(optimized);

      // Should be roughly equal (already optimal)
      expect(optimizedDist).toBeCloseTo(initialDist, 1);
    });
  });

  describe('optimizePathOrder - maintains all paths', () => {
    test('should not lose any paths during optimization', () => {
      const paths: PathSegment[] = [
        { points: [{ x: 0, y: 0 }, { x: 10, y: 10 }], fill: 'path1' },
        { points: [{ x: 50, y: 50 }, { x: 60, y: 60 }], fill: 'path2' },
        { points: [{ x: 25, y: 25 }, { x: 35, y: 35 }], fill: 'path3' }
      ];

      const result = optimizePathOrder(paths);

      expect(result.length).toBe(paths.length);

      // Verify all unique paths are present
      const fills = result.map(p => p.fill).sort();
      expect(fills).toEqual(['path1', 'path2', 'path3']);
    });

    test('should preserve path integrity through optimization', () => {
      const pathData = [
        [
          { x: 0, y: 0 },
          { x: 10, y: 10 },
          { x: 20, y: 0 }
        ],
        [
          { x: 50, y: 50 },
          { x: 60, y: 60 }
        ]
      ];

      const paths: PathSegment[] = pathData.map(points => ({ points }));

      const result = optimizePathOrder(paths);

      // Verify paths still have correct number of points
      expect(result.some(p => p.points.length === 3)).toBe(true);
      expect(result.some(p => p.points.length === 2)).toBe(true);
    });
  });
});

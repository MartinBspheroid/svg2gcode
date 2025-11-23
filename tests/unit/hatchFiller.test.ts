import { describe, test, expect } from 'bun:test';
import { generateHatchLines, generateCrossHatchLines, generateHatchFillForPolygons } from '../../src/filling/hatchFiller';
import { Point, PathSegment } from '../../src/types';

describe('HatchFiller', () => {
  describe('generateHatchLines', () => {
    test('should generate horizontal hatch lines for square polygon', () => {
      const square: Point[] = [
        { x: 0, y: 0 },
        { x: 20, y: 0 },
        { x: 20, y: 20 },
        { x: 0, y: 20 },
        { x: 0, y: 0 }
      ];

      const result = generateHatchLines(square, 0, 2.0); // angle=0 (horizontal), spacing=2.0

      expect(result.length).toBeGreaterThan(0);
      // Check that lines are horizontal (same y values)
      for (const segment of result) {
        expect(segment.points.length).toBe(2);
        expect(segment.points[0].y).toBe(segment.points[1].y);
      }
    });

    test('should generate vertical hatch lines for square polygon', () => {
      const square: Point[] = [
        { x: 0, y: 0 },
        { x: 20, y: 0 },
        { x: 20, y: 20 },
        { x: 0, y: 20 },
        { x: 0, y: 0 }
      ];

      const result = generateHatchLines(square, 90, 2.0); // angle=90 (vertical), spacing=2.0

      expect(result.length).toBeGreaterThan(0);
      // Check that lines are vertical (same x values)
      for (const segment of result) {
        expect(segment.points.length).toBe(2);
        expect(segment.points[0].x).toBe(segment.points[1].x);
      }
    });

    test('should respect spacing parameter', () => {
      const square: Point[] = [
        { x: 0, y: 0 },
        { x: 20, y: 0 },
        { x: 20, y: 20 },
        { x: 0, y: 20 },
        { x: 0, y: 0 }
      ];

      const result1 = generateHatchLines(square, 0, 1.0);
      const result2 = generateHatchLines(square, 0, 5.0);

      // Smaller spacing should produce more lines
      expect(result1.length).toBeGreaterThan(result2.length);
    });

    test('should handle triangle polygon', () => {
      const triangle: Point[] = [
        { x: 0, y: 0 },
        { x: 20, y: 0 },
        { x: 10, y: 20 },
        { x: 0, y: 0 }
      ];

      const result = generateHatchLines(triangle, 0, 2.0);

      expect(result.length).toBeGreaterThan(0);
      for (const segment of result) {
        expect(segment.points.length).toBe(2);
      }
    });

    test('should return empty array for degenerate polygon', () => {
      const degenerate: Point[] = [
        { x: 0, y: 0 },
        { x: 0, y: 0 },
        { x: 0, y: 0 }
      ];

      const result = generateHatchLines(degenerate, 0, 1.0);

      expect(result).toEqual([]);
    });

    test('should handle different angles correctly', () => {
      const square: Point[] = [
        { x: 0, y: 0 },
        { x: 20, y: 0 },
        { x: 20, y: 20 },
        { x: 0, y: 20 },
        { x: 0, y: 0 }
      ];

      // Test various angles
      const result0 = generateHatchLines(square, 0, 2.0);   // Should be horizontal
      const result45 = generateHatchLines(square, 45, 2.0); // Should be horizontal (normalized)
      const result90 = generateHatchLines(square, 90, 2.0); // Should be vertical

      expect(result0.length).toBeGreaterThan(0);
      expect(result45.length).toBeGreaterThan(0);
      expect(result90.length).toBeGreaterThan(0);
    });
  });

  describe('generateCrossHatchLines', () => {
    test('should generate cross-hatch pattern with two perpendicular sets', () => {
      const square: Point[] = [
        { x: 0, y: 0 },
        { x: 20, y: 0 },
        { x: 20, y: 20 },
        { x: 0, y: 20 },
        { x: 0, y: 0 }
      ];

      const result = generateCrossHatchLines(square, 0, 2.0);

      expect(result.length).toBeGreaterThan(0);

      // Should have both horizontal and vertical lines
      let hasHorizontal = false;
      let hasVertical = false;

      for (const segment of result) {
        if (segment.points[0].y === segment.points[1].y) {
          hasHorizontal = true;
        }
        if (segment.points[0].x === segment.points[1].x) {
          hasVertical = true;
        }
      }

      expect(hasHorizontal).toBe(true);
      expect(hasVertical).toBe(true);
    });

    test('should generate more lines than single hatch', () => {
      const square: Point[] = [
        { x: 0, y: 0 },
        { x: 20, y: 0 },
        { x: 20, y: 20 },
        { x: 0, y: 20 },
        { x: 0, y: 0 }
      ];

      const singleHatch = generateHatchLines(square, 0, 2.0);
      const crossHatch = generateCrossHatchLines(square, 0, 2.0);

      expect(crossHatch.length).toBeGreaterThan(singleHatch.length);
    });
  });

  describe('generateHatchFillForPolygons', () => {
    test('should generate hatch lines for single polygon', () => {
      const square: Point[] = [
        { x: 0, y: 0 },
        { x: 20, y: 0 },
        { x: 20, y: 20 },
        { x: 0, y: 20 },
        { x: 0, y: 0 }
      ];

      const result = generateHatchFillForPolygons([square], 0, 2.0, false);

      expect(result.length).toBeGreaterThan(0);
      for (const segment of result) {
        expect(segment.points.length).toBe(2);
      }
    });

    test('should generate cross-hatch when enabled', () => {
      const square: Point[] = [
        { x: 0, y: 0 },
        { x: 20, y: 0 },
        { x: 20, y: 20 },
        { x: 0, y: 20 },
        { x: 0, y: 0 }
      ];

      const singleResult = generateHatchFillForPolygons([square], 0, 2.0, false);
      const crossResult = generateHatchFillForPolygons([square], 0, 2.0, true);

      expect(crossResult.length).toBeGreaterThan(singleResult.length);
    });

    test('should handle multiple polygons', () => {
      const square1: Point[] = [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 10, y: 10 },
        { x: 0, y: 10 },
        { x: 0, y: 0 }
      ];

      const square2: Point[] = [
        { x: 20, y: 20 },
        { x: 30, y: 20 },
        { x: 30, y: 30 },
        { x: 20, y: 30 },
        { x: 20, y: 20 }
      ];

      const result = generateHatchFillForPolygons([square1, square2], 0, 2.0, false);

      expect(result.length).toBeGreaterThan(0);
    });

    test('should handle empty polygon array', () => {
      const result = generateHatchFillForPolygons([], 0, 2.0, false);
      expect(result).toEqual([]);
    });

    test('should handle polygons with different shapes', () => {
      const triangle: Point[] = [
        { x: 0, y: 0 },
        { x: 20, y: 0 },
        { x: 10, y: 20 },
        { x: 0, y: 0 }
      ];

      const hexagon: Point[] = [
        { x: 30, y: 10 },
        { x: 40, y: 5 },
        { x: 50, y: 10 },
        { x: 50, y: 20 },
        { x: 40, y: 25 },
        { x: 30, y: 20 },
        { x: 30, y: 10 }
      ];

      const result = generateHatchFillForPolygons([triangle, hexagon], 45, 1.5, false);

      expect(result.length).toBeGreaterThan(0);
      for (const segment of result) {
        expect(segment.points.length).toBe(2);
      }
    });
  });
});
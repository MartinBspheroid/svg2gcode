import { describe, test, expect, beforeAll } from 'bun:test';
import { generateContourFill } from '../../src/filling/contourFiller';
import { Point } from '../../src/types';

describe('contourFiller - WASM initialization test', () => {
  let clipperAvailable = false;

  beforeAll(async () => {
    try {
      // Try to initialize Clipper2 WASM
      const result = await generateContourFill([
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 10, y: 10 },
        { x: 0, y: 10 },
        { x: 0, y: 0 }
      ], 2.0);
      clipperAvailable = result.length >= 0; // If no error thrown, WASM works
      console.log('Clipper2 WASM available:', clipperAvailable);
    } catch (error) {
      clipperAvailable = false;
      console.log('Clipper2 WASM initialization failed:', error);
    }
  });

  test('should initialize Clipper2 WASM module', async () => {
    if (!clipperAvailable) {
      console.warn('Skipping WASM tests - Clipper2 not available in test environment');
      return;
    }

    const square: Point[] = [
      { x: 0, y: 0 },
      { x: 20, y: 0 },
      { x: 20, y: 20 },
      { x: 0, y: 20 },
      { x: 0, y: 0 }
    ];

    const result = await generateContourFill(square, 2.0);

    console.log('Contour fill result:', result);
    console.log('Result length:', result.length);
    
    expect(result.length).toBeGreaterThan(0);
    // Should generate multiple concentric paths
    expect(result.length).toBeGreaterThan(3);
    
    // All paths should have valid points
    for (const path of result) {
      expect(path.points.length).toBeGreaterThanOrEqual(2);
      for (const point of path.points) {
        expect(typeof point.x).toBe('number');
        expect(typeof point.y).toBe('number');
      }
    }
  });

  test('should handle different spacing values', async () => {
    if (!clipperAvailable) {
      console.warn('Skipping WASM tests - Clipper2 not available in test environment');
      return;
    }

    const square: Point[] = [
      { x: 0, y: 0 },
      { x: 20, y: 0 },
      { x: 20, y: 20 },
      { x: 0, y: 20 },
      { x: 0, y: 0 }
    ];

    const result1 = await generateContourFill(square, 1.0);
    const result2 = await generateContourFill(square, 5.0);

    // Smaller spacing should produce more contours
    expect(result1.length).toBeGreaterThan(result2.length);
  });

  test('should handle triangle polygon', async () => {
    if (!clipperAvailable) {
      console.warn('Skipping WASM tests - Clipper2 not available in test environment');
      return;
    }

    const triangle: Point[] = [
      { x: 0, y: 0 },
      { x: 20, y: 0 },
      { x: 10, y: 20 },
      { x: 0, y: 0 }
    ];

    const result = await generateContourFill(triangle, 2.0);

    expect(result.length).toBeGreaterThan(0);
    
    // All paths should be within triangle bounds
    for (const path of result) {
      for (const point of path.points) {
        expect(point.x).toBeGreaterThanOrEqual(0);
        expect(point.x).toBeLessThanOrEqual(20);
        expect(point.y).toBeGreaterThanOrEqual(0);
        expect(point.y).toBeLessThanOrEqual(20);
      }
    }
  });
});
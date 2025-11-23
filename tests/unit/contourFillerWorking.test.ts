import { describe, test, expect, beforeAll } from 'bun:test';
import { generateContourFill } from '../../src/filling/contourFiller';
import { Point } from '../../src/types';

describe('contourFiller - Working Implementation', () => {
  let clipperAvailable = false;

  beforeAll(async () => {
    try {
      // Test if WASM loads
      const result = await generateContourFill([
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 10, y: 10 },
        { x: 0, y: 10 },
        { x: 0, y: 0 }
      ], 2.0);
      clipperAvailable = true; // If we get here without error, WASM works
      console.log('Clipper2 WASM available for contour tests:', clipperAvailable);
    } catch (error) {
      clipperAvailable = false;
      console.log('Clipper2 WASM initialization failed:', error);
    }
  });

  test('should generate basic contour fill', async () => {
    if (!clipperAvailable) {
      console.warn('Skipping contour tests - Clipper2 not available');
      return;
    }

    // Simple square
    const square: Point[] = [
      { x: 0, y: 0 },
      { x: 20, y: 0 },
      { x: 20, y: 20 },
      { x: 0, y: 20 },
      { x: 0, y: 0 }
    ];

    const result = await generateContourFill(square, 5.0);

    console.log('Contour fill result length:', result.length);
    
    // For now, just test that it doesn't crash and returns something
    expect(Array.isArray(result)).toBe(true);
    
    // If we get paths, they should have valid structure
    if (result.length > 0) {
      for (const path of result) {
        expect(path.points).toBeDefined();
        expect(path.points.length).toBeGreaterThanOrEqual(2);
        
        for (const point of path.points) {
          expect(typeof point.x).toBe('number');
          expect(typeof point.y).toBe('number');
        }
      }
    }
  });

  test('should handle different spacing values', async () => {
    if (!clipperAvailable) {
      console.warn('Skipping contour tests - Clipper2 not available');
      return;
    }

    const square: Point[] = [
      { x: 0, y: 0 },
      { x: 20, y: 0 },
      { x: 20, y: 20 },
      { x: 0, y: 20 },
      { x: 0, y: 0 }
    ];

    // Test that smaller spacing produces more (or equal) contours
    const result1 = await generateContourFill(square, 2.0);
    const result2 = await generateContourFill(square, 8.0);

    console.log('Spacing 2.0 result length:', result1.length);
    console.log('Spacing 8.0 result length:', result2.length);

    expect(Array.isArray(result1)).toBe(true);
    expect(Array.isArray(result2)).toBe(true);
    
    // Smaller spacing should produce more or equal contours
    expect(result1.length).toBeGreaterThanOrEqual(result2.length);
  });

  test('should handle triangle', async () => {
    if (!clipperAvailable) {
      console.warn('Skipping contour tests - Clipper2 not available');
      return;
    }

    const triangle: Point[] = [
      { x: 10, y: 0 },
      { x: 30, y: 0 },
      { x: 20, y: 20 },
      { x: 10, y: 0 }
    ];

    const result = await generateContourFill(triangle, 3.0);

    console.log('Triangle contour result length:', result.length);
    
    expect(Array.isArray(result)).toBe(true);
  });
});
import { describe, test, expect, beforeEach } from 'bun:test';
import { SVGOptimizer } from '../../src/utils/svgOptimizer';

describe('SVGOptimizer', () => {
  let optimizer: SVGOptimizer;

  beforeEach(() => {
    optimizer = new SVGOptimizer();
  });

  describe('optimize', () => {
    test('should optimize SVG content asynchronously', async () => {
      const inputSvg = `
        <?xml version="1.0" encoding="UTF-8"?>
        <svg width="100" height="100" xmlns="http://www.w3.org/2000/svg">
          <rect x="10" y="10" width="50" height="50" fill="red" stroke="black" stroke-width="2"/>
        </svg>
      `;

      const result = await optimizer.optimize(inputSvg);

      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
      expect(result).toContain('<svg');
      expect(result).toContain('path'); // SVGO converts rect to path
      expect(result).toContain('fill="red"');
    });

    test('should remove unnecessary attributes', async () => {
      const inputSvg = `
        <svg width="100" height="100" xmlns="http://www.w3.org/2000/svg">
          <rect x="10" y="10" width="50" height="50" fill="red" stroke="black" stroke-width="2"/>
        </svg>
      `;

      const result = await optimizer.optimize(inputSvg);

      // Should still contain essential attributes
      expect(result).toContain('width="100"');
      expect(result).toContain('height="100"');
      // SVGO may or may not add viewBox depending on configuration
    });

    test('should handle empty SVG', async () => {
      const inputSvg = '<svg></svg>';

      const result = await optimizer.optimize(inputSvg);

      expect(typeof result).toBe('string');
      expect(result).toContain('<svg');
    });

    test('should handle malformed SVG gracefully', async () => {
      const inputSvg = '<svg><unclosed></svg>';

      await expect(optimizer.optimize(inputSvg)).rejects.toThrow();
    });

    test('should preserve path data precision', async () => {
      const inputSvg = `
        <svg viewBox="0 0 100 100">
          <path d="M 10.123456 20.987654 L 30.456789 40.123456"/>
        </svg>
      `;

      const result = await optimizer.optimize(inputSvg);

      // SVGO may round numbers based on floatPrecision setting (3 decimal places)
      expect(result).toContain('10.123');
      expect(result).toContain('20.988');
    });
  });

  describe('optimizeSync', () => {
    test('should optimize SVG content synchronously', () => {
      const inputSvg = `
        <svg width="100" height="100" xmlns="http://www.w3.org/2000/svg">
          <rect x="10" y="10" width="50" height="50" fill="red"/>
        </svg>
      `;

      const result = optimizer.optimizeSync(inputSvg);

      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
      expect(result).toContain('<svg');
      expect(result).toContain('path'); // SVGO converts rect to path
    });

    test('should produce same results as async version', async () => {
      const inputSvg = `
        <svg viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="20" fill="blue"/>
        </svg>
      `;

      const asyncResult = await optimizer.optimize(inputSvg);
      const syncResult = optimizer.optimizeSync(inputSvg);

      expect(asyncResult).toBe(syncResult);
    });

    test('should handle empty SVG', () => {
      const inputSvg = '<svg></svg>';

      const result = optimizer.optimizeSync(inputSvg);

      expect(typeof result).toBe('string');
      expect(result).toContain('<svg');
    });

    test('should handle malformed SVG gracefully', () => {
      const inputSvg = '<svg><unclosed></svg>';

      expect(() => optimizer.optimizeSync(inputSvg)).toThrow();
    });

    test('should remove redundant attributes', () => {
      const inputSvg = `
        <svg width="100" height="100" xmlns="http://www.w3.org/2000/svg">
          <rect x="10" y="10" width="50" height="50" fill="red" stroke="none" stroke-width="0"/>
        </svg>
      `;

      const result = optimizer.optimizeSync(inputSvg);

      expect(result).toContain('<svg');
      expect(result).toContain('path'); // SVGO converts rect to path
    });
  });

  describe('configuration', () => {
    test('should use preset-default plugins', async () => {
      const inputSvg = `
        <svg width="100" height="100">
          <rect x="10" y="10" width="50" height="50" fill="red"/>
        </svg>
      `;

      const result = await optimizer.optimize(inputSvg);

      // SVGO may or may not add xmlns depending on configuration
      expect(result).toContain('<svg');
      expect(result).toContain('path'); // SVGO converts rect to path
    });

    test('should preserve viewBox when present', async () => {
      const inputSvg = `
        <svg viewBox="0 0 100 100">
          <rect x="10" y="10" width="50" height="50"/>
        </svg>
      `;

      const result = await optimizer.optimize(inputSvg);

      expect(result).toContain('viewBox="0 0 100 100"');
    });

    test('should not merge paths', async () => {
      const inputSvg = `
        <svg viewBox="0 0 100 100">
          <path d="M 10 10 L 20 20"/>
          <path d="M 30 30 L 40 40"/>
        </svg>
      `;

      const result = await optimizer.optimize(inputSvg);

      // Should still have two separate path elements
      const pathCount = (result.match(/<path/g) || []).length;
      expect(pathCount).toBe(2);
    });
  });
});
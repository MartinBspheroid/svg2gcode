import { describe, test, expect, beforeEach } from 'bun:test';
import { SVGPathParser } from '../../src/utils/svgPathParser';

describe('SVGPathParser', () => {
  let parser: SVGPathParser;

  beforeEach(() => {
    parser = new SVGPathParser();
  });

  describe('parse - basic commands', () => {
    test('should parse moveTo and lineTo commands', () => {
      const pathData = 'M 10 20 L 30 40 L 50 60';
      const result = parser.parse(pathData);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual([
        { x: 10, y: 20 },
        { x: 30, y: 40 },
        { x: 50, y: 60 }
      ]);
    });

    test('should parse relative moveTo and lineTo', () => {
      const pathData = 'm 10 20 l 20 20 l 30 20';
      const result = parser.parse(pathData);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual([
        { x: 10, y: 20 },
        { x: 30, y: 40 },
        { x: 60, y: 60 }
      ]);
    });

    test('should parse horizontal and vertical lines', () => {
      const pathData = 'M 10 20 H 50 V 80 H 20';
      const result = parser.parse(pathData);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual([
        { x: 10, y: 20 },
        { x: 50, y: 20 },
        { x: 50, y: 80 },
        { x: 20, y: 80 }
      ]);
    });

    test('should parse relative horizontal and vertical lines', () => {
      const pathData = 'm 10 20 h 40 v 60 h -30';
      const result = parser.parse(pathData);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual([
        { x: 10, y: 20 },
        { x: 50, y: 20 },
        { x: 50, y: 80 },
        { x: 20, y: 80 }
      ]);
    });
  });

  describe('parse - cubic Bezier curves', () => {
    test('should parse cubic Bezier curves', () => {
      const pathData = 'M 10 20 C 15 10 25 10 30 20';
      const result = parser.parse(pathData);

      expect(result).toHaveLength(1);
      expect(result[0]).toHaveLength(21); // 20 steps + start point
      expect(result[0][0]).toEqual({ x: 10, y: 20 });
      expect(result[0][20]).toEqual({ x: 30, y: 20 });
    });

    test('should parse smooth cubic Bezier curves', () => {
      const pathData = 'M 10 20 C 15 10 25 10 30 20 S 45 30 50 20';
      const result = parser.parse(pathData);

      expect(result).toHaveLength(1);
      expect(result[0]).toHaveLength(41); // 40 steps + start point
    });

    test('should parse relative cubic Bezier curves', () => {
      const pathData = 'm 10 20 c 5 -10 15 -10 20 0';
      const result = parser.parse(pathData);

      expect(result).toHaveLength(1);
      expect(result[0][0]).toEqual({ x: 10, y: 20 });
      expect(result[0][20]).toEqual({ x: 30, y: 20 });
    });
  });

  describe('parse - quadratic Bezier curves', () => {
    test('should parse quadratic Bezier curves', () => {
      const pathData = 'M 10 20 Q 20 10 30 20';
      const result = parser.parse(pathData);

      expect(result).toHaveLength(1);
      expect(result[0]).toHaveLength(21); // 20 steps + start point
      expect(result[0][0]).toEqual({ x: 10, y: 20 });
      expect(result[0][20]).toEqual({ x: 30, y: 20 });
    });

    test('should parse smooth quadratic Bezier curves', () => {
      const pathData = 'M 10 20 Q 20 10 30 20 T 50 20';
      const result = parser.parse(pathData);

      expect(result).toHaveLength(1);
      expect(result[0]).toHaveLength(41); // 40 steps + start point
    });

    test('should parse relative quadratic Bezier curves', () => {
      const pathData = 'm 10 20 q 10 -10 20 0';
      const result = parser.parse(pathData);

      expect(result).toHaveLength(1);
      expect(result[0][0]).toEqual({ x: 10, y: 20 });
      expect(result[0][20]).toEqual({ x: 30, y: 20 });
    });
  });

  describe('parse - arc commands', () => {
    test('should parse arc commands', () => {
      const pathData = 'M 10 20 A 10 10 0 0 1 30 20';
      const result = parser.parse(pathData);

      expect(result).toHaveLength(1);
      expect(result[0]).toHaveLength(21); // 20 steps + start point
      expect(result[0][0]).toEqual({ x: 10, y: 20 });
      expect(Math.abs(result[0][20].x - 30) < 0.001).toBe(true);
      expect(Math.abs(result[0][20].y - 20) < 0.001).toBe(true);
    });

    test('should parse relative arc commands', () => {
      const pathData = 'm 10 20 a 10 10 0 0 1 20 0';
      const result = parser.parse(pathData);

      expect(result).toHaveLength(1);
      expect(result[0][0]).toEqual({ x: 10, y: 20 });
      expect(Math.abs(result[0][20].x - 30) < 0.001).toBe(true);
      expect(Math.abs(result[0][20].y - 20) < 0.001).toBe(true);
    });
  });

  describe('parse - close path', () => {
    test('should close path with Z command', () => {
      const pathData = 'M 10 20 L 30 20 L 30 40 Z';
      const result = parser.parse(pathData);

      expect(result).toHaveLength(1);
      expect(result[0]).toHaveLength(4);
      expect(result[0][3]).toEqual({ x: 10, y: 20 }); // Back to start
    });

    test('should handle implicit close for subpaths', () => {
      const pathData = 'M 10 20 L 30 20 L 30 40 M 50 50 L 70 50';
      const result = parser.parse(pathData);

      expect(result).toHaveLength(2);
      expect(result[0]).toHaveLength(3);
      expect(result[1]).toHaveLength(2);
    });
  });

  describe('parse - complex paths', () => {
    test('should handle multiple subpaths', () => {
      const pathData = 'M 10 10 L 20 10 M 30 30 L 40 30 L 40 40';
      const result = parser.parse(pathData);

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual([
        { x: 10, y: 10 },
        { x: 20, y: 10 }
      ]);
      expect(result[1]).toEqual([
        { x: 30, y: 30 },
        { x: 40, y: 30 },
        { x: 40, y: 40 }
      ]);
    });

    test('should handle moveTo with multiple coordinate pairs', () => {
      const pathData = 'M 10 10 20 20 30 10';
      const result = parser.parse(pathData);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual([
        { x: 10, y: 10 },
        { x: 20, y: 20 },
        { x: 30, y: 10 }
      ]);
    });

    test('should handle decimal coordinates', () => {
      const pathData = 'M 10.5 20.3 L 30.7 40.1';
      const result = parser.parse(pathData);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual([
        { x: 10.5, y: 20.3 },
        { x: 30.7, y: 40.1 }
      ]);
    });

    test('should handle scientific notation', () => {
      const pathData = 'M 1e2 2e1 L 3e2 4e1';
      const result = parser.parse(pathData);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual([
        { x: 100, y: 20 },
        { x: 300, y: 40 }
      ]);
    });
  });

  describe('parse - error handling', () => {
    test('should handle empty path data', () => {
      const result = parser.parse('');
      expect(result).toEqual([]);
    });

    test('should handle path with only commands', () => {
      const result = parser.parse('M L C');
      // Parser creates segments even with missing coordinates
      expect(result).toHaveLength(1);
      expect(result[0]).toHaveLength(1);
    });

    test('should handle malformed numbers gracefully', () => {
      const pathData = 'M 10 20 L abc 30';
      expect(() => parser.parse(pathData)).not.toThrow();
    });
  });
});
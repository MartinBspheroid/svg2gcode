import { SVGParser } from '../../src/parser/svgParser';

describe('SVGParser', () => {
  let parser: SVGParser;

  beforeEach(() => {
    parser = new SVGParser();
  });

  describe('viewBox extraction', () => {
    it('should extract viewBox from SVG', () => {
      const svg = '<svg viewBox="0 0 100 100"></svg>';
      const result = parser.parse(svg);

      expect(result.viewBox).toEqual({
        minX: 0,
        minY: 0,
        width: 100,
        height: 100
      });
    });

    it('should handle viewBox with offset', () => {
      const svg = '<svg viewBox="10 20 100 200"></svg>';
      const result = parser.parse(svg);

      expect(result.viewBox).toEqual({
        minX: 10,
        minY: 20,
        width: 100,
        height: 200
      });
    });

    it('should fallback to width/height when viewBox is missing', () => {
      const svg = '<svg width="150" height="200"></svg>';
      const result = parser.parse(svg);

      expect(result.viewBox).toEqual({
        minX: 0,
        minY: 0,
        width: 150,
        height: 200
      });
    });

    it('should use default dimensions when both are missing', () => {
      const svg = '<svg></svg>';
      const result = parser.parse(svg);

      expect(result.viewBox).toEqual({
        minX: 0,
        minY: 0,
        width: 100,
        height: 100
      });
    });
  });

  describe('path extraction', () => {
    it('should extract path elements', () => {
      const svg = '<svg viewBox="0 0 100 100"><path d="M 10 10 L 20 20"/></svg>';
      const result = parser.parse(svg);

      expect(result.paths.length).toBeGreaterThan(0);
      expect(result.paths[0].points.length).toBeGreaterThan(0);
    });

    it('should extract multiple paths', () => {
      const svg = `
        <svg viewBox="0 0 100 100">
          <path d="M 10 10 L 20 20"/>
          <path d="M 30 30 L 40 40"/>
        </svg>
      `;
      const result = parser.parse(svg);

      expect(result.paths.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('shape extraction', () => {
    it('should extract line elements', () => {
      const svg = '<svg viewBox="0 0 100 100"><line x1="10" y1="10" x2="20" y2="20"/></svg>';
      const result = parser.parse(svg);

      expect(result.paths.length).toBeGreaterThan(0);
      expect(result.paths[0].points.length).toBe(2);
      expect(result.paths[0].points[0]).toEqual({ x: 10, y: 10 });
      expect(result.paths[0].points[1]).toEqual({ x: 20, y: 20 });
    });

    it('should extract rectangle elements', () => {
      const svg = '<svg viewBox="0 0 100 100"><rect x="10" y="10" width="50" height="30"/></svg>';
      const result = parser.parse(svg);

      expect(result.paths.length).toBeGreaterThan(0);
      expect(result.paths[0].points.length).toBeGreaterThan(4); // Rectangle has 5 points (closed)
    });

    it('should extract circle elements', () => {
      const svg = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="20"/></svg>';
      const result = parser.parse(svg);

      expect(result.paths.length).toBeGreaterThan(0);
      expect(result.paths[0].points.length).toBeGreaterThan(10); // Circle is approximated with segments
    });

    it('should extract polyline elements', () => {
      const svg = '<svg viewBox="0 0 100 100"><polyline points="10,10 20,20 30,15"/></svg>';
      const result = parser.parse(svg);

      expect(result.paths.length).toBeGreaterThan(0);
      expect(result.paths[0].points.length).toBe(3);
    });

    it('should extract polygon elements', () => {
      const svg = '<svg viewBox="0 0 100 100"><polygon points="10,10 20,20 30,15"/></svg>';
      const result = parser.parse(svg);

      expect(result.paths.length).toBeGreaterThan(0);
      expect(result.paths[0].points.length).toBe(4); // Polygon is closed
    });
  });

  describe('complex SVG', () => {
    it('should parse complex SVG with multiple elements', () => {
      const svg = `
        <svg viewBox="0 0 100 100">
          <rect x="10" y="10" width="30" height="20"/>
          <circle cx="50" cy="50" r="10"/>
          <path d="M 70 70 L 80 80 L 90 70 Z"/>
        </svg>
      `;
      const result = parser.parse(svg);

      expect(result.paths.length).toBeGreaterThanOrEqual(3);
      expect(result.viewBox.width).toBe(100);
      expect(result.viewBox.height).toBe(100);
    });
  });
});

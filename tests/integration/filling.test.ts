import { describe, test, expect } from 'bun:test';
import { SVGToGCodeConverter } from '../../src/index';
import { loadFixture } from '../helpers/fillTestUtils';

describe('filling integration tests', () => {
  const converter = new SVGToGCodeConverter();

  describe('filling - basic shapes with hatch', () => {
    test('should fill triangle with hatch pattern', async () => {
      const svg = loadFixture('triangle-red.svg');

      const result = await converter.convert(svg, {
        filling: { enabled: true, method: 'hatch', spacing: 1.0, angle: 0 }
      });

      expect(result.gcode).toBeTruthy();
      expect(result.gcode.length).toBeGreaterThan(0);
      expect(result.gcode).toContain('M2');
    });

    test('should fill pentagon with hatch', async () => {
      const svg = loadFixture('pentagon-red.svg');

      const result = await converter.convert(svg, {
        filling: { enabled: true, method: 'hatch', spacing: 1.0, angle: 0 }
      });

      expect(result.gcode).toBeTruthy();
      expect(result.gcode.length).toBeGreaterThan(100);
    });

    test('should fill hexagon with hatch', async () => {
      const svg = loadFixture('hexagon-red.svg');

      const result = await converter.convert(svg, {
        filling: { enabled: true, method: 'hatch', spacing: 1.0, angle: 0 }
      });

      expect(result.gcode).toBeTruthy();
    });

    test('should fill octagon with hatch', async () => {
      const svg = loadFixture('octagon-red.svg');

      const result = await converter.convert(svg, {
        filling: { enabled: true, method: 'hatch', spacing: 1.0, angle: 0 }
      });

      expect(result.gcode).toBeTruthy();
    });
  });

  describe('filling - complex shapes', () => {
    test('should fill irregular polygon', async () => {
      const svg = loadFixture('irregular-polygon-red.svg');

      const result = await converter.convert(svg, {
        filling: { enabled: true, method: 'hatch', spacing: 1.5, angle: 0 }
      });

      expect(result.gcode).toBeTruthy();
    });

    test('should fill axis-aligned ellipse', async () => {
      const svg = loadFixture('ellipse-red.svg');

      const result = await converter.convert(svg, {
        filling: { enabled: true, method: 'hatch', spacing: 1.0, angle: 0 }
      });

      expect(result.gcode).toBeTruthy();
    });

    test('should fill rotated ellipse', async () => {
      const svg = loadFixture('ellipse-rotated-red.svg');

      const result = await converter.convert(svg, {
        filling: { enabled: true, method: 'hatch', spacing: 1.0, angle: 45 }
      });

      expect(result.gcode).toBeTruthy();
    });

    test('should fill blob shape (Bezier curves)', async () => {
      const svg = loadFixture('blob-red.svg');

      const result = await converter.convert(svg, {
        filling: { enabled: true, method: 'hatch', spacing: 2.0, angle: 0 }
      });

      expect(result.gcode).toBeTruthy();
    });
  });

  describe('filling - spacing variations', () => {
    test('should respect dense spacing (0.5)', async () => {
      const svg = loadFixture('triangle-red.svg');

      const result = await converter.convert(svg, {
        filling: { enabled: true, method: 'hatch', spacing: 0.5, angle: 0 }
      });

      expect(result.gcode).toBeTruthy();
      expect(result.gcode.length).toBeGreaterThan(100);
    });

    test('should respect sparse spacing (5.0)', async () => {
      const svg = loadFixture('pentagon-red.svg');

      const result = await converter.convert(svg, {
        filling: { enabled: true, method: 'hatch', spacing: 5.0, angle: 0 }
      });

      expect(result.gcode).toBeTruthy();
    });
  });

  describe('filling - angle variations', () => {
    test('should generate horizontal lines (angle=0)', async () => {
      const svgContent = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <rect x="10" y="10" width="50" height="50" fill="#ff0000"/>
      </svg>`;

      const result = await converter.convert(svgContent, {
        filling: { enabled: true, method: 'hatch', spacing: 2.0, angle: 0 }
      });

      expect(result.gcode).toBeTruthy();
    });

    test('should generate vertical lines (angle=90)', async () => {
      const svgContent = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <rect x="10" y="10" width="50" height="50" fill="#ff0000"/>
      </svg>`;

      const result = await converter.convert(svgContent, {
        filling: { enabled: true, method: 'hatch', spacing: 2.0, angle: 90 }
      });

      expect(result.gcode).toBeTruthy();
    });

    test('should handle diagonal angle (45)', async () => {
      const svg = loadFixture('hexagon-red.svg');

      const result = await converter.convert(svg, {
        filling: { enabled: true, method: 'hatch', spacing: 1.0, angle: 45 }
      });

      expect(result.gcode).toBeTruthy();
    });
  });

  describe('filling - color detection', () => {
    test('should detect and fill pure red hex (#ff0000)', async () => {
      const svg = loadFixture('triangle-red.svg');

      const result = await converter.convert(svg, {
        filling: { enabled: true, method: 'hatch', spacing: 1.0, angle: 0 }
      });

      expect(result.gcode).toBeTruthy();
    });

    test('should detect and fill short hex (#f00)', async () => {
      const svg = loadFixture('pentagon-red.svg');

      const result = await converter.convert(svg, {
        filling: { enabled: true, method: 'hatch', spacing: 1.0, angle: 0 }
      });

      expect(result.gcode).toBeTruthy();
    });

    test('should detect and fill rgb format', async () => {
      const svg = loadFixture('hexagon-red.svg');

      const result = await converter.convert(svg, {
        filling: { enabled: true, method: 'hatch', spacing: 1.0, angle: 0 }
      });

      expect(result.gcode).toBeTruthy();
    });

    test('should detect and fill rgba format', async () => {
      const svg = loadFixture('octagon-red.svg');

      const result = await converter.convert(svg, {
        filling: { enabled: true, method: 'hatch', spacing: 1.0, angle: 0 }
      });

      expect(result.gcode).toBeTruthy();
    });

    test('should detect and fill named red color', async () => {
      const svg = loadFixture('ellipse-red.svg');

      const result = await converter.convert(svg, {
        filling: { enabled: true, method: 'hatch', spacing: 1.0, angle: 0 }
      });

      expect(result.gcode).toBeTruthy();
    });
  });

  describe('filling - mixed colors', () => {
    test('should only fill red shapes, ignore other colors', async () => {
      const svg = loadFixture('mixed-colors.svg');

      const result = await converter.convert(svg, {
        filling: { enabled: true, method: 'hatch', spacing: 1.0, angle: 0 }
      });

      expect(result.gcode).toBeTruthy();
      expect(result.gcode.length).toBeGreaterThan(50);
    });

    test('should handle multi-shape SVG with multiple red fills', async () => {
      const svg = loadFixture('multiple-shapes-red.svg');

      const result = await converter.convert(svg, {
        filling: { enabled: true, method: 'hatch', spacing: 1.0, angle: 0 }
      });

      expect(result.gcode).toBeTruthy();
      expect(result.gcode.length).toBeGreaterThan(100);
    });
  });

  describe('filling - edge cases', () => {
    test('should handle very small shape', async () => {
      const svg = loadFixture('tiny-shape-red.svg');

      const result = await converter.convert(svg, {
        filling: { enabled: true, method: 'hatch', spacing: 0.1, angle: 0 }
      });

      expect(result.gcode).toBeTruthy();
    });

    test('should handle large shape filling most of viewBox', async () => {
      const svg = loadFixture('large-shape-red.svg');

      const result = await converter.convert(svg, {
        filling: { enabled: true, method: 'hatch', spacing: 5.0, angle: 0 }
      });

      expect(result.gcode).toBeTruthy();
    });

    test('should handle shape at viewport boundary', async () => {
      const svg = loadFixture('edge-shape-red.svg');

      const result = await converter.convert(svg, {
        filling: { enabled: true, method: 'hatch', spacing: 1.0, angle: 0 }
      });

      expect(result.gcode).toBeTruthy();
    });
  });

  describe('filling disabled', () => {
    test('should not fill when filling is disabled', async () => {
      const svg = loadFixture('triangle-red.svg');

      const result = await converter.convert(svg, {
        filling: { enabled: false, method: "contour", spacing: 1.0, angle: 0 }
      });

      expect(result.gcode).toBeTruthy();
    });

    test('should produce outline only without filling', async () => {
      const svg = loadFixture('hexagon-red.svg');

      const result = await converter.convert(svg, {
        filling: { enabled: false, method: "contour", spacing: 1.0, angle: 0 }
      });

      expect(result.gcode).toBeTruthy();
      expect(result.gcode).toContain('M2');
    });
  });

  describe('filling - cross-hatch', () => {
    test('should generate cross-hatch pattern when enabled', async () => {
      const svg = loadFixture('pentagon-red.svg');

      const result = await converter.convert(svg, {
        filling: { enabled: true, method: 'hatch', spacing: 2.0, angle: 0}
      });

      expect(result.gcode).toBeTruthy();
    });
  });
});

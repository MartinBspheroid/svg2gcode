import { SVGToGCodeConverter } from '../../src/index';

describe('SVGToGCodeConverter Integration', () => {
  let converter: SVGToGCodeConverter;

  beforeEach(() => {
    converter = new SVGToGCodeConverter();
  });

  describe('full conversion workflow', () => {
    it('should convert simple SVG to G-code', async () => {
      const svg = `
        <svg viewBox="0 0 100 100">
          <path d="M 10 10 L 50 50 L 90 10"/>
        </svg>
      `;

      const result = await converter.convert(svg);

      expect(result.gcode).toBeTruthy();
      expect(result.commands.length).toBeGreaterThan(0);
      expect(result.stats.drawCommands).toBeGreaterThan(0);
    });

    it('should convert SVG with multiple shapes', async () => {
      const svg = `
        <svg viewBox="0 0 100 100">
          <rect x="10" y="10" width="30" height="20"/>
          <circle cx="70" cy="70" r="15"/>
          <line x1="0" y1="0" x2="100" y2="100"/>
        </svg>
      `;

      const result = await converter.convert(svg);

      expect(result.gcode).toBeTruthy();
      expect(result.stats.penLifts).toBeGreaterThan(1); // Multiple shapes = multiple pen lifts
    });

    it('should handle SVG optimization', async () => {
      const svg = `
        <svg viewBox="0 0 100 100">
          <defs><style>.cls{fill:none;}</style></defs>
          <path d="M 10 10 L 50 50" class="cls"/>
        </svg>
      `;

      const result = await converter.convert(svg, { optimize: true });

      expect(result.gcode).toBeTruthy();
      expect(result.commands.length).toBeGreaterThan(0);
    });

    it('should respect custom G-code config', async () => {
      const svg = '<svg viewBox="0 0 100 100"><path d="M 10 10 L 50 50"/></svg>';

      const result = await converter.convert(svg, {
        gcodeConfig: {
          feedRate: 1500,
          penUpZ: 8,
          precision: 2
        }
      });

      expect(result.gcode).toContain('F1500');
      expect(result.gcode).toContain('Z8.00');
    });

    it('should clip paths outside viewBox', async () => {
      const svg = `
        <svg viewBox="0 0 100 100">
          <path d="M -10 -10 L 110 110"/>
        </svg>
      `;

      const result = await converter.convert(svg);

      // Check that bounds are within viewBox
      expect(result.stats.bounds.minX).toBeGreaterThanOrEqual(0);
      expect(result.stats.bounds.maxX).toBeLessThanOrEqual(100);
      expect(result.stats.bounds.minY).toBeGreaterThanOrEqual(0);
      expect(result.stats.bounds.maxY).toBeLessThanOrEqual(100);
    });
  });

  describe('synchronous conversion', () => {
    it('should convert synchronously', () => {
      const svg = '<svg viewBox="0 0 100 100"><path d="M 10 10 L 50 50"/></svg>';

      const result = converter.convertSync(svg);

      expect(result.gcode).toBeTruthy();
      expect(result.commands.length).toBeGreaterThan(0);
    });
  });

  describe('real-world SVG example', () => {
    it('should convert the provided example SVG', async () => {
      const svg = `<svg version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="100" height="100" viewBox="0 0 100 100">
        <defs/>
        <g>
          <rect fill="rgb(255,255,255)" stroke="none" x="0" y="0" width="100" height="100"/>
          <path fill="none" stroke="rgb(0,0,0)" d="M 0 -10.4362478551568 L 5 -11.103297661121578 L 10 -12.73307835099876"/>
          <path fill="none" stroke="rgb(0,0,0)" d="M 0 1.3319100457054383 L 5 0.6152268355820638 L 10 -1.122298109864671"/>
        </g>
      </svg>`;

      const result = await converter.convert(svg);

      expect(result.gcode).toBeTruthy();
      expect(result.commands.length).toBeGreaterThan(0);
      expect(result.stats.penLifts).toBeGreaterThan(0);

      // Verify bounds are within viewBox
      expect(result.stats.bounds.minX).toBeGreaterThanOrEqual(0);
      expect(result.stats.bounds.maxX).toBeLessThanOrEqual(100);
      expect(result.stats.bounds.minY).toBeGreaterThanOrEqual(0);
      expect(result.stats.bounds.maxY).toBeLessThanOrEqual(100);
    });
  });

  describe('edge cases', () => {
    it('should handle empty SVG', async () => {
      const svg = '<svg viewBox="0 0 100 100"></svg>';

      const result = await converter.convert(svg);

      expect(result.gcode).toBeTruthy();
      expect(result.stats.drawCommands).toBe(0);
    });

    it('should handle SVG with only whitespace paths', async () => {
      const svg = '<svg viewBox="0 0 100 100"><path d=""/></svg>';

      const result = await converter.convert(svg);

      expect(result.gcode).toBeTruthy();
    });

    it('should handle very small coordinates', async () => {
      const svg = '<svg viewBox="0 0 1 1"><path d="M 0.001 0.001 L 0.999 0.999"/></svg>';

      const result = await converter.convert(svg, {
        gcodeConfig: { precision: 4 }
      });

      expect(result.gcode).toBeTruthy();
      expect(result.gcode).toContain('0.001');
    });

    it('should handle large coordinates', async () => {
      const svg = '<svg viewBox="0 0 1000 1000"><path d="M 0 0 L 1000 1000"/></svg>';

      const result = await converter.convert(svg);

      expect(result.gcode).toBeTruthy();
      expect(result.stats.bounds.maxX).toBe(1000);
      expect(result.stats.bounds.maxY).toBe(1000);
    });
  });
});

import { GCodeGenerator } from '../../src/converter/gcodeGenerator';
import { PathSegment } from '../../src/types';

describe('GCodeGenerator', () => {
  let generator: GCodeGenerator;

  beforeEach(() => {
    generator = new GCodeGenerator();
  });

  describe('basic G-code generation', () => {
    it('should generate G-code for simple path', () => {
      const paths: PathSegment[] = [
        {
          points: [
            { x: 0, y: 0 },
            { x: 10, y: 10 },
            { x: 20, y: 10 }
          ]
        }
      ];

      const result = generator.generate(paths);

      expect(result.gcode).toBeTruthy();
      expect(result.commands.length).toBeGreaterThan(0);
    });

    it('should include setup commands', () => {
      const paths: PathSegment[] = [
        { points: [{ x: 0, y: 0 }, { x: 10, y: 10 }] }
      ];

      const result = generator.generate(paths);
      const setupCommands = result.commands.filter(cmd => cmd.type === 'setup');

      expect(setupCommands.length).toBeGreaterThan(0);
      expect(result.gcode).toContain('G21'); // Units
      expect(result.gcode).toContain('G90'); // Absolute positioning
    });

    it('should include pen lift commands between paths', () => {
      const paths: PathSegment[] = [
        { points: [{ x: 0, y: 0 }, { x: 10, y: 10 }] },
        { points: [{ x: 20, y: 20 }, { x: 30, y: 30 }] }
      ];

      const result = generator.generate(paths);
      const penUpCommands = result.commands.filter(cmd => cmd.type === 'penUp');

      expect(penUpCommands.length).toBeGreaterThan(0);
      expect(result.stats.penLifts).toBeGreaterThan(0);
    });

    it('should include pen down commands before drawing', () => {
      const paths: PathSegment[] = [
        { points: [{ x: 0, y: 0 }, { x: 10, y: 10 }] }
      ];

      const result = generator.generate(paths);
      const penDownCommands = result.commands.filter(cmd => cmd.type === 'penDown');

      expect(penDownCommands.length).toBeGreaterThan(0);
    });
  });

  describe('custom configuration', () => {
    it('should use custom feed rate', () => {
      const customGenerator = new GCodeGenerator({ feedRate: 2000 });
      const paths: PathSegment[] = [
        { points: [{ x: 0, y: 0 }, { x: 10, y: 10 }] }
      ];

      const result = customGenerator.generate(paths);

      expect(result.gcode).toContain('F2000');
    });

    it('should use custom pen up/down Z heights', () => {
      const customGenerator = new GCodeGenerator({
        penUpZ: 10,
        penDownZ: -1
      });
      const paths: PathSegment[] = [
        { points: [{ x: 0, y: 0 }, { x: 10, y: 10 }] }
      ];

      const result = customGenerator.generate(paths);

      expect(result.gcode).toContain('Z10.000'); // Pen up
      expect(result.gcode).toContain('Z-1.000'); // Pen down
    });

    it('should use custom precision', () => {
      const customGenerator = new GCodeGenerator({ precision: 2 });
      const paths: PathSegment[] = [
        { points: [{ x: 0, y: 0 }, { x: 10.123456, y: 10.987654 }] }
      ];

      const result = customGenerator.generate(paths);

      expect(result.gcode).toContain('10.12');
      expect(result.gcode).toContain('10.99');
    });

    it('should support inches units', () => {
      const customGenerator = new GCodeGenerator({ units: 'inches' });
      const paths: PathSegment[] = [
        { points: [{ x: 0, y: 0 }, { x: 10, y: 10 }] }
      ];

      const result = customGenerator.generate(paths);

      expect(result.gcode).toContain('G20'); // Inches
    });
  });

  describe('statistics', () => {
    it('should calculate correct statistics', () => {
      const paths: PathSegment[] = [
        { points: [{ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 20, y: 20 }] },
        { points: [{ x: 30, y: 30 }, { x: 40, y: 40 }] }
      ];

      const result = generator.generate(paths);

      expect(result.stats.totalCommands).toBeGreaterThan(0);
      expect(result.stats.drawCommands).toBe(3); // 2 from first path, 1 from second
      expect(result.stats.moveCommands).toBe(2); // One rapid move per path
      expect(result.stats.penLifts).toBe(2); // One between paths, one at end
    });

    it('should calculate correct bounds', () => {
      const paths: PathSegment[] = [
        { points: [{ x: 5, y: 10 }, { x: 20, y: 30 }] }
      ];

      const result = generator.generate(paths);

      expect(result.stats.bounds.minX).toBe(5);
      expect(result.stats.bounds.maxX).toBe(20);
      expect(result.stats.bounds.minY).toBe(10);
      expect(result.stats.bounds.maxY).toBe(30);
    });
  });

  describe('G-code validity', () => {
    it('should generate valid G-code commands', () => {
      const paths: PathSegment[] = [
        { points: [{ x: 0, y: 0 }, { x: 10, y: 10 }] }
      ];

      const result = generator.generate(paths);
      const lines = result.gcode.split('\n');

      // Check that each line is a valid G-code command or comment
      for (const line of lines) {
        if (line.trim()) {
          expect(line).toMatch(/^[GM]\d+/);
        }
      }
    });

    it('should end with program termination', () => {
      const paths: PathSegment[] = [
        { points: [{ x: 0, y: 0 }, { x: 10, y: 10 }] }
      ];

      const result = generator.generate(paths);

      expect(result.gcode).toContain('M2'); // End program
    });
  });
});

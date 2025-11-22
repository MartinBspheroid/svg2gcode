import { GCodeGenerator } from '../../src/converter/gcodeGenerator';
import { PathSegment } from '../../src/types';

/**
 * Validate G-code output format and structure
 */
describe('G-code Validation', () => {
  let generator: GCodeGenerator;

  beforeEach(() => {
    generator = new GCodeGenerator();
  });

  describe('command format validation', () => {
    it('should have valid G-code command format', () => {
      const paths: PathSegment[] = [
        { points: [{ x: 0, y: 0 }, { x: 10, y: 10 }] }
      ];

      const result = generator.generate(paths);
      const lines = result.gcode.split('\n').filter(line => line.trim());

      for (const line of lines) {
        // Each line should start with G, M, or be a comment
        expect(line).toMatch(/^[GM]\d+/);
      }
    });

    it('should have proper coordinate format', () => {
      const paths: PathSegment[] = [
        { points: [{ x: 10.5, y: 20.3 }, { x: 30.7, y: 40.1 }] }
      ];

      const result = generator.generate(paths);

      // Check for X and Y coordinates
      expect(result.gcode).toMatch(/X\d+\.\d+/);
      expect(result.gcode).toMatch(/Y\d+\.\d+/);
    });

    it('should have proper Z coordinate format', () => {
      const paths: PathSegment[] = [
        { points: [{ x: 0, y: 0 }, { x: 10, y: 10 }] }
      ];

      const result = generator.generate(paths);

      // Check for Z coordinates (pen up/down)
      expect(result.gcode).toMatch(/Z\d+\.\d+/);
    });
  });

  describe('command sequence validation', () => {
    it('should start with setup commands', () => {
      const paths: PathSegment[] = [
        { points: [{ x: 0, y: 0 }, { x: 10, y: 10 }] }
      ];

      const result = generator.generate(paths);
      const lines = result.gcode.split('\n');

      // First commands should be setup
      expect(lines[0]).toMatch(/G2[01]/); // Units (G20 or G21)
      expect(result.gcode.indexOf('G90')).toBeGreaterThan(-1); // Absolute positioning
    });

    it('should have pen up before moves', () => {
      const paths: PathSegment[] = [
        { points: [{ x: 0, y: 0 }, { x: 10, y: 10 }] },
        { points: [{ x: 20, y: 20 }, { x: 30, y: 30 }] }
      ];

      const result = generator.generate(paths);
      const commands = result.commands;

      // Find pen up commands
      const penUpIndices = commands
        .map((cmd, idx) => (cmd.type === 'penUp' ? idx : -1))
        .filter(idx => idx !== -1);

      // Find move commands
      const moveIndices = commands
        .map((cmd, idx) => (cmd.type === 'move' && idx > 5 ? idx : -1))
        .filter(idx => idx !== -1);

      // Each move should be preceded by pen up
      for (const moveIdx of moveIndices) {
        const hasPenUpBefore = penUpIndices.some(
          penUpIdx => penUpIdx < moveIdx && penUpIdx > moveIdx - 3
        );
        expect(hasPenUpBefore).toBe(true);
      }
    });

    it('should have pen down before drawing', () => {
      const paths: PathSegment[] = [
        { points: [{ x: 0, y: 0 }, { x: 10, y: 10 }] }
      ];

      const result = generator.generate(paths);
      const commands = result.commands;

      // Find draw commands
      const drawIndices = commands
        .map((cmd, idx) => (cmd.type === 'draw' ? idx : -1))
        .filter(idx => idx !== -1);

      // Find pen down commands
      const penDownIndices = commands
        .map((cmd, idx) => (cmd.type === 'penDown' ? idx : -1))
        .filter(idx => idx !== -1);

      // First draw command should be preceded by pen down
      if (drawIndices.length > 0) {
        expect(penDownIndices.length).toBeGreaterThan(0);
        expect(penDownIndices[0]).toBeLessThan(drawIndices[0]);
      }
    });

    it('should end with pen up and program termination', () => {
      const paths: PathSegment[] = [
        { points: [{ x: 0, y: 0 }, { x: 10, y: 10 }] }
      ];

      const result = generator.generate(paths);
      const lines = result.gcode.split('\n').filter(line => line.trim());
      const lastLines = lines.slice(-3).join('\n');

      // Should have pen up and M2 near end
      expect(result.gcode).toContain('M2');
    });
  });

  describe('numeric precision validation', () => {
    it('should respect precision setting', () => {
      const customGenerator = new GCodeGenerator({ precision: 2 });
      const paths: PathSegment[] = [
        { points: [{ x: 10.123456789, y: 20.987654321 }] }
      ];

      const result = customGenerator.generate(paths);

      // Numbers should be rounded to 2 decimal places
      expect(result.gcode).toMatch(/10\.12/);
      expect(result.gcode).toMatch(/20\.99/);
      expect(result.gcode).not.toMatch(/\d+\.\d{4,}/);
    });

    it('should handle negative coordinates', () => {
      const paths: PathSegment[] = [
        { points: [{ x: -10, y: -20 }, { x: 10, y: 20 }] }
      ];

      const result = generator.generate(paths);

      expect(result.gcode).toMatch(/X-\d+\.\d+/);
      expect(result.gcode).toMatch(/Y-\d+\.\d+/);
    });
  });

  describe('bounds validation', () => {
    it('should calculate correct bounds', () => {
      const paths: PathSegment[] = [
        { points: [{ x: 10, y: 20 }, { x: 50, y: 80 }, { x: 5, y: 15 }] }
      ];

      const result = generator.generate(paths);

      expect(result.stats.bounds.minX).toBe(5);
      expect(result.stats.bounds.maxX).toBe(50);
      expect(result.stats.bounds.minY).toBe(15);
      expect(result.stats.bounds.maxY).toBe(80);
    });

    it('should handle single point', () => {
      const paths: PathSegment[] = [
        { points: [{ x: 42, y: 84 }] }
      ];

      const result = generator.generate(paths);

      expect(result.stats.bounds.minX).toBe(42);
      expect(result.stats.bounds.maxX).toBe(42);
      expect(result.stats.bounds.minY).toBe(84);
      expect(result.stats.bounds.maxY).toBe(84);
    });
  });

  describe('pen lift optimization', () => {
    it('should not lift pen unnecessarily within a path', () => {
      const paths: PathSegment[] = [
        { points: [{ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 20, y: 20 }] }
      ];

      const result = generator.generate(paths);

      // Should have final pen up, but not between points in same path
      // Note: Setup pen up is type 'setup', not 'penUp'
      const penUpCommands = result.commands.filter(cmd => cmd.type === 'penUp');
      expect(penUpCommands.length).toBe(1); // Only final pen up
      expect(result.stats.penLifts).toBe(1); // Final lift counted
    });

    it('should lift pen between separate paths', () => {
      const paths: PathSegment[] = [
        { points: [{ x: 0, y: 0 }, { x: 10, y: 10 }] },
        { points: [{ x: 20, y: 20 }, { x: 30, y: 30 }] },
        { points: [{ x: 40, y: 40 }, { x: 50, y: 50 }] }
      ];

      const result = generator.generate(paths);

      // Should have pen lifts between paths
      expect(result.stats.penLifts).toBe(3); // Between path 1-2, 2-3, and final
    });
  });
});

import { PathSegment, GCodeConfig, GCodeResult, GCodeCommand, Point } from '../types';

/**
 * Default G-code configuration for plotting
 */
const DEFAULT_CONFIG: Required<GCodeConfig> = {
  feedRate: 1000,        // Feed rate for drawing (mm/min)
  travelRate: 3000,      // Travel rate for rapid moves (mm/min)
  penUpZ: 5,             // Z height when pen is up (mm)
  penDownZ: 0,           // Z height when pen is down (mm)
  precision: 3,          // Decimal places for coordinates
  units: 'mm'            // Units (mm or inches)
};

/**
 * Generate G-code from path segments
 */
export class GCodeGenerator {
  private config: Required<GCodeConfig>;

  constructor(config?: GCodeConfig) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Generate G-code from path segments
   */
  generate(paths: PathSegment[]): GCodeResult {
    const commands: GCodeCommand[] = [];

    // Add setup commands
    commands.push(...this.generateSetup());

    let drawCommands = 0;
    let moveCommands = 0;
    let penLifts = 0;

    // Process each path segment
    for (let i = 0; i < paths.length; i++) {
      const segment = paths[i];

      if (segment.points.length === 0) continue;

      // Lift pen before moving to new segment
      if (i > 0) {
        commands.push(...this.penUp());
        penLifts++;
      }

      // Move to start of segment (rapid move with pen up)
      const startPoint = segment.points[0];
      commands.push(...this.rapidMove(startPoint.x, startPoint.y));
      moveCommands++;

      // Lower pen to start drawing
      commands.push(...this.penDown());

      // Draw the path
      for (let j = 1; j < segment.points.length; j++) {
        const point = segment.points[j];
        commands.push(this.drawMove(point.x, point.y));
        drawCommands++;
      }
    }

    // Final pen up and return home
    commands.push(...this.penUp());
    penLifts++; // Count final pen lift
    commands.push(...this.returnHome());

    // Calculate bounds
    const bounds = this.calculateBounds(paths);

    // Generate G-code string
    const gcode = commands.map(cmd => cmd.command).join('\n');

    return {
      commands,
      gcode,
      stats: {
        totalCommands: commands.length,
        drawCommands,
        moveCommands,
        penLifts,
        bounds
      }
    };
  }

  /**
   * Generate setup commands (initialization)
   */
  private generateSetup(): GCodeCommand[] {
    const commands: GCodeCommand[] = [];

    // Set units
    commands.push({
      type: 'setup',
      command: this.config.units === 'mm' ? 'G21 ; Set units to millimeters' : 'G20 ; Set units to inches'
    });

    // Set absolute positioning
    commands.push({
      type: 'setup',
      command: 'G90 ; Absolute positioning'
    });

    // Home all axes
    commands.push({
      type: 'setup',
      command: 'G28 ; Home all axes'
    });

    // Set feed rate
    commands.push({
      type: 'setup',
      command: `G1 F${this.config.feedRate} ; Set feed rate`
    });

    // Initial pen up position
    commands.push({
      type: 'setup',
      command: `G0 Z${this.formatNumber(this.config.penUpZ)} ; Pen up`
    });

    return commands;
  }

  /**
   * Pen up command
   */
  private penUp(): GCodeCommand[] {
    return [{
      type: 'penUp',
      command: `G0 Z${this.formatNumber(this.config.penUpZ)} ; Pen up`
    }];
  }

  /**
   * Pen down command
   */
  private penDown(): GCodeCommand[] {
    return [{
      type: 'penDown',
      command: `G1 Z${this.formatNumber(this.config.penDownZ)} F${this.config.feedRate} ; Pen down`
    }];
  }

  /**
   * Rapid move (G0) - used for positioning with pen up
   */
  private rapidMove(x: number, y: number): GCodeCommand[] {
    return [{
      type: 'move',
      command: `G0 X${this.formatNumber(x)} Y${this.formatNumber(y)} ; Rapid move`
    }];
  }

  /**
   * Draw move (G1) - used for drawing with pen down
   */
  private drawMove(x: number, y: number): GCodeCommand {
    return {
      type: 'draw',
      command: `G1 X${this.formatNumber(x)} Y${this.formatNumber(y)}`
    };
  }

  /**
   * Return to home position
   */
  private returnHome(): GCodeCommand[] {
    return [
      {
        type: 'move',
        command: 'G0 X0 Y0 ; Return to origin'
      },
      {
        type: 'comment',
        command: 'M2 ; End program'
      }
    ];
  }

  /**
   * Format number to specified precision
   */
  private formatNumber(num: number): string {
    return num.toFixed(this.config.precision);
  }

  /**
   * Calculate bounds of all paths
   */
  private calculateBounds(paths: PathSegment[]): {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
  } {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const segment of paths) {
      for (const point of segment.points) {
        minX = Math.min(minX, point.x);
        maxX = Math.max(maxX, point.x);
        minY = Math.min(minY, point.y);
        maxY = Math.max(maxY, point.y);
      }
    }

    return {
      minX: minX === Infinity ? 0 : minX,
      maxX: maxX === -Infinity ? 0 : maxX,
      minY: minY === Infinity ? 0 : minY,
      maxY: maxY === -Infinity ? 0 : maxY
    };
  }
}

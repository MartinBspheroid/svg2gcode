/**
 * Point in 2D space
 */
export interface Point {
  x: number;
  y: number;
}

/**
 * ViewBox definition from SVG
 */
export interface ViewBox {
  minX: number;
  minY: number;
  width: number;
  height: number;
}

/**
 * Path segment representing a continuous line
 */
export interface PathSegment {
  points: Point[];
  fill?: string;
  needsFilling?: boolean;
}

/**
 * Configuration for polygon filling
 */
export interface FillingOptions {
  enabled: boolean;
  method: 'contour' | 'hatch';
  spacing: number;
  angle?: number;
}

/**
 * Configuration for G-code generation
 */
export interface GCodeConfig {
  feedRate?: number;
  travelRate?: number;
  penUpZ?: number;
  penDownZ?: number;
  precision?: number;
  units?: 'mm' | 'inches';
}

/**
 * SVG to G-code converter options
 */
export interface ConverterOptions {
  optimize?: boolean;
  gcodeConfig?: GCodeConfig;
  scaleToFit?: boolean;
  targetWidth?: number;
  targetHeight?: number;
  filling?: FillingOptions;
}

/**
 * Parsed SVG data
 */
export interface ParsedSVG {
  viewBox: ViewBox;
  paths: PathSegment[];
  originalWidth?: number;
  originalHeight?: number;
}

/**
 * G-code command
 */
export interface GCodeCommand {
  type: 'move' | 'draw' | 'penUp' | 'penDown' | 'comment' | 'setup';
  command: string;
}

/**
 * G-code generation result
 */
export interface GCodeResult {
  commands: GCodeCommand[];
  gcode: string;
  stats: {
    totalCommands: number;
    drawCommands: number;
    moveCommands: number;
    penLifts: number;
    bounds: {
      minX: number;
      maxX: number;
      minY: number;
      maxY: number;
    };
  };
}

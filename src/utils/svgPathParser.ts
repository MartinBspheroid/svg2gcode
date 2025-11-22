import { Point } from '../types';

/**
 * Parse SVG path data into points
 * Supports M, L, H, V, C, S, Q, T, A, Z commands (both absolute and relative)
 */
export class SVGPathParser {
  private currentX = 0;
  private currentY = 0;
  private startX = 0;
  private startY = 0;
  private lastControlX = 0;
  private lastControlY = 0;
  private lastCommand = '';

  /**
   * Parse SVG path data string into array of points
   */
  parse(pathData: string): Point[][] {
    // Reset state for each path
    this.currentX = 0;
    this.currentY = 0;
    this.startX = 0;
    this.startY = 0;
    this.lastControlX = 0;
    this.lastControlY = 0;
    this.lastCommand = '';

    const segments: Point[][] = [];
    let currentSegment: Point[] = [];

    const commands = this.tokenizePath(pathData);

    for (const { command, args } of commands) {
      const isRelative = command === command.toLowerCase();
      const upperCommand = command.toUpperCase();

      switch (upperCommand) {
        case 'M': // MoveTo
          if (currentSegment.length > 0) {
            segments.push(currentSegment);
            currentSegment = [];
          }
          this.moveTo(args[0], args[1], isRelative);
          currentSegment.push({ x: this.currentX, y: this.currentY });
          // Additional coordinate pairs are treated as lineTo
          for (let i = 2; i < args.length; i += 2) {
            this.lineTo(args[i], args[i + 1], isRelative);
            currentSegment.push({ x: this.currentX, y: this.currentY });
          }
          break;

        case 'L': // LineTo
          for (let i = 0; i < args.length; i += 2) {
            this.lineTo(args[i], args[i + 1], isRelative);
            currentSegment.push({ x: this.currentX, y: this.currentY });
          }
          break;

        case 'H': // Horizontal line
          for (const x of args) {
            this.lineTo(x, isRelative ? 0 : this.currentY, isRelative);
            currentSegment.push({ x: this.currentX, y: this.currentY });
          }
          break;

        case 'V': // Vertical line
          for (const y of args) {
            this.lineTo(isRelative ? 0 : this.currentX, y, isRelative);
            currentSegment.push({ x: this.currentX, y: this.currentY });
          }
          break;

        case 'C': // Cubic Bezier
          for (let i = 0; i < args.length; i += 6) {
            const points = this.cubicBezier(
              args[i], args[i + 1],
              args[i + 2], args[i + 3],
              args[i + 4], args[i + 5],
              isRelative
            );
            currentSegment.push(...points);
          }
          break;

        case 'S': // Smooth cubic Bezier
          for (let i = 0; i < args.length; i += 4) {
            const points = this.smoothCubicBezier(
              args[i], args[i + 1],
              args[i + 2], args[i + 3],
              isRelative
            );
            currentSegment.push(...points);
          }
          break;

        case 'Q': // Quadratic Bezier
          for (let i = 0; i < args.length; i += 4) {
            const points = this.quadraticBezier(
              args[i], args[i + 1],
              args[i + 2], args[i + 3],
              isRelative
            );
            currentSegment.push(...points);
          }
          break;

        case 'T': // Smooth quadratic Bezier
          for (let i = 0; i < args.length; i += 2) {
            const points = this.smoothQuadraticBezier(
              args[i], args[i + 1],
              isRelative
            );
            currentSegment.push(...points);
          }
          break;

        case 'A': // Arc
          for (let i = 0; i < args.length; i += 7) {
            const points = this.arc(
              args[i], args[i + 1], args[i + 2],
              args[i + 3], args[i + 4],
              args[i + 5], args[i + 6],
              isRelative
            );
            currentSegment.push(...points);
          }
          break;

        case 'Z': // Close path
          if (currentSegment.length > 0 &&
              (this.currentX !== this.startX || this.currentY !== this.startY)) {
            currentSegment.push({ x: this.startX, y: this.startY });
            this.currentX = this.startX;
            this.currentY = this.startY;
          }
          break;
      }

      this.lastCommand = upperCommand;
    }

    if (currentSegment.length > 0) {
      segments.push(currentSegment);
    }

    return segments;
  }

  private tokenizePath(pathData: string): Array<{ command: string; args: number[] }> {
    const tokens: Array<{ command: string; args: number[] }> = [];
    const commandRegex = /([MmLlHhVvCcSsQqTtAaZz])|(-?\d*\.?\d+(?:[eE][-+]?\d+)?)/g;

    let currentCommand = '';
    let currentArgs: number[] = [];
    let match;

    while ((match = commandRegex.exec(pathData)) !== null) {
      if (match[1]) {
        // It's a command
        if (currentCommand) {
          tokens.push({ command: currentCommand, args: currentArgs });
        }
        currentCommand = match[1];
        currentArgs = [];
      } else if (match[2]) {
        // It's a number
        currentArgs.push(parseFloat(match[2]));
      }
    }

    if (currentCommand) {
      tokens.push({ command: currentCommand, args: currentArgs });
    }

    return tokens;
  }

  private moveTo(x: number, y: number, relative: boolean): void {
    if (relative) {
      this.currentX += x;
      this.currentY += y;
    } else {
      this.currentX = x;
      this.currentY = y;
    }
    this.startX = this.currentX;
    this.startY = this.currentY;
  }

  private lineTo(x: number, y: number, relative: boolean): void {
    if (relative) {
      this.currentX += x;
      this.currentY += y;
    } else {
      this.currentX = x;
      this.currentY = y;
    }
  }

  private cubicBezier(
    cp1x: number, cp1y: number,
    cp2x: number, cp2y: number,
    x: number, y: number,
    relative: boolean,
    steps = 20
  ): Point[] {
    const x0 = this.currentX;
    const y0 = this.currentY;

    if (relative) {
      cp1x += x0; cp1y += y0;
      cp2x += x0; cp2y += y0;
      x += x0; y += y0;
    }

    const points: Point[] = [];
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const mt = 1 - t;
      const mt2 = mt * mt;
      const mt3 = mt2 * mt;
      const t2 = t * t;
      const t3 = t2 * t;

      points.push({
        x: mt3 * x0 + 3 * mt2 * t * cp1x + 3 * mt * t2 * cp2x + t3 * x,
        y: mt3 * y0 + 3 * mt2 * t * cp1y + 3 * mt * t2 * cp2y + t3 * y
      });
    }

    this.lastControlX = relative ? cp2x : cp2x;
    this.lastControlY = relative ? cp2y : cp2y;
    this.currentX = x;
    this.currentY = y;

    return points;
  }

  private smoothCubicBezier(
    cp2x: number, cp2y: number,
    x: number, y: number,
    relative: boolean
  ): Point[] {
    let cp1x = this.currentX;
    let cp1y = this.currentY;

    if (this.lastCommand === 'C' || this.lastCommand === 'S') {
      cp1x = 2 * this.currentX - this.lastControlX;
      cp1y = 2 * this.currentY - this.lastControlY;
    }

    if (relative) {
      cp2x += this.currentX;
      cp2y += this.currentY;
      x += this.currentX;
      y += this.currentY;
    }

    return this.cubicBezier(
      cp1x, cp1y, cp2x, cp2y, x, y, false
    );
  }

  private quadraticBezier(
    cpx: number, cpy: number,
    x: number, y: number,
    relative: boolean,
    steps = 20
  ): Point[] {
    const x0 = this.currentX;
    const y0 = this.currentY;

    if (relative) {
      cpx += x0; cpy += y0;
      x += x0; y += y0;
    }

    const points: Point[] = [];
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const mt = 1 - t;

      points.push({
        x: mt * mt * x0 + 2 * mt * t * cpx + t * t * x,
        y: mt * mt * y0 + 2 * mt * t * cpy + t * t * y
      });
    }

    this.lastControlX = cpx;
    this.lastControlY = cpy;
    this.currentX = x;
    this.currentY = y;

    return points;
  }

  private smoothQuadraticBezier(
    x: number, y: number,
    relative: boolean
  ): Point[] {
    let cpx = this.currentX;
    let cpy = this.currentY;

    if (this.lastCommand === 'Q' || this.lastCommand === 'T') {
      cpx = 2 * this.currentX - this.lastControlX;
      cpy = 2 * this.currentY - this.lastControlY;
    }

    if (relative) {
      x += this.currentX;
      y += this.currentY;
    }

    return this.quadraticBezier(cpx, cpy, x, y, false);
  }

  private arc(
    rx: number, ry: number, rotation: number,
    largeArc: number, sweep: number,
    x: number, y: number,
    relative: boolean,
    steps = 20
  ): Point[] {
    const x0 = this.currentX;
    const y0 = this.currentY;

    if (relative) {
      x += x0;
      y += y0;
    }

    // Convert to center parameterization
    const phi = (rotation * Math.PI) / 180;
    const cosPhi = Math.cos(phi);
    const sinPhi = Math.sin(phi);

    const dx = (x0 - x) / 2;
    const dy = (y0 - y) / 2;

    const x1 = cosPhi * dx + sinPhi * dy;
    const y1 = -sinPhi * dx + cosPhi * dy;

    rx = Math.abs(rx);
    ry = Math.abs(ry);

    const lambda = (x1 * x1) / (rx * rx) + (y1 * y1) / (ry * ry);
    if (lambda > 1) {
      rx *= Math.sqrt(lambda);
      ry *= Math.sqrt(lambda);
    }

    const sign = largeArc !== sweep ? 1 : -1;
    const sq = Math.max(0,
      (rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1) /
      (rx * rx * y1 * y1 + ry * ry * x1 * x1)
    );
    const coef = sign * Math.sqrt(sq);

    const cx1 = coef * ((rx * y1) / ry);
    const cy1 = coef * (-(ry * x1) / rx);

    const cx = cosPhi * cx1 - sinPhi * cy1 + (x0 + x) / 2;
    const cy = sinPhi * cx1 + cosPhi * cy1 + (y0 + y) / 2;

    const theta1 = Math.atan2((y1 - cy1) / ry, (x1 - cx1) / rx);
    let dTheta = Math.atan2((-y1 - cy1) / ry, (-x1 - cx1) / rx) - theta1;

    if (sweep === 0 && dTheta > 0) {
      dTheta -= 2 * Math.PI;
    } else if (sweep === 1 && dTheta < 0) {
      dTheta += 2 * Math.PI;
    }

    const points: Point[] = [];
    for (let i = 1; i <= steps; i++) {
      const theta = theta1 + (dTheta * i) / steps;
      const cosTheta = Math.cos(theta);
      const sinTheta = Math.sin(theta);

      points.push({
        x: cosPhi * rx * cosTheta - sinPhi * ry * sinTheta + cx,
        y: sinPhi * rx * cosTheta + cosPhi * ry * sinTheta + cy
      });
    }

    this.currentX = x;
    this.currentY = y;

    return points;
  }
}

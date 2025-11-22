import { Point, ViewBox, PathSegment } from '../types';

/**
 * Clip and transform paths to fit within viewBox by trimming
 */
export class PathScaler {
  /**
   * Clip paths to viewBox bounds by trimming/cutting paths that extend outside
   */
  clipPaths(paths: PathSegment[], viewBox: ViewBox): PathSegment[] {
    // First normalize to origin
    const normalized = this.normalizeToOrigin(paths, viewBox);

    // Then clip to viewBox dimensions
    return this.clipToBounds(
      normalized,
      0,
      0,
      viewBox.width,
      viewBox.height
    );
  }

  /**
   * Normalize paths to start from origin (0,0)
   */
  private normalizeToOrigin(paths: PathSegment[], viewBox: ViewBox): PathSegment[] {
    return paths.map(segment => ({
      points: segment.points.map(point => ({
        x: point.x - viewBox.minX,
        y: point.y - viewBox.minY
      }))
    }));
  }

  /**
   * Clip path segments to bounds by trimming lines
   */
  private clipToBounds(
    paths: PathSegment[],
    minX: number,
    minY: number,
    maxX: number,
    maxY: number
  ): PathSegment[] {
    const clippedPaths: PathSegment[] = [];

    for (const segment of paths) {
      const clippedSegments = this.clipSegment(segment, minX, minY, maxX, maxY);
      clippedPaths.push(...clippedSegments);
    }

    return clippedPaths;
  }

  /**
   * Clip a single path segment to bounds using Cohen-Sutherland algorithm
   */
  private clipSegment(
    segment: PathSegment,
    minX: number,
    minY: number,
    maxX: number,
    maxY: number
  ): PathSegment[] {
    if (segment.points.length === 0) return [];

    const result: PathSegment[] = [];
    let currentSegment: Point[] = [];

    for (let i = 0; i < segment.points.length; i++) {
      const point = segment.points[i];

      // Check if point is within bounds
      if (this.isPointInBounds(point, minX, minY, maxX, maxY)) {
        currentSegment.push(point);
      } else {
        // Point is outside bounds
        if (i > 0) {
          // Try to clip the line segment
          const prevPoint = segment.points[i - 1];
          const clippedLine = this.clipLine(
            prevPoint,
            point,
            minX,
            minY,
            maxX,
            maxY
          );

          if (clippedLine) {
            // Add the clipped endpoint if previous point was inside
            if (this.isPointInBounds(prevPoint, minX, minY, maxX, maxY)) {
              currentSegment.push(clippedLine.end);
            }
          }
        }

        // Start a new segment if we have accumulated points
        if (currentSegment.length > 1) {
          result.push({ points: currentSegment });
          currentSegment = [];
        } else {
          currentSegment = [];
        }
      }

      // Handle line clipping when transitioning from outside to inside
      if (i > 0) {
        const prevPoint = segment.points[i - 1];
        const prevInside = this.isPointInBounds(prevPoint, minX, minY, maxX, maxY);
        const currInside = this.isPointInBounds(point, minX, minY, maxX, maxY);

        if (!prevInside && currInside) {
          // Entering bounds - clip the line and start new segment
          const clippedLine = this.clipLine(
            prevPoint,
            point,
            minX,
            minY,
            maxX,
            maxY
          );

          if (clippedLine) {
            currentSegment = [clippedLine.start, point];
          }
        }
      }
    }

    // Add final segment if it has points
    if (currentSegment.length > 1) {
      result.push({ points: currentSegment });
    }

    return result;
  }

  /**
   * Check if point is within bounds
   */
  private isPointInBounds(
    point: Point,
    minX: number,
    minY: number,
    maxX: number,
    maxY: number
  ): boolean {
    return point.x >= minX && point.x <= maxX && point.y >= minY && point.y <= maxY;
  }

  /**
   * Clip a line segment to bounds using Cohen-Sutherland algorithm
   */
  private clipLine(
    p1: Point,
    p2: Point,
    minX: number,
    minY: number,
    maxX: number,
    maxY: number
  ): { start: Point; end: Point } | null {
    const INSIDE = 0; // 0000
    const LEFT = 1;   // 0001
    const RIGHT = 2;  // 0010
    const BOTTOM = 4; // 0100
    const TOP = 8;    // 1000

    const computeOutCode = (x: number, y: number): number => {
      let code = INSIDE;
      if (x < minX) code |= LEFT;
      else if (x > maxX) code |= RIGHT;
      if (y < minY) code |= BOTTOM;
      else if (y > maxY) code |= TOP;
      return code;
    };

    let x1 = p1.x, y1 = p1.y;
    let x2 = p2.x, y2 = p2.y;
    let outcode1 = computeOutCode(x1, y1);
    let outcode2 = computeOutCode(x2, y2);

    while (true) {
      if (!(outcode1 | outcode2)) {
        // Both points inside
        return { start: { x: x1, y: y1 }, end: { x: x2, y: y2 } };
      } else if (outcode1 & outcode2) {
        // Both points outside in same region
        return null;
      } else {
        // Line crosses boundary
        const outcodeOut = outcode1 ? outcode1 : outcode2;
        let x = 0, y = 0;

        if (outcodeOut & TOP) {
          x = x1 + (x2 - x1) * (maxY - y1) / (y2 - y1);
          y = maxY;
        } else if (outcodeOut & BOTTOM) {
          x = x1 + (x2 - x1) * (minY - y1) / (y2 - y1);
          y = minY;
        } else if (outcodeOut & RIGHT) {
          y = y1 + (y2 - y1) * (maxX - x1) / (x2 - x1);
          x = maxX;
        } else if (outcodeOut & LEFT) {
          y = y1 + (y2 - y1) * (minX - x1) / (x2 - x1);
          x = minX;
        }

        if (outcodeOut === outcode1) {
          x1 = x;
          y1 = y;
          outcode1 = computeOutCode(x1, y1);
        } else {
          x2 = x;
          y2 = y;
          outcode2 = computeOutCode(x2, y2);
        }
      }
    }
  }

  /**
   * Get bounds of all paths
   */
  getBounds(paths: PathSegment[]): { minX: number; maxX: number; minY: number; maxY: number } {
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

    return { minX, maxX, minY, maxY };
  }

  /**
   * Validate that all points are within bounds
   */
  validateBounds(
    paths: PathSegment[],
    maxX: number,
    maxY: number
  ): { valid: boolean; violations: Point[] } {
    const violations: Point[] = [];

    for (const segment of paths) {
      for (const point of segment.points) {
        if (point.x < 0 || point.x > maxX || point.y < 0 || point.y > maxY) {
          violations.push(point);
        }
      }
    }

    return {
      valid: violations.length === 0,
      violations
    };
  }
}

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
      })),
      fill: segment.fill,
      needsFilling: segment.needsFilling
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
    if (segment.points.length === 1) {
      // Single point - include if inside bounds
      if (this.isPointInBounds(segment.points[0], minX, minY, maxX, maxY)) {
        return [segment];
      }
      return [];
    }

    const result: PathSegment[] = [];
    let currentSegment: Point[] = [];

    // Process each line segment
    for (let i = 0; i < segment.points.length - 1; i++) {
      const p1 = segment.points[i];
      const p2 = segment.points[i + 1];

      // Clip the line segment
      const clipped = this.clipLine(p1, p2, minX, minY, maxX, maxY);

      if (clipped) {
        // We have a visible line segment
        if (currentSegment.length === 0) {
          // Start new segment
          currentSegment.push(clipped.start, clipped.end);
        } else {
          // Check if this continues the current segment
          const lastPoint = currentSegment[currentSegment.length - 1];
          const epsilon = 0.0001;

          if (
            Math.abs(lastPoint.x - clipped.start.x) < epsilon &&
            Math.abs(lastPoint.y - clipped.start.y) < epsilon
          ) {
            // Continues current segment
            currentSegment.push(clipped.end);
          } else {
            // Gap - save current segment and start new one
            if (currentSegment.length > 1) {
              result.push({
                points: [...currentSegment],
                fill: segment.fill,
                needsFilling: segment.needsFilling
              });
            }
            currentSegment = [clipped.start, clipped.end];
          }
        }
      } else {
        // Line segment is completely outside
        // Save current segment if we have one
        if (currentSegment.length > 1) {
          result.push({
            points: [...currentSegment],
            fill: segment.fill,
            needsFilling: segment.needsFilling
          });
          currentSegment = [];
        }
      }
    }

    // Add final segment if it has points
    if (currentSegment.length > 1) {
      result.push({
        points: currentSegment,
        fill: segment.fill,
        needsFilling: segment.needsFilling
      });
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

import { PathSegment, Point } from '../types';
import { optimizePathOrder } from '../utils/pathOptimizer';

/**
 * Check if a point is inside a polygon using ray casting algorithm
 */
function isPointInPolygon(point: Point, polygon: Point[]): boolean {
  let inside = false;

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;

    const intersect = yi > point.y !== yj > point.y &&
      point.x < (xj - xi) * (point.y - yi) / (yj - yi) + xi;

    if (intersect) inside = !inside;
  }

  return inside;
}

/**
 * Find intersection of a line with a polygon using a more robust algorithm
 * Returns segments of the line that are inside the polygon
 */
function _clipLineToPolygon(start: Point, end: Point, polygon: Point[]): Point[][] {
  // Collect all intersection points
  const intersectionPoints: Array<{ point: Point; t: number }> = [];

  // Check intersections with each polygon edge
  for (let i = 0; i < polygon.length - 1; i++) {
    const p1 = polygon[i];
    const p2 = polygon[i + 1];

    const intersection = lineLineIntersection(start, end, p1, p2);
    if (intersection) {
      const t1 = intersection.t1;
      if (t1 >= -0.001 && t1 <= 1.001) {
        const point = {
          x: start.x + (end.x - start.x) * t1,
          y: start.y + (end.y - start.y) * t1
        };
        intersectionPoints.push({ point, t: t1 });
      }
    }
  }

  // Also check if start or end points are inside the polygon
  if (isPointInPolygon(start, polygon)) {
    intersectionPoints.push({ point: start, t: 0 });
  }
  if (isPointInPolygon(end, polygon)) {
    intersectionPoints.push({ point: end, t: 1 });
  }

  if (intersectionPoints.length < 2) {
    return [];
  }

  // Sort by t parameter
  intersectionPoints.sort((a, b) => a.t - b.t);

  // Remove duplicates (same point at nearly same t)
  const unique: Array<{ point: Point; t: number }> = [];
  for (const item of intersectionPoints) {
    const isDuplicate = unique.length > 0 &&
      Math.abs(item.t - unique[unique.length - 1].t) < 0.001;

    if (!isDuplicate) {
      unique.push(item);
    }
  }

  if (unique.length < 2) {
    return [];
  }

  // Create segments by pairing consecutive intersection points
  const segments: Point[][] = [];

  for (let i = 0; i < unique.length - 1; i++) {
    // Check if the midpoint between two consecutive intersections is inside the polygon
    const midPoint = {
      x: (unique[i].point.x + unique[i + 1].point.x) / 2,
      y: (unique[i].point.y + unique[i + 1].point.y) / 2
    };

    if (isPointInPolygon(midPoint, polygon)) {
      segments.push([unique[i].point, unique[i + 1].point]);
    }
  }

  return segments;
}

/**
 * Find intersection point of two lines
 */
function lineLineIntersection(
  p1: Point, p2: Point,
  p3: Point, p4: Point
): { t1: number; t2: number } | null {
  const dx1 = p2.x - p1.x;
  const dy1 = p2.y - p1.y;
  const dx2 = p4.x - p3.x;
  const dy2 = p4.y - p3.y;

  const denominator = dx1 * dy2 - dy1 * dx2;

  if (Math.abs(denominator) < 0.0001) {
    return null; // Lines are parallel
  }

  const dx3 = p3.x - p1.x;
  const dy3 = p3.y - p1.y;

  const t1 = (dx3 * dy2 - dy3 * dx2) / denominator;
  const t2 = (dx3 * dy1 - dy3 * dx1) / denominator;

  return { t1, t2 };
}

/**
 * Generate hatch fill pattern for a polygon using horizontal/vertical lines
 */
export function generateHatchLines(
  polygon: Point[],
  angle: number = 45,
  spacing: number = 0.5
): PathSegment[] {
  const lines: PathSegment[] = [];

  // Calculate bounding box
  const bounds = {
    minX: Math.min(...polygon.map(p => p.x)),
    maxX: Math.max(...polygon.map(p => p.x)),
    minY: Math.min(...polygon.map(p => p.y)),
    maxY: Math.max(...polygon.map(p => p.y))
  };

  const width = bounds.maxX - bounds.minX;
  const height = bounds.maxY - bounds.minY;

  if (width < 0.01 || height < 0.01) {
    return []; // Polygon too small
  }

  // For simplicity, normalize angle to 0-180
  const normAngle = ((angle % 180) + 180) % 180;

  // Generate simple horizontal lines (for angles close to 0 or 180)
  // or vertical lines (for angles close to 90)
  const isHorizontal = Math.abs(normAngle - 0) < 45 || Math.abs(normAngle - 180) < 45;

  if (isHorizontal) {
    // Generate horizontal fill lines
    let y = bounds.minY;
    while (y <= bounds.maxY) {
      // Find all x-intersections of this horizontal line with the polygon
      const intersectX: number[] = [];

      // Check intersections with each polygon edge
      for (let i = 0; i < polygon.length - 1; i++) {
        const p1 = polygon[i];
        const p2 = polygon[i + 1];

        // Check if line intersects this edge
        if ((p1.y <= y && p2.y >= y) || (p2.y <= y && p1.y >= y)) {
          if (p1.y !== p2.y) {
            // Calculate x coordinate of intersection
            const t = (y - p1.y) / (p2.y - p1.y);
            const x = p1.x + t * (p2.x - p1.x);
            intersectX.push(x);
          }
        }
      }

      // Sort intersections
      intersectX.sort((a, b) => a - b);

      // Create line segments between paired intersections
      for (let i = 0; i < intersectX.length - 1; i += 2) {
        const x1 = intersectX[i];
        const x2 = intersectX[i + 1];

        if (x2 - x1 > 0.01) {
          lines.push({
            points: [
              { x: x1, y },
              { x: x2, y }
            ]
          });
        }
      }

      y += spacing;
    }
  } else {
    // Generate vertical fill lines
    let x = bounds.minX;
    while (x <= bounds.maxX) {
      // Find all y-intersections of this vertical line with the polygon
      const intersectY: number[] = [];

      // Check intersections with each polygon edge
      for (let i = 0; i < polygon.length - 1; i++) {
        const p1 = polygon[i];
        const p2 = polygon[i + 1];

        // Check if line intersects this edge
        if ((p1.x <= x && p2.x >= x) || (p2.x <= x && p1.x >= x)) {
          if (p1.x !== p2.x) {
            // Calculate y coordinate of intersection
            const t = (x - p1.x) / (p2.x - p1.x);
            const y = p1.y + t * (p2.y - p1.y);
            intersectY.push(y);
          }
        }
      }

      // Sort intersections
      intersectY.sort((a, b) => a - b);

      // Create line segments between paired intersections
      for (let i = 0; i < intersectY.length - 1; i += 2) {
        const y1 = intersectY[i];
        const y2 = intersectY[i + 1];

        if (y2 - y1 > 0.01) {
          lines.push({
            points: [
              { x, y: y1 },
              { x, y: y2 }
            ]
          });
        }
      }

      x += spacing;
    }
  }

  // Optimize the order of hatch lines to minimize travel distance
  if (lines.length > 1) {
    return optimizePathOrder(lines);
  }

  return lines;
}

/**
 * Generate cross-hatch pattern (parallel lines in two perpendicular directions)
 */
export function generateCrossHatchLines(
  polygon: Point[],
  angle: number = 45,
  spacing: number = 0.5
): PathSegment[] {
  const lines: PathSegment[] = [];

  // First set of hatch lines
  lines.push(...generateHatchLines(polygon, angle, spacing));

  // Second set perpendicular to the first
  lines.push(...generateHatchLines(polygon, angle + 90, spacing));

  // Optimize combined paths
  if (lines.length > 1) {
    return optimizePathOrder(lines);
  }

  return lines;
}

/**
 * Generate hatch fill for multiple polygons
 */
export function generateHatchFillForPolygons(
  polygons: Point[][],
  angle: number = 45,
  spacing: number = 0.5,
  crossHatch: boolean = false
): PathSegment[] {
  const allHatchPaths: PathSegment[] = [];

  for (const polygon of polygons) {
    if (crossHatch) {
      const hatches = generateCrossHatchLines(polygon, angle, spacing);
      allHatchPaths.push(...hatches);
    } else {
      const hatches = generateHatchLines(polygon, angle, spacing);
      allHatchPaths.push(...hatches);
    }
  }

  // Optimize overall path order
  if (allHatchPaths.length > 1) {
    return optimizePathOrder(allHatchPaths);
  }

  return allHatchPaths;
}

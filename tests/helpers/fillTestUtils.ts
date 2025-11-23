import { Point, PathSegment } from '../../src/types';
import fs from 'fs';
import path from 'path';

/**
 * Calculate total path length for comparison
 */
export function calculateTotalPathLength(segments: PathSegment[]): number {
  let total = 0;
  for (const seg of segments) {
    for (let i = 0; i < seg.points.length - 1; i++) {
      const dx = seg.points[i + 1].x - seg.points[i].x;
      const dy = seg.points[i + 1].y - seg.points[i].y;
      total += Math.sqrt(dx * dx + dy * dy);
    }
  }
  return total;
}

/**
 * Check if point is inside polygon using ray casting algorithm
 */
export function isPointInPolygon(point: Point, polygon: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;

    const intersect =
      yi > point.y !== yj > point.y &&
      point.x < ((xj - xi) * (point.y - yi)) / (yj - yi) + xi;

    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Verify all hatch lines are within polygon bounds
 */
export function verifyHatchLinesInPolygon(
  hatchLines: PathSegment[],
  polygon: Point[]
): boolean {
  for (const line of hatchLines) {
    for (const point of line.points) {
      const inPolygon = isPointInPolygon(point, polygon);
      if (!inPolygon) {
        const onBoundary = isNearBoundary(point, polygon, 0.01);
        if (!onBoundary) return false;
      }
    }
  }
  return true;
}

/**
 * Check if point is near polygon boundary
 */
function isNearBoundary(point: Point, polygon: Point[], epsilon: number): boolean {
  for (let i = 0; i < polygon.length - 1; i++) {
    const dist = pointToLineDistance(point, polygon[i], polygon[i + 1]);
    if (dist < epsilon) return true;
  }
  return false;
}

/**
 * Distance from point to line segment
 */
function pointToLineDistance(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.sqrt(dx * dx + dy * dy);
  if (length === 0) return Math.sqrt((p.x - a.x) ** 2 + (p.y - a.y) ** 2);

  const t = Math.max(
    0,
    Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (length * length))
  );
  const projX = a.x + t * dx;
  const projY = a.y + t * dy;
  return Math.sqrt((p.x - projX) ** 2 + (p.y - projY) ** 2);
}

/**
 * Create regular polygon points
 */
export function createRegularPolygon(
  cx: number,
  cy: number,
  radius: number,
  sides: number
): Point[] {
  const points: Point[] = [];
  for (let i = 0; i < sides; i++) {
    const angle = (i / sides) * 2 * Math.PI - Math.PI / 2;
    points.push({
      x: cx + radius * Math.cos(angle),
      y: cy + radius * Math.sin(angle)
    });
  }
  points.push({ ...points[0] }); // Close polygon
  return points;
}

/**
 * Count lines in specific orientation
 */
export function countLinesByOrientation(
  hatchLines: PathSegment[]
): { horizontal: number; vertical: number; diagonal: number } {
  let horizontal = 0;
  let vertical = 0;
  let diagonal = 0;

  for (const line of hatchLines) {
    if (line.points.length < 2) continue;
    const dx = Math.abs(line.points[1].x - line.points[0].x);
    const dy = Math.abs(line.points[1].y - line.points[0].y);

    if (dx < 0.01) vertical++;
    else if (dy < 0.01) horizontal++;
    else diagonal++;
  }

  return { horizontal, vertical, diagonal };
}

/**
 * Load SVG fixture file
 */
export function loadFixture(filename: string): string {
  return fs.readFileSync(
    path.join(__dirname, '../fixtures/shapes', filename),
    'utf-8'
  );
}

/**
 * Calculate average spacing between parallel lines
 */
export function calculateAverageSpacing(hatchLines: PathSegment[]): number {
  if (hatchLines.length < 2) return 0;

  // Group lines by orientation (horizontal or vertical)
  const horizontalLines: number[] = [];
  const verticalLines: number[] = [];

  for (const line of hatchLines) {
    if (line.points.length < 2) continue;
    const dx = Math.abs(line.points[1].x - line.points[0].x);
    const dy = Math.abs(line.points[1].y - line.points[0].y);

    if (dx < 0.01) {
      // Vertical line
      verticalLines.push(line.points[0].x);
    } else if (dy < 0.01) {
      // Horizontal line
      horizontalLines.push(line.points[0].y);
    }
  }

  // Calculate average spacing
  if (horizontalLines.length > 1) {
    const sorted = horizontalLines.sort((a, b) => a - b);
    let totalSpacing = 0;
    for (let i = 1; i < sorted.length; i++) {
      totalSpacing += sorted[i] - sorted[i - 1];
    }
    return totalSpacing / (sorted.length - 1);
  }

  if (verticalLines.length > 1) {
    const sorted = verticalLines.sort((a, b) => a - b);
    let totalSpacing = 0;
    for (let i = 1; i < sorted.length; i++) {
      totalSpacing += sorted[i] - sorted[i - 1];
    }
    return totalSpacing / (sorted.length - 1);
  }

  return 0;
}

/**
 * Get bounding box of polygon
 */
export function getPolygonBounds(polygon: Point[]): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
} {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const p of polygon) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }

  return { minX, minY, maxX, maxY };
}

/**
 * Get bounding box of path segments
 */
export function getSegmentsBounds(segments: PathSegment[]): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
} {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const seg of segments) {
    for (const p of seg.points) {
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
    }
  }

  return { minX, minY, maxX, maxY };
}

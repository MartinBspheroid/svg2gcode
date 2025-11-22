import { PathSegment, Point } from '../types';

/**
 * Calculate Euclidean distance between two points
 */
function distance(a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Nearest Neighbor TSP heuristic - builds a tour by always going to the nearest unvisited point
 */
function nearestNeighborTSP(points: Point[]): number[] {
  if (points.length === 0) return [];
  if (points.length === 1) return [0];

  const unvisited = new Set(points.map((_, i) => i));
  const tour: number[] = [0];
  unvisited.delete(0);

  let current = 0;

  while (unvisited.size > 0) {
    let nearest = -1;
    let minDist = Infinity;

    for (const idx of unvisited) {
      const dist = distance(points[current], points[idx]);
      if (dist < minDist) {
        minDist = dist;
        nearest = idx;
      }
    }

    tour.push(nearest);
    unvisited.delete(nearest);
    current = nearest;
  }

  return tour;
}

/**
 * Calculate total tour distance
 */
function calculateTourDistance(points: Point[], tour: number[]): number {
  let totalDistance = 0;

  for (let i = 0; i < tour.length - 1; i++) {
    totalDistance += distance(points[tour[i]], points[tour[i + 1]]);
  }

  return totalDistance;
}

/**
 * 2-opt improvement algorithm - iteratively improves the tour by reversing segments
 */
function twoOptImprove(points: Point[], tour: number[]): number[] {
  let improved = true;
  let bestTour = [...tour];

  while (improved) {
    improved = false;

    for (let i = 1; i < bestTour.length - 2; i++) {
      for (let j = i + 1; j < bestTour.length - 1; j++) {
        // Calculate current edge lengths
        const a = distance(points[bestTour[i - 1]], points[bestTour[i]]);
        const b = distance(points[bestTour[j]], points[bestTour[j + 1]]);
        const currentDist = a + b;

        // Calculate new edge lengths if we swap
        const c = distance(points[bestTour[i - 1]], points[bestTour[j]]);
        const d = distance(points[bestTour[i]], points[bestTour[j + 1]]);
        const newDist = c + d;

        if (newDist < currentDist) {
          // Reverse the segment between i and j
          bestTour = [
            ...bestTour.slice(0, i),
            ...bestTour.slice(i, j + 1).reverse(),
            ...bestTour.slice(j + 1)
          ];
          improved = true;
        }
      }
    }
  }

  return bestTour;
}

/**
 * Optimize the order of paths using TSP
 * Uses start points of each path as TSP nodes
 */
export function optimizePathOrder(paths: PathSegment[]): PathSegment[] {
  if (paths.length <= 1) return paths;

  // Use start points of each path as TSP nodes
  const startPoints = paths.map(p => p.points[0]);

  // Get initial tour using nearest neighbor
  const initialTour = nearestNeighborTSP(startPoints);

  // Improve with 2-opt
  const optimizedTour = twoOptImprove(startPoints, initialTour);

  // Reorder paths
  return optimizedTour.map(idx => paths[idx]);
}

/**
 * Optimize path order and return statistics
 */
export function optimizePathOrderWithStats(
  paths: PathSegment[]
): { paths: PathSegment[]; improvement: number } {
  if (paths.length <= 1) {
    return { paths, improvement: 0 };
  }

  const startPoints = paths.map(p => p.points[0]);
  const initialTour = nearestNeighborTSP(startPoints);
  const initialDistance = calculateTourDistance(startPoints, initialTour);

  const optimizedTour = twoOptImprove(startPoints, initialTour);
  const optimizedDistance = calculateTourDistance(startPoints, optimizedTour);

  const improvement = ((initialDistance - optimizedDistance) / initialDistance) * 100;

  return {
    paths: optimizedTour.map(idx => paths[idx]),
    improvement
  };
}

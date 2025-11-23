import { PathSegment, Point } from '../types';
import { optimizePathOrder } from '../utils/pathOptimizer';
// @ts-ignore - clipper2-wasm lacks type definitions
import Clipper2ZFactory from 'clipper2-wasm';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let clipperModule: any = null;

/**
 * Initialize Clipper2 WASM module (async)
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function initializeClipper(): Promise<any> {
  if (clipperModule) return clipperModule;

  try {
    // For Bun test environment, use file:// protocol
    if (typeof process !== 'undefined' && process.env.NODE_ENV === 'test') {
      const wasmPath = require.resolve('clipper2-wasm/dist/umd/clipper2z.wasm');
      const fileUrl = `file://${wasmPath}`;
      
      clipperModule = await Clipper2ZFactory({
        locateFile: (path: string) => {
          if (path.endsWith('.wasm')) {
            return fileUrl;
          }
          return path;
        }
      });
    } else {
      // Normal initialization for production
      clipperModule = await Clipper2ZFactory({
        locateFile: () => {
          try {
            return require.resolve('clipper2-wasm/dist/clipper2z.wasm');
          } catch {
            return 'node_modules/clipper2-wasm/dist/clipper2z.wasm';
          }
        }
      });
    }
    return clipperModule;
  } catch (error) {
    console.error('Failed to initialize Clipper2 WASM:', error);
    throw new Error('Clipper2 WASM initialization failed');
  }
}

/**
 * Generate contour fill pattern for a polygon
 * Creates concentric offset paths from outside to inside
 */
export async function generateContourFill(
  polygon: Point[],
  spacing: number = 0.5
): Promise<PathSegment[]> {
  const clipper = await initializeClipper();

  // Ensure polygon is properly closed
  let closedPolygon = [...polygon];
  const first = closedPolygon[0];
  const last = closedPolygon[closedPolygon.length - 1];

  if (first.x !== last.x || first.y !== last.y) {
    closedPolygon.push({ ...first });
  }

  const fillPaths: PathSegment[] = [];
  let currentOffset = spacing / 2; // Start with positive offset (inward)
  
  // Create initial path using Clipper2 helper
  const initialPath = clipper.MakePath64(closedPolygon.map(p => ({ X: p.x, Y: p.y })));
  let currentPaths = [initialPath];

  // Keep offsetting inward until polygon is fully filled
  while (currentOffset > 0) {
    try {
      const offsetPaths = clipper.InflatePaths64(
        currentPaths,
        -currentOffset, // Negative for inward offset
        clipper.JoinType.Round,
        clipper.EndType.Polygon
      );

      // Check if offsetting produced valid paths
      if (!offsetPaths || offsetPaths.length === 0) {
        break;
      }

      // Check if any path has enough points to be valid
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const validPaths = offsetPaths.filter((p: any) => p && p.length >= 3);
      if (validPaths.length === 0) {
        break;
      }

      // Add each offset path as a fill line
      for (const path of validPaths) {
        if (path.length >= 2) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const points: Point[] = path.map((p: any) => ({
            x: typeof p === 'object' ? (p.X as number) : 0,
            y: typeof p === 'object' ? (p.Y as number) : 0
          }));

          if (points.length >= 2) {
            fillPaths.push({ points });
          }
        }
      }

      // Update for next iteration
      currentPaths = validPaths;
      currentOffset += spacing;
    } catch (error) {
      console.log('Error in offsetting:', error);
      // If offsetting fails, we've likely filled the polygon
      break;
    }
  }

  // Optimize order of fill paths to minimize travel distance
  if (fillPaths.length > 1) {
    return optimizePathOrder(fillPaths);
  }

  return fillPaths;
}

/**
 * Generate contour fill for multiple polygons
 */
export async function generateContourFillForPolygons(
  polygons: Point[][],
  spacing: number = 0.5
): Promise<PathSegment[]> {
  const allFillPaths: PathSegment[] = [];

  for (const polygon of polygons) {
    const fillPaths = await generateContourFill(polygon, spacing);
    allFillPaths.push(...fillPaths);
  }

  return allFillPaths;
}

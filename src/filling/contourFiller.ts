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
    // Get the absolute path to the WASM file
    const wasmPath = require.resolve('clipper2-wasm/dist/umd/clipper2z.wasm');
    
    // Read the WASM file as buffer
    const fs = require('fs');
    const wasmBinary = fs.readFileSync(wasmPath);
    
    clipperModule = await Clipper2ZFactory({
      wasmBinary,
      locateFile: (path: string) => {
        if (path.endsWith('.wasm')) {
          return wasmPath;
        }
        return path;
      }
    });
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
  
  // Create initial path using Clipper2 helper - expects flat array [x1,y1,x2,y2,...]
  const pathData = closedPolygon.flatMap(p => [p.x, p.y]);
  const initialPath = clipper.MakePathD(pathData);
  
  // Create PathsD container and add the initial path
  const pathsContainer = new clipper.PathsD();
  pathsContainer.push_back(initialPath);
  let currentPaths = pathsContainer;

  // Keep offsetting inward until polygon is fully filled
  while (currentOffset > 0) {
    try {
      const offsetPaths = clipper.InflatePathsD(
        currentPaths,
        -currentOffset, // Negative for inward offset
        clipper.JoinType.Round,
        clipper.EndType.Polygon,
        0.1, // arcTolerance
        0    // miterLimit
      );

      // Check if offsetting produced valid paths
      if (!offsetPaths || offsetPaths.size() === 0) {
        break;
      }

      // Process each offset path
      for (let i = 0; i < offsetPaths.size(); i++) {
        const path = offsetPaths.get(i);
        if (path && path.size() >= 3) {
          const points: Point[] = [];
          for (let j = 0; j < path.size(); j++) {
            const point = path.get(j);
            points.push({
              x: point.x,
              y: point.y
            });
          }

          if (points.length >= 2) {
            fillPaths.push({ points });
          }
        }
      }

      // Update for next iteration
      currentPaths = offsetPaths;
      currentOffset += spacing;
    } catch (error) {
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
import { SVGParser } from './parser/svgParser';
import { SVGOptimizer } from './utils/svgOptimizer';
import { PathScaler } from './converter/scaler';
import { GCodeGenerator } from './converter/gcodeGenerator';
import { ConverterOptions, GCodeResult, GCodeConfig, PathSegment, Point } from './types';
import { generateHatchFillForPolygons } from './filling/hatchFiller';
import { generateContourFillForPolygons } from './filling/contourFiller';
import { optimizePathOrder } from './utils/pathOptimizer';

/**
 * Main SVG to G-code converter
 */
export class SVGToGCodeConverter {
  private parser: SVGParser;
  private optimizer: SVGOptimizer;
  private scaler: PathScaler;

  constructor() {
    this.parser = new SVGParser();
    this.optimizer = new SVGOptimizer();
    this.scaler = new PathScaler();
  }

  /**
   * Apply polygon filling to paths that need it
   */
  private async applyFilling(paths: PathSegment[], options: ConverterOptions): Promise<PathSegment[]> {
    if (!options.filling?.enabled) {
      return paths;
    }

    const outlinePaths: PathSegment[] = [];
    const fillablePaths: Array<{ outline: PathSegment; polygon: Point[] }> = [];

    // Separate fillable and non-fillable paths
    for (const path of paths) {
      if (path.needsFilling && path.points.length >= 3) {
        fillablePaths.push({ outline: path, polygon: path.points });
      } else {
        outlinePaths.push(path);
      }
    }

    if (fillablePaths.length === 0) {
      return paths; // No fillable paths found
    }

    // Generate fill patterns
    const fillPatterns: PathSegment[] = [];

    if (options.filling.method === 'hatch') {
      const polygons = fillablePaths.map(f => f.polygon);
      const hatches = generateHatchFillForPolygons(
        polygons,
        options.filling.angle || 45,
        options.filling.spacing
      );
      fillPatterns.push(...hatches);
    } else if (options.filling.method === 'contour') {
      const polygons = fillablePaths.map(f => f.polygon);
      const contours = await generateContourFillForPolygons(polygons, options.filling.spacing);
      fillPatterns.push(...contours);
    }

    // Combine: outlines + fill patterns + outline of filled shapes
    const result = [
      ...outlinePaths,
      ...fillPatterns,
      ...fillablePaths.map(f => f.outline)
    ];

    return result;
  }

  /**
   * Convert SVG string to G-code
   */
  async convert(svgContent: string, options: ConverterOptions = {}): Promise<GCodeResult> {
    // Step 1: Optimize SVG if requested
    let processedSvg = svgContent;
    if (options.optimize !== false) {
      processedSvg = await this.optimizer.optimize(svgContent);
    }

    // Step 2: Parse SVG
    const parsed = this.parser.parse(processedSvg);

    // Step 3: Clip paths to viewBox (trim/cut anything outside)
    const clippedPaths = this.scaler.clipPaths(parsed.paths, parsed.viewBox);

    // Step 4: Apply filling for pure red shapes
    const filledPaths = await this.applyFilling(clippedPaths, options);

    // Step 5: Validate bounds
    const bounds = this.scaler.getBounds(filledPaths);
    const validation = this.scaler.validateBounds(
      filledPaths,
      parsed.viewBox.width,
      parsed.viewBox.height
    );

    if (!validation.valid) {
      console.warn(
        `Warning: ${validation.violations.length} points outside viewBox bounds after clipping`
      );
    }

    // Step 6: Generate G-code
    const generator = new GCodeGenerator(options.gcodeConfig);
    const result = generator.generate(filledPaths);

    return result;
  }

  /**
   * Synchronous version of convert (filling only works with hatch method)
   */
  convertSync(svgContent: string, options: ConverterOptions = {}): GCodeResult {
    // Step 1: Optimize SVG if requested
    let processedSvg = svgContent;
    if (options.optimize !== false) {
      processedSvg = this.optimizer.optimizeSync(svgContent);
    }

    // Step 2: Parse SVG
    const parsed = this.parser.parse(processedSvg);

    // Step 3: Clip paths to viewBox (trim/cut anything outside)
    const clippedPaths = this.scaler.clipPaths(parsed.paths, parsed.viewBox);

    // Step 4: Apply filling (only hatch works synchronously)
    let filledPaths = clippedPaths;
    if (options.filling?.enabled && options.filling.method === 'hatch') {
      const outlinePaths: PathSegment[] = [];
      const fillablePaths: Array<{ outline: PathSegment; polygon: Point[] }> = [];

      for (const path of clippedPaths) {
        if (path.needsFilling && path.points.length >= 3) {
          fillablePaths.push({ outline: path, polygon: path.points });
        } else {
          outlinePaths.push(path);
        }
      }

      if (fillablePaths.length > 0) {
        const polygons = fillablePaths.map(f => f.polygon);
        const hatches = generateHatchFillForPolygons(
          polygons,
          options.filling.angle || 45,
          options.filling.spacing
        );

        filledPaths = [
          ...outlinePaths,
          ...hatches,
          ...fillablePaths.map(f => f.outline)
        ];
      }
    }

    // Step 5: Validate bounds
    const bounds = this.scaler.getBounds(filledPaths);
    const validation = this.scaler.validateBounds(
      filledPaths,
      parsed.viewBox.width,
      parsed.viewBox.height
    );

    if (!validation.valid) {
      console.warn(
        `Warning: ${validation.violations.length} points outside viewBox bounds after clipping`
      );
    }

    // Step 6: Generate G-code
    const generator = new GCodeGenerator(options.gcodeConfig);
    const result = generator.generate(filledPaths);

    return result;
  }
}

// Export types and classes
export * from './types';
export { SVGParser } from './parser/svgParser';
export { GCodeGenerator } from './converter/gcodeGenerator';
export { PathScaler } from './converter/scaler';
export { SVGOptimizer } from './utils/svgOptimizer';

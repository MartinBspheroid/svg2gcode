import { SVGParser } from './parser/svgParser';
import { SVGOptimizer } from './utils/svgOptimizer';
import { PathScaler } from './converter/scaler';
import { GCodeGenerator } from './converter/gcodeGenerator';
import { ConverterOptions, GCodeResult, GCodeConfig } from './types';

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

    // Step 4: Validate bounds
    const bounds = this.scaler.getBounds(clippedPaths);
    const validation = this.scaler.validateBounds(
      clippedPaths,
      parsed.viewBox.width,
      parsed.viewBox.height
    );

    if (!validation.valid) {
      console.warn(
        `Warning: ${validation.violations.length} points outside viewBox bounds after clipping`
      );
    }

    // Step 5: Generate G-code
    const generator = new GCodeGenerator(options.gcodeConfig);
    const result = generator.generate(clippedPaths);

    return result;
  }

  /**
   * Synchronous version of convert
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

    // Step 4: Validate bounds
    const bounds = this.scaler.getBounds(clippedPaths);
    const validation = this.scaler.validateBounds(
      clippedPaths,
      parsed.viewBox.width,
      parsed.viewBox.height
    );

    if (!validation.valid) {
      console.warn(
        `Warning: ${validation.violations.length} points outside viewBox bounds after clipping`
      );
    }

    // Step 5: Generate G-code
    const generator = new GCodeGenerator(options.gcodeConfig);
    const result = generator.generate(clippedPaths);

    return result;
  }
}

// Export types and classes
export * from './types';
export { SVGParser } from './parser/svgParser';
export { GCodeGenerator } from './converter/gcodeGenerator';
export { PathScaler } from './converter/scaler';
export { SVGOptimizer } from './utils/svgOptimizer';

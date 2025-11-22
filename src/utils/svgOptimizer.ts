import { optimize, Config } from 'svgo';

/**
 * Optimize SVG using SVGO
 */
export class SVGOptimizer {
  private config: Config;

  constructor() {
    this.config = {
      plugins: [
        {
          name: 'preset-default',
          params: {
            overrides: {
              // Keep viewBox
              removeViewBox: false,
              // Don't merge paths as we need individual segments for pen lifts
              mergePaths: false,
              // Keep path precision high
              cleanupNumericValues: {
                floatPrecision: 3
              }
            }
          }
        },
        // Remove unnecessary attributes but keep paths
        'removeDoctype',
        'removeXMLProcInst',
        'removeComments',
        'removeMetadata',
        'removeEditorsNSData',
        'cleanupAttrs',
        'removeUselessDefs',
        'cleanupNumericValues',
        'convertColors',
        'removeUnknownsAndDefaults',
        'removeNonInheritableGroupAttrs',
        'removeUselessStrokeAndFill',
        'removeHiddenElems',
        'removeEmptyText',
        'convertShapeToPath',
        'moveElemsAttrsToGroup',
        'moveGroupAttrsToElems',
        'collapseGroups',
        'convertPathData',
        'convertTransform',
        'removeEmptyAttrs',
        'removeEmptyContainers'
      ]
    };
  }

  /**
   * Optimize SVG content
   */
  async optimize(svgContent: string): Promise<string> {
    try {
      const result = optimize(svgContent, this.config);
      return result.data;
    } catch (error) {
      throw new Error(`SVG optimization failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Synchronous optimization (uses same config but via optimize)
   */
  optimizeSync(svgContent: string): string {
    try {
      const result = optimize(svgContent, this.config);
      return result.data;
    } catch (error) {
      throw new Error(`SVG optimization failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}

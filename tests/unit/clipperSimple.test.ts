import { describe, test, expect } from 'bun:test';
import Clipper2ZFactory from 'clipper2-wasm';

describe('Clipper2 WASM - Simple test', () => {
  test('should work with simple positive offset', async () => {
    const wasmPath = require.resolve('clipper2-wasm/dist/umd/clipper2z.wasm');
    const fileUrl = `file://${wasmPath}`;
    
    const clipper = await Clipper2ZFactory({
      locateFile: (path: string) => {
        if (path.endsWith('.wasm')) {
          return fileUrl;
        }
        return path;
      }
    });

    // Use Clipper2 helper to create path
    const squarePath = clipper.MakePath64([
      { X: 0, Y: 0 },
      { X: 10, Y: 0 },
      { X: 10, Y: 10 },
      { X: 0, Y: 10 }
    ]);

const testPath = clipper.MakePath64([
      { X: 0, Y: 0 },
      { X: 10, Y: 0 },
      { X: 10, Y: 10 },
      { X: 0, Y: 10 }
    ]);

    console.log('Testing simple square:', testPath);

    try {
      // Try positive offset (expansion) first
      const expanded = clipper.InflatePaths64(
        [testPath],
        1, // Positive offset (expansion)
        clipper.JoinType.Round,
        clipper.EndType.Polygon
      );

      console.log('Expansion result:', expanded);
      console.log('Expansion length:', expanded?.length);

      expect(expanded).toBeTruthy();
      if (expanded && expanded.length > 0) {
        console.log('First expanded path:', expanded[0]);
      }

      // Now try negative offset (inward)
      const inset = clipper.InflatePaths64(
        [testPath],
        -2, // Negative offset (inward)
        clipper.JoinType.Round,
        clipper.EndType.Polygon
      );

      console.log('Expansion result:', expanded);
      console.log('Expansion length:', expanded?.length);

      expect(expanded).toBeTruthy();
      if (expanded && expanded.length > 0) {
        console.log('First expanded path:', expanded[0]);
      }

// Now try negative offset (inward)
      const insetResult = clipper.InflatePaths64(
        [testPath],
        -2, // Negative offset (inward)
        clipper.JoinType.Round,
        clipper.EndType.Polygon
      );

      console.log('Inset result:', insetResult);
      console.log('Inset length:', insetResult?.length);

      // Inset might be empty if offset is too large
      expect(insetResult).toBeTruthy();
    } catch (error) {
      console.error('Error in Clipper2 operations:', error);
      throw error;
    }
  });
});
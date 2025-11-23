import { describe, test, expect } from 'bun:test';
import Clipper2ZFactory from 'clipper2-wasm';

describe('Clipper2 WASM - Direct API test', () => {
  let clipper: any;

test('should initialize Clipper2 directly', async () => {
    const wasmPath = require.resolve('clipper2-wasm/dist/umd/clipper2z.wasm');
    const fileUrl = `file://${wasmPath}`;
    
    clipper = await Clipper2ZFactory({
      locateFile: (path: string) => {
        if (path.endsWith('.wasm')) {
          return fileUrl;
        }
        return path;
      }
    });

    expect(clipper).toBeTruthy();
    expect(typeof clipper.InflatePaths64).toBe('function');

    const square = [
      { x: 0, y: 0 },
      { x: 20, y: 0 },
      { x: 20, y: 20 },
      { x: 0, y: 20 },
      { x: 0, y: 0 }
    ];

    console.log('Available methods:', Object.keys(clipper));
    console.log('JoinType:', clipper.JoinType);
    console.log('JoinType values:', Object.keys(clipper.JoinType));
    console.log('EndType:', clipper.EndType);
    console.log('EndType values:', Object.keys(clipper.EndType));

    try {
      const result = clipper.InflatePaths64(
        [square],
        -1, // Inward offset
        clipper.JoinType.Round,
        clipper.EndType.Polygon
      );

      console.log('InflatePaths result:', result);
      console.log('Result type:', typeof result);
      console.log('Result length:', result?.length);

      expect(result).toBeTruthy();
      expect(Array.isArray(result)).toBe(true);
    } catch (error) {
      console.error('Error calling InflatePaths:', error);
      throw error;
    }
  });
});
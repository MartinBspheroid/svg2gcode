# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

SVG to G-code Converter is a TypeScript CLI tool that converts SVG drawings into G-code for pen plotters. It features:
- Full type safety with strict TypeScript
- Automatic pen lift (Z-axis) between path segments
- SVG viewBox clipping using Cohen-Sutherland algorithm
- Polygon filling for pure red (#ff0000) shapes with TSP path optimization
- Comprehensive shape support (paths, lines, rectangles, circles, ellipses, polylines, polygons)

## Development Commands

```bash
# Build
npm run build              # Compile TypeScript to dist/

# Development
npm run dev                # Watch mode for continuous compilation

# Testing
npm test                   # Run full test suite
npm run test:watch        # Watch mode testing
npm run test:coverage     # Coverage report

# Linting
npm run lint              # ESLint check

# CLI
node dist/cli.js <input.svg> [output.gcode] [options]
bun debug-test.ts         # Run TypeScript files directly without build step
```

## Architecture Overview

### Conversion Pipeline

The main conversion flow in `src/index.ts` (SVGToGCodeConverter class):

1. **SVG Optimization** → Uses SVGO to clean and simplify
2. **Path Extraction** → SVGParser extracts all shapes → PathSegment objects
3. **Polygon Filling** → If `--fill-method` specified, applies hatch/contour fill to pure red shapes
4. **ViewBox Clipping** → PathScaler clips paths to bounds using Cohen-Sutherland
5. **G-code Generation** → GCodeGenerator converts paths to G-code with pen lifts

### Key Modules

**Parsing & Parsing Utilities:**
- `src/parser/svgParser.ts` - Main SVG element extraction (rect, circle, path, etc.). Also detects fill colors
- `src/utils/svgPathParser.ts` - SVG path data parser (M, L, C, Q, A, Z commands). Converts Bezier/arc to line segments
- `src/utils/svgOptimizer.ts` - SVGO wrapper for optimization

**Conversion:**
- `src/converter/scaler.ts` - ViewBox normalization and Cohen-Sutherland line clipping. CRITICAL: Preserves `fill` and `needsFilling` metadata through clipping
- `src/converter/gcodeGenerator.ts` - Converts PathSegments to G-code commands with pen lift logic

**Filling (Polygon Fill for Pure Red):**
- `src/filling/hatchFiller.ts` - Generates parallel line fills. Works by finding line-polygon intersections
- `src/filling/contourFiller.ts` - Uses Clipper2-WASM for concentric offset fills (async only)
- `src/utils/pathOptimizer.ts` - TSP solver: Nearest Neighbor + 2-opt optimization for path ordering

**Types & CLI:**
- `src/types/index.ts` - Core types: Point, PathSegment (with `fill`, `needsFilling`), GCodeConfig, FillingOptions, etc.
- `src/cli.ts` - Commander.js CLI interface with fill options

### Data Flow Key Insight

PathSegments flow through the pipeline carrying metadata:
```typescript
PathSegment {
  points: Point[],
  fill?: string,           // Color string (#ff0000, rgb(255,0,0), etc)
  needsFilling?: boolean   // true if fill is pure red
}
```

**CRITICAL:** When modifying PathScaler (clipSegment, normalizeToOrigin), preserve `fill` and `needsFilling` properties on newly created PathSegments. This metadata is essential for polygon filling.

### Pure Red Shape Detection

SVG Parser detects fill colors in multiple formats:
- Hex: `#ff0000`, `#f00`
- RGB: `rgb(255, 0, 0)`, `rgba(255, 0, 0, 1)`
- Named: `red`

Only shapes where `isPureRed(fillColor)` returns true get `needsFilling: true`.

## Polygon Filling Architecture

**Filling is applied AFTER clipping, BEFORE G-code generation** (see `src/index.ts` applyFilling method):

1. Separate paths into `outlinePaths` (no fill) and `fillablePaths` (needsFilling=true)
2. Generate fill patterns (hatch or contour lines) for each fillable polygon
3. Optimize fill path order within each shape using TSP
4. Combine: `[outlinePaths, fillPatterns, outlineOfFilledShapes]`

The order ensures fills are drawn first, then red shape outlines, giving a complete filled red area.

### Hatch vs Contour

**Hatch (`generateHatchLines`):**
- Generates horizontal or vertical parallel lines based on angle
- For angle 0°-45°: uses horizontal lines
- For angle 45°-90°: uses vertical lines
- Finds line-polygon intersections by checking edge crossings
- Synchronous, works with any polygon

**Contour (`generateContourFill`):**
- Uses Clipper2-WASM `InflatePaths` to create concentric offset paths
- Creates spiral pattern from outside to inside
- Async only (Clipper2 module initialization)
- More robust but slower

Both use TSP optimization (`optimizePathOrder`) to minimize travel distance.

## Testing Structure

```
tests/
├── unit/
│   ├── svgParser.test.ts         # Shape extraction, color detection
│   ├── gcodeGenerator.test.ts    # G-code command generation
│   └── gcodeValidator.test.ts    # G-code format validation
└── integration/
    └── converter.test.ts          # Full pipeline tests
```

**All 48 tests pass.** When adding features:
- Test color detection edge cases in parser tests
- Test fill pattern generation in new filling test files
- Test path preservation through clipping in scaler tests

## Common Tasks

### Adding Support for New Shape Type

1. Add extraction method in `src/parser/svgParser.ts` (extract color too)
2. Set `needsFilling` based on `isPureRed(color)`
3. Return PathSegment array
4. Add test in `tests/unit/svgParser.test.ts`

### Debugging Path Loss Through Pipeline

Trace metadata preservation:
1. Parser sets `fill` and `needsFilling` → verify in test
2. Scaler clipping preserves these → check PathScaler.clipSegment (must copy properties)
3. Filling uses these → check applyFilling separation logic
4. G-code generation sees complete paths → check GCodeGenerator

### Testing Hatch/Contour Fill

Use bun for faster TypeScript execution:
```bash
bun debug-test.ts     # Runs TypeScript directly
```

Create test SVG, verify:
1. Parser detects red fill
2. generateHatchLines/generateContourFill returns non-empty array
3. TSP optimization reorders paths
4. Final G-code has fill commands (G1 drawing commands)

## Git Workflow

Currently on branch `feature/polygon-filling` with polygon filling fully implemented. The main conversion pipeline includes:

1. Color detection (parser)
2. Fill pattern generation (hatchFiller, contourFiller)
3. Path optimization (pathOptimizer)
4. Integration into converter (index.ts)
5. CLI options (cli.ts)

Metadata preservation through clipping is critical and already fixed in PathScaler.

## TypeScript Strictness

Project uses `strict: true` in tsconfig.json. When working with external WASM (Clipper2):
- Use `// @ts-ignore` or `// eslint-disable-next-line @typescript-eslint/no-explicit-any` for untyped libraries
- Always provide fallback types or handle `any` carefully
- Example in `src/filling/contourFiller.ts` shows proper pattern

## Performance Considerations

- **PathOptimizer**: Uses 2-opt which is O(n²) per iteration. For 1000+ fill lines, consider limiting iterations
- **SVGPathParser**: Converts Bezier/arc to ~20 line segments each. Large curves = many segments
- **Clipping**: Cohen-Sutherland is O(n) per segment. Large viewBox violations = slow
- **Clipper2**: WASM module initialization is async; cached in module-level variable in contourFiller.ts
- use bun instead of node and npm: running, installing packages, running scripts from package.json, etc, etc.
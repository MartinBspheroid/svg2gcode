# SVG to G-code Converter

A TypeScript CLI tool to convert SVG files to G-code for plotting with pen lift support. This library is designed specifically for pen plotters and includes automatic pen retraction (Z-axis movement) between path segments.

## Features

- ✅ **Type-safe TypeScript** - Full type safety and IntelliSense support
- ✅ **CLI Interface** - Easy-to-use command-line tool
- ✅ **Pen Lift Support** - Automatic Z-axis movement for pen retraction
- ✅ **ViewBox Clipping** - Ensures all G-code stays within SVG viewBox bounds
- ✅ **SVGO Optimization** - Built-in SVG optimization
- ✅ **Comprehensive Shape Support** - Paths, lines, rectangles, circles, ellipses, polylines, polygons
- ✅ **Configurable Output** - Customizable feed rates, pen heights, precision, and units
- ✅ **Validated G-code** - Generates valid, tested G-code output
- ✅ **Extensive Tests** - Unit, integration, and validation tests included

## Installation

```bash
npm install
npm run build
```

Or link globally for CLI use:

```bash
npm link
```

## CLI Usage

### Basic Usage

```bash
svg2gcode input.svg
```

This will create `input.gcode` in the same directory.

### Specify Output File

```bash
svg2gcode input.svg output.gcode
```

### With Options

```bash
svg2gcode input.svg output.gcode \
  --feed-rate 1500 \
  --travel-rate 4000 \
  --pen-up 8 \
  --pen-down 0 \
  --precision 3 \
  --verbose
```

### CLI Options

| Option | Description | Default |
|--------|-------------|---------|
| `-f, --feed-rate <rate>` | Feed rate for drawing (mm/min) | 1000 |
| `-t, --travel-rate <rate>` | Travel rate for rapid moves (mm/min) | 3000 |
| `-u, --pen-up <height>` | Z height when pen is up (mm) | 5 |
| `-d, --pen-down <height>` | Z height when pen is down (mm) | 0 |
| `-p, --precision <digits>` | Decimal places for coordinates | 3 |
| `--units <mm\|inches>` | Units for output | mm |
| `--no-optimize` | Skip SVG optimization with SVGO | - |
| `-v, --verbose` | Verbose output with statistics | - |

## Library Usage

```typescript
import { SVGToGCodeConverter } from 'svg2gcode';
import { readFileSync, writeFileSync } from 'fs';

// Create converter instance
const converter = new SVGToGCodeConverter();

// Read SVG file
const svg = readFileSync('input.svg', 'utf-8');

// Convert with options
const result = await converter.convert(svg, {
  optimize: true,
  gcodeConfig: {
    feedRate: 1500,
    travelRate: 4000,
    penUpZ: 8,
    penDownZ: 0,
    precision: 3,
    units: 'mm'
  }
});

// Write G-code output
writeFileSync('output.gcode', result.gcode);

// Access statistics
console.log('Statistics:', result.stats);
```

### Synchronous Conversion

```typescript
const result = converter.convertSync(svg, options);
```

## How It Works

1. **SVG Optimization** - Uses SVGO to clean and optimize the SVG
2. **Path Extraction** - Parses all SVG elements (paths, shapes) into coordinate points
3. **ViewBox Clipping** - Trims/cuts any paths extending outside the viewBox
4. **G-code Generation** - Converts paths to G-code with pen lifts between segments

### Pen Lift Behavior

The converter automatically:
- Lifts the pen (moves to `penUpZ`) before traveling between disconnected paths
- Lowers the pen (moves to `penDownZ`) before drawing
- Ensures the pen is up during rapid positioning moves
- Returns the pen to up position at the end

This prevents unwanted marks on your plot when moving between shapes.

## G-code Output Format

The generated G-code follows this structure:

```gcode
G21 ; Set units to millimeters
G90 ; Absolute positioning
G28 ; Home all axes
G1 F1000 ; Set feed rate
G0 Z5.000 ; Pen up

; For each path segment:
G0 X10.000 Y10.000 ; Rapid move to start
G1 Z0.000 F1000 ; Pen down
G1 X20.000 Y20.000 ; Draw
G1 X30.000 Y25.000 ; Draw
G0 Z5.000 ; Pen up

; ... more paths ...

G0 X0 Y0 ; Return to origin
M2 ; End program
```

## ViewBox Clipping

All paths are clipped to the SVG viewBox bounds using the Cohen-Sutherland line clipping algorithm. This ensures:
- No G-code commands extend outside the defined drawing area
- Paths are properly trimmed at boundaries
- Multiple segments may result from clipping a single path

## Examples

See the `examples/` directory for sample SVG files:

- `simple.svg` - Basic path
- `shapes.svg` - Multiple shapes (rect, circle, line, polyline)
- `chart.svg` - Multi-path chart data

Try them:

```bash
npm run build
node dist/cli.js examples/simple.svg -v
node dist/cli.js examples/shapes.svg -v
node dist/cli.js examples/chart.svg -v
```

## Testing

Run the full test suite:

```bash
npm test
```

Run with coverage:

```bash
npm run test:coverage
```

Watch mode:

```bash
npm run test:watch
```

### Test Coverage

The library includes:
- Unit tests for SVG parsing
- Unit tests for G-code generation
- Integration tests for full conversion workflow
- G-code validation tests
- Edge case handling

## Development

Build the project:

```bash
npm run build
```

Watch mode for development:

```bash
npm run dev
```

Lint code:

```bash
npm run lint
```

## API Reference

### SVGToGCodeConverter

Main converter class.

#### Methods

##### `convert(svgContent: string, options?: ConverterOptions): Promise<GCodeResult>`

Asynchronously convert SVG to G-code.

##### `convertSync(svgContent: string, options?: ConverterOptions): GCodeResult`

Synchronously convert SVG to G-code.

### Types

#### `ConverterOptions`

```typescript
{
  optimize?: boolean;         // Enable SVGO optimization (default: true)
  gcodeConfig?: GCodeConfig;  // G-code generation config
}
```

#### `GCodeConfig`

```typescript
{
  feedRate?: number;     // Feed rate for drawing (default: 1000)
  travelRate?: number;   // Travel rate for moves (default: 3000)
  penUpZ?: number;       // Z height when pen up (default: 5)
  penDownZ?: number;     // Z height when pen down (default: 0)
  precision?: number;    // Coordinate precision (default: 3)
  units?: 'mm' | 'inches'; // Units (default: 'mm')
}
```

#### `GCodeResult`

```typescript
{
  commands: GCodeCommand[];  // Array of command objects
  gcode: string;            // Full G-code as string
  stats: {
    totalCommands: number;
    drawCommands: number;
    moveCommands: number;
    penLifts: number;
    bounds: {
      minX: number;
      maxX: number;
      minY: number;
      maxY: number;
    };
  };
}
```

## Requirements

- Node.js >= 18.0.0
- TypeScript 5.x

## License

MIT

## Contributing

Contributions are welcome! Please ensure:
- All tests pass (`npm test`)
- Code follows the TypeScript style guide
- New features include tests
- Coverage remains above 80%

## Troubleshooting

### "No viewBox found"

Make sure your SVG has a `viewBox` attribute or explicit `width` and `height` attributes.

### "Points outside viewBox"

The converter will automatically clip paths to the viewBox. Check the console for warnings about clipped points.

### G-code not working on your plotter

- Verify your plotter supports G-code
- Adjust `penUpZ` and `penDownZ` values for your specific plotter
- Check that units match your plotter configuration
- Some plotters may require additional initialization commands

## Support

For issues and feature requests, please create an issue on GitHub.

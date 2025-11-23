#!/usr/bin/env node

import { Command } from 'commander';
import { readFileSync, writeFileSync } from 'fs';
import { resolve } from 'path';
import { SVGToGCodeConverter } from './index';
import { GCodeConfig, FillingOptions } from './types';

const program = new Command();

program
  .name('svg2gcode')
  .description('Convert SVG files to G-code for plotting with pen lift support')
  .version('1.0.0')
  .argument('<input>', 'Input SVG file path')
  .argument('[output]', 'Output G-code file path (optional, defaults to input.gcode)')
  .option('-f, --feed-rate <rate>', 'Feed rate for drawing (mm/min)', '1000')
  .option('-t, --travel-rate <rate>', 'Travel rate for rapid moves (mm/min)', '3000')
  .option('-u, --pen-up <height>', 'Z height when pen is up (mm)', '5')
  .option('-d, --pen-down <height>', 'Z height when pen is down (mm)', '0')
  .option('-p, --precision <digits>', 'Decimal places for coordinates', '3')
  .option('--units <mm|inches>', 'Units for output', 'mm')
  .option('--no-optimize', 'Skip SVG optimization with SVGO')
  .option('--fill-method <method>', 'Fill method for red shapes: "hatch" or "contour" (none by default)', 'none')
  .option('--fill-spacing <mm>', 'Spacing between fill lines (mm)', '0.5')
  .option('--fill-angle <degrees>', 'Angle for hatch fill pattern (degrees)', '45')
  .option('-v, --verbose', 'Verbose output with statistics')
  .action(async (input: string, output: string | undefined, options) => {
    try {
      // Resolve input path
      const inputPath = resolve(input);
      const outputPath = output
        ? resolve(output)
        : inputPath.replace(/\.svg$/i, '.gcode');

      // Read SVG file
      console.log(`Reading SVG from: ${inputPath}`);
      const svgContent = readFileSync(inputPath, 'utf-8');

      // Configure G-code generator
      const gcodeConfig: GCodeConfig = {
        feedRate: parseFloat(options.feedRate),
        travelRate: parseFloat(options.travelRate),
        penUpZ: parseFloat(options.penUp),
        penDownZ: parseFloat(options.penDown),
        precision: parseInt(options.precision, 10),
        units: options.units as 'mm' | 'inches'
      };

      // Configure filling options
      let fillingOptions: FillingOptions | undefined;
      const fillMethod = options.fillMethod?.toLowerCase() || 'none';

      if (fillMethod === 'hatch' || fillMethod === 'contour') {
        fillingOptions = {
          enabled: true,
          method: fillMethod,
          spacing: parseFloat(options.fillSpacing),
          angle: parseInt(options.fillAngle, 10)
        };
      }

      // Convert
      console.log('Converting SVG to G-code...');
      if (fillingOptions?.enabled) {
        console.log(
          `  Filling enabled: ${fillingOptions.method} (${fillingOptions.spacing}mm spacing)`
        );
      }
      const converter = new SVGToGCodeConverter();
      const result = await converter.convert(svgContent, {
        optimize: options.optimize,
        gcodeConfig,
        filling: fillingOptions
      });

      // Write output
      console.log(`Writing G-code to: ${outputPath}`);
      writeFileSync(outputPath, result.gcode, 'utf-8');

      // Display statistics
      console.log('\n✓ Conversion successful!');
      if (options.verbose) {
        console.log('\nStatistics:');
        console.log(`  Total commands: ${result.stats.totalCommands}`);
        console.log(`  Draw commands: ${result.stats.drawCommands}`);
        console.log(`  Move commands: ${result.stats.moveCommands}`);
        console.log(`  Pen lifts: ${result.stats.penLifts}`);
        console.log('\nBounds:');
        console.log(`  X: ${result.stats.bounds.minX.toFixed(2)} to ${result.stats.bounds.maxX.toFixed(2)}`);
        console.log(`  Y: ${result.stats.bounds.minY.toFixed(2)} to ${result.stats.bounds.maxY.toFixed(2)}`);
      }

    } catch (error) {
      console.error('\n✗ Error:', error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
  });

program.parse();

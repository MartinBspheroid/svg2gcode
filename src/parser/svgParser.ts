import { ParsedSVG, ViewBox, PathSegment, Point } from '../types';
import { SVGPathParser } from '../utils/svgPathParser';

/**
 * Parse SVG content and extract paths
 */
export class SVGParser {
  private pathParser: SVGPathParser;

  constructor() {
    this.pathParser = new SVGPathParser();
  }

  /**
   * Check if a color string represents pure red (#ff0000)
   */
  private isPureRed(color: string | undefined): boolean {
    if (!color) return false;

    const normalized = color.trim().toLowerCase();

    // Check hex formats
    if (normalized === '#ff0000' || normalized === '#f00') {
      return true;
    }

    // Check named color
    if (normalized === 'red') {
      return true;
    }

    // Check rgb/rgba format
    const rgbMatch = normalized.match(/rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
    if (rgbMatch) {
      const [_, r, g, b] = rgbMatch;
      return r === '255' && g === '0' && b === '0';
    }

    return false;
  }

  /**
   * Extract fill color from an SVG tag
   */
  private extractFillColor(tag: string): string | undefined {
    // Check fill attribute
    const fillMatch = tag.match(/fill=["']([^"']+)["']/i);
    if (fillMatch) return fillMatch[1];

    // Check style attribute
    const styleMatch = tag.match(/style=["']([^"']+)["']/i);
    if (styleMatch) {
      const fillStyleMatch = styleMatch[1].match(/fill:\s*([^;]+)/i);
      if (fillStyleMatch) return fillStyleMatch[1].trim();
    }

    return undefined;
  }

  /**
   * Parse SVG string and extract all drawable paths
   */
  parse(svgContent: string): ParsedSVG {
    const viewBox = this.extractViewBox(svgContent);
    const paths: PathSegment[] = [];

    // Extract all path elements
    paths.push(...this.extractPaths(svgContent));

    // Extract and convert other elements
    paths.push(...this.extractLines(svgContent));
    paths.push(...this.extractRects(svgContent));
    paths.push(...this.extractCircles(svgContent));
    paths.push(...this.extractEllipses(svgContent));
    paths.push(...this.extractPolylines(svgContent));
    paths.push(...this.extractPolygons(svgContent));

    return {
      viewBox,
      paths,
      originalWidth: viewBox.width,
      originalHeight: viewBox.height
    };
  }

  private extractViewBox(svgContent: string): ViewBox {
    // Try to extract viewBox attribute
    const viewBoxMatch = svgContent.match(/viewBox=["']([^"']+)["']/i);
    if (viewBoxMatch) {
      const [minX, minY, width, height] = viewBoxMatch[1]
        .trim()
        .split(/\s+/)
        .map(parseFloat);
      return { minX, minY, width, height };
    }

    // Fallback to width and height attributes
    const widthMatch = svgContent.match(/width=["']?(\d+(?:\.\d+)?)/i);
    const heightMatch = svgContent.match(/height=["']?(\d+(?:\.\d+)?)/i);

    const width = widthMatch ? parseFloat(widthMatch[1]) : 100;
    const height = heightMatch ? parseFloat(heightMatch[1]) : 100;

    return { minX: 0, minY: 0, width, height };
  }

  private extractPaths(svgContent: string): PathSegment[] {
    const pathRegex = /<path[^>]*\sd=["']([^"']+)["'][^>]*>/gi;
    const segments: PathSegment[] = [];
    let match;

    while ((match = pathRegex.exec(svgContent)) !== null) {
      const pathTag = match[0];
      const pathData = match[1];
      const pointArrays = this.pathParser.parse(pathData);
      const fill = this.extractFillColor(pathTag);

      for (const points of pointArrays) {
        if (points.length > 0) {
          segments.push({
            points,
            fill,
            needsFilling: this.isPureRed(fill)
          });
        }
      }
    }

    return segments;
  }

  private extractLines(svgContent: string): PathSegment[] {
    const lineRegex = /<line[^>]*\sx1=["']?([^"'\s]+)["']?[^>]*\sy1=["']?([^"'\s]+)["']?[^>]*\sx2=["']?([^"'\s]+)["']?[^>]*\sy2=["']?([^"'\s]+)["']?[^>]*>/gi;
    const segments: PathSegment[] = [];
    let match;

    while ((match = lineRegex.exec(svgContent)) !== null) {
      const x1 = parseFloat(match[1]);
      const y1 = parseFloat(match[2]);
      const x2 = parseFloat(match[3]);
      const y2 = parseFloat(match[4]);

      segments.push({
        points: [
          { x: x1, y: y1 },
          { x: x2, y: y2 }
        ]
      });
    }

    return segments;
  }

  private extractRects(svgContent: string): PathSegment[] {
    const rectRegex = /<rect[^>]*>/gi;
    const segments: PathSegment[] = [];
    let match;

    while ((match = rectRegex.exec(svgContent)) !== null) {
      const rectTag = match[0];
      const x = this.extractAttr(rectTag, 'x', 0);
      const y = this.extractAttr(rectTag, 'y', 0);
      const width = this.extractAttr(rectTag, 'width', 0);
      const height = this.extractAttr(rectTag, 'height', 0);
      const rx = this.extractAttr(rectTag, 'rx', 0);
      const ry = this.extractAttr(rectTag, 'ry', rx);
      const fill = this.extractFillColor(rectTag);

      if (width > 0 && height > 0) {
        if (rx > 0 || ry > 0) {
          // Rounded rectangle
          const segment = this.createRoundedRect(x, y, width, height, rx, ry);
          segment.fill = fill;
          segment.needsFilling = this.isPureRed(fill);
          segments.push(segment);
        } else {
          // Regular rectangle
          segments.push({
            points: [
              { x, y },
              { x: x + width, y },
              { x: x + width, y: y + height },
              { x, y: y + height },
              { x, y }
            ],
            fill,
            needsFilling: this.isPureRed(fill)
          });
        }
      }
    }

    return segments;
  }

  private extractCircles(svgContent: string): PathSegment[] {
    const circleRegex = /<circle[^>]*>/gi;
    const segments: PathSegment[] = [];
    let match;

    while ((match = circleRegex.exec(svgContent)) !== null) {
      const circleTag = match[0];
      const cx = this.extractAttr(circleTag, 'cx', 0);
      const cy = this.extractAttr(circleTag, 'cy', 0);
      const r = this.extractAttr(circleTag, 'r', 0);
      const fill = this.extractFillColor(circleTag);

      if (r > 0) {
        const segment = this.createCircle(cx, cy, r);
        segment.fill = fill;
        segment.needsFilling = this.isPureRed(fill);
        segments.push(segment);
      }
    }

    return segments;
  }

  private extractEllipses(svgContent: string): PathSegment[] {
    const ellipseRegex = /<ellipse[^>]*>/gi;
    const segments: PathSegment[] = [];
    let match;

    while ((match = ellipseRegex.exec(svgContent)) !== null) {
      const ellipseTag = match[0];
      const cx = this.extractAttr(ellipseTag, 'cx', 0);
      const cy = this.extractAttr(ellipseTag, 'cy', 0);
      const rx = this.extractAttr(ellipseTag, 'rx', 0);
      const ry = this.extractAttr(ellipseTag, 'ry', 0);
      const fill = this.extractFillColor(ellipseTag);

      if (rx > 0 && ry > 0) {
        const segment = this.createEllipse(cx, cy, rx, ry);
        segment.fill = fill;
        segment.needsFilling = this.isPureRed(fill);
        segments.push(segment);
      }
    }

    return segments;
  }

  private extractPolylines(svgContent: string): PathSegment[] {
    const polylineRegex = /<polyline[^>]*\spoints=["']([^"']+)["'][^>]*>/gi;
    const segments: PathSegment[] = [];
    let match;

    while ((match = polylineRegex.exec(svgContent)) !== null) {
      const polylineTag = match[0];
      const points = this.parsePoints(match[1]);
      const fill = this.extractFillColor(polylineTag);

      if (points.length > 0) {
        segments.push({
          points,
          fill,
          needsFilling: this.isPureRed(fill)
        });
      }
    }

    return segments;
  }

  private extractPolygons(svgContent: string): PathSegment[] {
    const polygonRegex = /<polygon[^>]*\spoints=["']([^"']+)["'][^>]*>/gi;
    const segments: PathSegment[] = [];
    let match;

    while ((match = polygonRegex.exec(svgContent)) !== null) {
      const polygonTag = match[0];
      const points = this.parsePoints(match[1]);
      const fill = this.extractFillColor(polygonTag);

      if (points.length > 0) {
        // Close the polygon
        points.push({ ...points[0] });
        segments.push({
          points,
          fill,
          needsFilling: this.isPureRed(fill)
        });
      }
    }

    return segments;
  }

  private extractAttr(tag: string, attr: string, defaultValue: number): number {
    const match = tag.match(new RegExp(`${attr}=["']?([^"'\\s]+)`, 'i'));
    return match ? parseFloat(match[1]) : defaultValue;
  }

  private parsePoints(pointsStr: string): Point[] {
    const coords = pointsStr.trim().split(/[\s,]+/).map(parseFloat);
    const points: Point[] = [];

    for (let i = 0; i < coords.length - 1; i += 2) {
      points.push({
        x: coords[i],
        y: coords[i + 1]
      });
    }

    return points;
  }

  private createCircle(cx: number, cy: number, r: number, segments = 128): PathSegment {
    const points: Point[] = [];

    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * 2 * Math.PI;
      points.push({
        x: cx + r * Math.cos(angle),
        y: cy + r * Math.sin(angle)
      });
    }

    return { points };
  }

  private createEllipse(cx: number, cy: number, rx: number, ry: number, segments = 128): PathSegment {
    const points: Point[] = [];

    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * 2 * Math.PI;
      points.push({
        x: cx + rx * Math.cos(angle),
        y: cy + ry * Math.sin(angle)
      });
    }

    return { points };
  }

  private createRoundedRect(
    x: number, y: number,
    width: number, height: number,
    rx: number, ry: number,
    segments = 8
  ): PathSegment {
    const points: Point[] = [];

    // Clamp radii
    rx = Math.min(rx, width / 2);
    ry = Math.min(ry, height / 2);

    // Top side (left to right)
    points.push({ x: x + rx, y });
    points.push({ x: x + width - rx, y });

    // Top-right corner
    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI / 2;
      points.push({
        x: x + width - rx + rx * Math.sin(angle),
        y: y + ry - ry * Math.cos(angle)
      });
    }

    // Right side (top to bottom)
    points.push({ x: x + width, y: y + ry });
    points.push({ x: x + width, y: y + height - ry });

    // Bottom-right corner
    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI / 2;
      points.push({
        x: x + width - rx + rx * Math.cos(angle),
        y: y + height - ry + ry * Math.sin(angle)
      });
    }

    // Bottom side (right to left)
    points.push({ x: x + width - rx, y: y + height });
    points.push({ x: x + rx, y: y + height });

    // Bottom-left corner
    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI / 2;
      points.push({
        x: x + rx - rx * Math.sin(angle),
        y: y + height - ry + ry * Math.cos(angle)
      });
    }

    // Left side (bottom to top)
    points.push({ x, y: y + height - ry });
    points.push({ x, y: y + ry });

    // Top-left corner
    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI / 2;
      points.push({
        x: x + rx - rx * Math.cos(angle),
        y: y + ry - ry * Math.sin(angle)
      });
    }

    // Close the path
    points.push({ x: x + rx, y });

    return { points };
  }
}

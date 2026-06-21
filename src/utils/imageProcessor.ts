/**
 * Image processing utilities for Aponji Color by Number
 */

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface PixelData {
  r: number;
  g: number;
  b: number;
  colorId: number; // 1-indexed
  colorRgb: string; // "rgb(r,g,b)"
}

export interface PaletteColor {
  id: number;
  rgb: string;
  r: number;
  g: number;
  b: number;
  hex: string;
  count: number;
}

/**
 * Converts r, g, b values to hex string
 */
export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (c: number) => {
    const hex = Math.max(0, Math.min(255, Math.round(c))).toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  };
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Calculates Euclidean distance between two colors
 */
function colorDistance(c1: RGB, c2: RGB): number {
  return Math.sqrt(
    Math.pow(c1.r - c2.r, 2) +
    Math.pow(c1.g - c2.g, 2) +
    Math.pow(c1.b - c2.b, 2)
  );
}

/**
 * Quantizes image pixels using K-Means Clustering for gorgeous palettes
 */
export function quantizeColors(pixels: RGB[], k: number): { centroids: RGB[]; assignments: number[] } {
  if (pixels.length === 0) {
    return { centroids: [], assignments: [] };
  }

  // Auto detect number of colors if k <= 0
  let targetK = k;
  if (targetK <= 0) {
    // 1. Count color occurrences
    const colorCounts: { r: number; g: number; b: number; count: number }[] = [];
    pixels.forEach(p => {
      const match = colorCounts.find(c => c.r === p.r && c.g === p.g && c.b === p.b);
      if (match) {
        match.count++;
      } else {
        colorCounts.push({ r: p.r, g: p.g, b: p.b, count: 1 });
      }
    });

    // Sort by frequency descending
    colorCounts.sort((a, b) => b.count - a.count);

    // Greedy merge colors that are visually close to identify distinct colors
    const distinctCentroids: RGB[] = [];
    const mergeThreshold = 22; // RGB Euclidean distance threshold

    for (const item of colorCounts) {
      if (distinctCentroids.length >= 32) break; // Sane limit for coloring book worksheets
      const isClose = distinctCentroids.some(c => {
        const dist = Math.sqrt(
          Math.pow(c.r - item.r, 2) +
          Math.pow(c.g - item.g, 2) +
          Math.pow(c.b - item.b, 2)
        );
        return dist < mergeThreshold;
      });
      if (!isClose) {
        distinctCentroids.push({ r: item.r, g: item.g, b: item.b });
      }
    }

    targetK = Math.max(2, distinctCentroids.length);
  }

  // Handle case where we have fewer unique colors than targetK
  const uniquePixelsMap: Record<string, RGB> = {};
  pixels.forEach(p => {
    const key = `${p.r},${p.g},${p.b}`;
    uniquePixelsMap[key] = p;
  });
  const uniquePixels = Object.values(uniquePixelsMap);

  const finalK = Math.min(targetK, uniquePixels.length, pixels.length);
  
  // 1. Initialize centroids by picking unique pixels spaced out or randomly
  let centroids: RGB[] = [];
  if (uniquePixels.length <= finalK) {
    centroids = [...uniquePixels];
  } else {
    // Select first centroid deterministically to keep generated swatches stable
    centroids.push(uniquePixels[0]);
    
    // Select remaining centroids using k-means++-style distance distribution
    while (centroids.length < finalK) {
      let maxDist = -1;
      let nextCentroid = uniquePixels[0];
      
      for (const p of uniquePixels) {
        // Find distance to closest existing centroid
        let minDistToCentroid = Infinity;
        for (const c of centroids) {
          const dist = colorDistance(p, c);
          if (dist < minDistToCentroid) {
            minDistToCentroid = dist;
          }
        }
        
        // Find pixel with maximum distance to its closest centroid
        if (minDistToCentroid > maxDist) {
          maxDist = minDistToCentroid;
          nextCentroid = p;
        }
      }
      centroids.push(nextCentroid);
    }
  }

  // 2. Iterate K-Means (10 iterations is extremely fast and converges beautifully for small pixel counts)
  let assignments: number[] = new Array(pixels.length).fill(0);
  const maxIterations = 10;
  
  for (let iter = 0; iter < maxIterations; iter++) {
    // Phase 1: Assign pixels to closest centroid
    let changed = false;
    for (let i = 0; i < pixels.length; i++) {
      const p = pixels[i];
      let minDist = Infinity;
      let bestCentroidIdx = 0;
      
      for (let j = 0; j < centroids.length; j++) {
        const dist = colorDistance(p, centroids[j]);
        if (dist < minDist) {
          minDist = dist;
          bestCentroidIdx = j;
        }
      }
      
      if (assignments[i] !== bestCentroidIdx) {
        assignments[i] = bestCentroidIdx;
        changed = true;
      }
    }
    
    if (!changed && iter > 0) break; // converged
    
    // Phase 2: Compute new centroids
    const sumR = new Array(centroids.length).fill(0);
    const sumG = new Array(centroids.length).fill(0);
    const sumB = new Array(centroids.length).fill(0);
    const count = new Array(centroids.length).fill(0);
    
    for (let i = 0; i < pixels.length; i++) {
      const p = pixels[i];
      const clusterIdx = assignments[i];
      sumR[clusterIdx] += p.r;
      sumG[clusterIdx] += p.g;
      sumB[clusterIdx] += p.b;
      count[clusterIdx]++;
    }
    
    for (let j = 0; j < centroids.length; j++) {
      if (count[j] > 0) {
        centroids[j] = {
          r: Math.round(sumR[j] / count[j]),
          g: Math.round(sumG[j] / count[j]),
          b: Math.round(sumB[j] / count[j])
        };
      }
    }
  }

  return { centroids, assignments };
}

/**
 * Sorts palette colors logically (by Lightness or Hue) to make visual coloring seamless and structured.
 */
export function sortPalette(palette: PaletteColor[]): PaletteColor[] {
  // Simple brightness sorting is very intuitive for coloring templates
  return [...palette].sort((a, b) => {
    const lumA = 0.299 * a.r + 0.587 * a.g + 0.114 * a.b;
    const lumB = 0.299 * b.r + 0.587 * b.g + 0.114 * b.b;
    // Darkest first, or Lightest first. Let's do Darkest to Lightest
    return lumA - lumB;
  });
}

/**
 * Processes an Image element into Pixels and Palette based on size and target color count
 */
export function processImageToGrid(
  img: HTMLImageElement,
  size: number,
  targetColorCount: number
): { pixels: PixelData[]; palette: PaletteColor[] } {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  
  if (!ctx) {
    throw new Error('Canvas context could not be created');
  }
  
  canvas.width = size;
  canvas.height = size;
  
  // Draw the image scaled to our pixel grid
  ctx.drawImage(img, 0, 0, size, size);
  
  const imgData = ctx.getImageData(0, 0, size, size).data;
  const rawPixels: RGB[] = [];
  
  for (let i = 0; i < size * size; i++) {
    const idx = i * 4;
    rawPixels.push({
      r: imgData[idx],
      g: imgData[idx + 1],
      b: imgData[idx + 2]
    });
  }
  
  // Custom Quantize
  const { centroids, assignments } = quantizeColors(rawPixels, targetColorCount);
  
  // Build initial palette
  let initialPalette: PaletteColor[] = centroids.map((c, index) => {
    // Count how many pixels have this color
    const count = assignments.filter(a => a === index).length;
    return {
      id: index + 1, // temporary ID
      r: c.r,
      g: c.g,
      b: c.b,
      rgb: `rgb(${c.r},${c.g},${c.b})`,
      hex: rgbToHex(c.r, c.g, c.b),
      count
    };
  });
  
  // Sort palette for professional flow
  const sortedPalette = sortPalette(initialPalette);
  
  // Create a mapping from old cluster index to new sorted palette ID
  const mapOldIndexToSortedId: Record<number, number> = {};
  sortedPalette.forEach((sortedColor, sortedIndex) => {
    // Find original cluster index that matches this RGB
    const oldIndex = initialPalette.findIndex(
      p => p.r === sortedColor.r && p.g === sortedColor.g && p.b === sortedColor.b
    );
    if (oldIndex !== -1) {
      mapOldIndexToSortedId[oldIndex] = sortedIndex + 1; // 1-indexed
    }
  });
  
  // Redo sorted palette items with proper 1-based index order
  const finalPalette: PaletteColor[] = sortedPalette.map((color, index) => ({
    ...color,
    id: index + 1
  }));
  
  // Map pixels to active ID
  const finalPixels: PixelData[] = rawPixels.map((p, i) => {
    const originalClusterIdx = assignments[i];
    const colorId = mapOldIndexToSortedId[originalClusterIdx] || 1;
    const finalColor = finalPalette[colorId - 1];
    
    return {
      r: p.r,
      g: p.g,
      b: p.b,
      colorId,
      colorRgb: finalColor.rgb
    };
  });
  
  return {
    pixels: finalPixels,
    palette: finalPalette
  };
}

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ZoomIn, 
  ZoomOut, 
  Maximize, 
  RotateCcw, 
  Grid, 
  Paintbrush, 
  Printer, 
  Download, 
  Sparkles, 
  Check, 
  Info, 
  AlertTriangle, 
  Eye, 
  EyeOff,
  Sliders,
  CheckCircle as CheckCircle2,
  FileText,
  Image as ImageIcon
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { PixelData, PaletteColor } from '../utils/imageProcessor';

interface ColoringBoardProps {
  pixels: PixelData[];
  palette: PaletteColor[];
  size: number;
  selectedColorId: number;
  setSelectedColorId?: (id: number) => void;
  paintedCells: Record<number, boolean>; // key: pixel index, value: true if correctly colored
  onPaint: (pixelIndex: number, colorId: number) => boolean; // returns true if paint was successful
  onFillAll: () => void;
  onReset: () => void;
  language: 'bn' | 'en';
  uploadedImageSrc: string | null;
  cellBorderType?: 'none' | 'thin' | 'thick' | 'glowing';
  setCellBorderType?: (type: 'none' | 'thin' | 'thick' | 'glowing') => void;
  isAutoPickMode?: boolean;
  setIsAutoPickMode?: (mode: boolean) => void;
  showGridLines?: boolean;
  setShowGridLines?: (show: boolean) => void;
  isFinishedMode?: boolean;
  setIsFinishedMode?: (finished: boolean) => void;
  credits?: number;
  deductCredits?: (amount: number, descriptionEn: string, descriptionBn: string) => Promise<boolean> | boolean;
  openPayCenter?: () => void;
}

export const ColoringBoard: React.FC<ColoringBoardProps> = ({
  pixels,
  palette,
  size,
  selectedColorId,
  setSelectedColorId,
  paintedCells,
  onPaint,
  onFillAll,
  onReset,
  language,
  uploadedImageSrc,
  cellBorderType: cellBorderTypeProp,
  setCellBorderType: setCellBorderTypeProp,
  isAutoPickMode: isAutoPickModeProp,
  setIsAutoPickMode: setIsAutoPickModeProp,
  showGridLines: showGridLinesProp,
  setShowGridLines: setShowGridLinesProp,
  isFinishedMode: isFinishedModeProp,
  setIsFinishedMode: setIsFinishedModeProp,
  credits,
  deductCredits,
  openPayCenter
}) => {
  const [zoom, setZoom] = useState<number>(1);
  const [localIsFinishedMode, localSetIsFinishedMode] = useState<boolean>(false);
  const [localIsAutoPickMode, localSetIsAutoPickMode] = useState<boolean>(true);
  const [localShowGridLines, localSetShowGridLines] = useState<boolean>(true);
  const [localCellBorderType, localSetCellBorderType] = useState<'none' | 'thin' | 'thick' | 'glowing'>('thin');

  const isFinishedMode = isFinishedModeProp !== undefined ? isFinishedModeProp : localIsFinishedMode;
  const setIsFinishedMode = setIsFinishedModeProp !== undefined ? setIsFinishedModeProp : localSetIsFinishedMode;

  const isAutoPickMode = isAutoPickModeProp !== undefined ? isAutoPickModeProp : localIsAutoPickMode;
  const setIsAutoPickMode = setIsAutoPickModeProp !== undefined ? setIsAutoPickModeProp : localSetIsAutoPickMode;

  const showGridLines = showGridLinesProp !== undefined ? showGridLinesProp : localShowGridLines;
  const setShowGridLines = setShowGridLinesProp !== undefined ? setShowGridLinesProp : localSetShowGridLines;

  const cellBorderType = cellBorderTypeProp !== undefined ? cellBorderTypeProp : localCellBorderType;
  const setCellBorderType = setCellBorderTypeProp !== undefined ? setCellBorderTypeProp : localSetCellBorderType;



  const [cellShape, setCellShape] = useState<'rectangle' | 'polygon' | 'circle'>(() => {
    const saved = localStorage.getItem('aponji_cell_shape');
    return (saved as 'rectangle' | 'polygon' | 'circle') || 'rectangle';
  });

  useEffect(() => {
    localStorage.setItem('aponji_cell_shape', cellShape);
  }, [cellShape]);

  const handleCreditAction = async (cost: number, descEn: string, descBn: string, action: () => void) => {
    if (deductCredits) {
      const success = await deductCredits(cost, descEn, descBn);
      if (success) {
        action();
      } else if (openPayCenter) {
        openPayCenter();
      }
    } else {
      action();
    }
  };

  const [isTuningPanelOpen, setIsTuningPanelOpen] = useState<boolean>(false);

  const [rulerDotGap, setRulerDotGap] = useState<number>(() => {
    const saved = localStorage.getItem('aponji_ruler_dot_gap');
    return saved ? parseInt(saved, 10) : 20;
  });

  const [rulerDotSize, setRulerDotSize] = useState<number>(() => {
    const saved = localStorage.getItem('aponji_ruler_dot_size');
    return saved ? parseFloat(saved) : 1.2;
  });

  const [rulerStrokeWidth, setRulerStrokeWidth] = useState<number>(() => {
    const saved = localStorage.getItem('aponji_ruler_stroke_width');
    return saved ? parseFloat(saved) : 1.0;
  });

  const [showCoordinateRulers, setShowCoordinateRulers] = useState<boolean>(() => {
    const saved = localStorage.getItem('aponji_show_coordinate_rulers');
    return saved !== 'false';
  });

  const [rulerFontSize, setRulerFontSize] = useState<number>(() => {
    const saved = localStorage.getItem('aponji_ruler_font_size');
    return saved ? parseInt(saved, 10) : 11;
  });

  const [cellSize, setCellSize] = useState<number>(() => {
    const saved = localStorage.getItem('aponji_cell_display_size');
    return saved ? parseInt(saved, 10) : 16;
  });

  const [allowClickColoring, setAllowClickColoring] = useState<boolean>(() => {
    const saved = localStorage.getItem('aponji_allow_click_coloring');
    return saved !== 'false';
  });

  const boardSize = size * cellSize;

  useEffect(() => {
    localStorage.setItem('aponji_ruler_dot_gap', rulerDotGap.toString());
  }, [rulerDotGap]);

  useEffect(() => {
    localStorage.setItem('aponji_ruler_dot_size', rulerDotSize.toString());
  }, [rulerDotSize]);

  useEffect(() => {
    localStorage.setItem('aponji_ruler_stroke_width', rulerStrokeWidth.toString());
  }, [rulerStrokeWidth]);

  useEffect(() => {
    localStorage.setItem('aponji_show_coordinate_rulers', showCoordinateRulers.toString());
  }, [showCoordinateRulers]);

  useEffect(() => {
    localStorage.setItem('aponji_ruler_font_size', rulerFontSize.toString());
  }, [rulerFontSize]);

  useEffect(() => {
    localStorage.setItem('aponji_cell_display_size', cellSize.toString());
  }, [cellSize]);

  useEffect(() => {
    localStorage.setItem('aponji_allow_click_coloring', allowClickColoring.toString());
  }, [allowClickColoring]);

  const [hoveredCell, setHoveredCell] = useState<number | null>(null);
  const hoveredRow = (hoveredCell !== null && hoveredCell !== undefined) ? Math.floor(hoveredCell / size) : null;
  const hoveredCol = (hoveredCell !== null && hoveredCell !== undefined) ? (hoveredCell % size) : null;
  const [errorCell, setErrorCell] = useState<number | null>(null); // cell currently experiencing color error
  const [isDragging, setIsDragging] = useState<boolean>(false);
  
  // Custom panning offsets
  const [panX, setPanX] = useState<number>(0);
  const [panY, setPanY] = useState<number>(0);
  const dragStart = useRef({ x: 0, y: 0 });
  const boardContainerRef = useRef<HTMLDivElement>(null);
  const [isSpacePressed, setIsSpacePressed] = useState<boolean>(false);

  // Keyboard shortcut to hold Space for panning
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setIsSpacePressed(true);
        e.preventDefault();
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setIsSpacePressed(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Recenter pan on zoom reset
  const handleRecenter = () => {
    setZoom(1);
    setPanX(0);
    setPanY(0);
  };

  const handleZoomIn = () => {
    setZoom(prev => Math.min(prev + 0.5, 5));
  };

  const handleZoomOut = () => {
    setZoom(prev => {
      const next = Math.max(prev - 0.5, 1);
      if (next === 1) {
        setPanX(0);
        setPanY(0);
      }
      return next;
    });
  };

  // Mouse/Touch Drag Handlers for Panning and Continuous Painting
  const handleMouseDown = (e: React.MouseEvent, index: number) => {
    if (isSpacePressed || zoom > 1 && e.button === 0 && e.shiftKey) {
      // Pan mode
      setIsDragging(true);
      dragStart.current = { x: e.clientX - panX, y: e.clientY - panY };
    } else {
      // Normal painting mode
      setIsDragging(true);
      attemptPaint(index);
    }
  };

  const handleMouseMove = (e: React.MouseEvent, index: number) => {
    if (isDragging) {
      if (isSpacePressed || (zoom > 1 && e.shiftKey)) {
        // Pan
        setPanX(e.clientX - dragStart.current.x);
        setPanY(e.clientY - dragStart.current.y);
      } else {
        // Continuous Drag Coloring
        attemptPaint(index);
      }
    }
    setHoveredCell(index);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const attemptPaint = (index: number) => {
    if (!allowClickColoring) return;
    if (index >= 0 && index < pixels.length && !paintedCells[index]) {
      const cellColorId = pixels[index].colorId;
      
      if (isAutoPickMode && setSelectedColorId) {
        // Automatically take the color ID from the cell itself
        setSelectedColorId(cellColorId);
        onPaint(index, cellColorId);
      } else {
        // Normal Manual match Mode
        const correct = onPaint(index, selectedColorId);
        if (!correct) {
          // Show temporary error animation on the target cell
          setErrorCell(index);
          setTimeout(() => {
            setErrorCell(prev => prev === index ? null : prev);
          }, 500);
        }
      }
    }
  };

  // Touch Handlers for mobile device painting & scrolling
  const handleTouchStart = (e: React.TouchEvent, index: number) => {
    // If zoomed, touch interactions can do painting directly, or let user scroll
    setIsDragging(true);
    attemptPaint(index);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (isDragging && e.touches.length === 1) {
      const touch = e.touches[0];
      const element = document.elementFromPoint(touch.clientX, touch.clientY);
      if (element) {
        const indexAttr = element.getAttribute('data-cell-index');
        if (indexAttr !== null) {
          const index = parseInt(indexAttr, 10);
          attemptPaint(index);
        }
      }
    }
  };

  // 1. Download SVG (Blank Outline with Numbers)
  const downloadOutline = () => {
    const scale = 20; // Size of each cell in SVG pixels
    const svgWidth = size * scale;
    const svgHeight = size * scale;
    
    let svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="${svgWidth}" height="${svgHeight}" viewBox="0 0 ${svgWidth} ${svgHeight}" style="background-color: white;">`;
    
    // Draw cells
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = y * size + x;
        const pixel = pixels[idx];
        const cellX = x * scale;
        const cellY = y * scale;
        
        let strokeColor = '#D1D5DB';
        let strokeWidth = '0.5';
        if (cellBorderType === 'thick') {
          strokeColor = '#1A1A1A';
          strokeWidth = '1.2';
        } else if (cellBorderType === 'glowing') {
          strokeColor = '#10B981';
          strokeWidth = '0.8';
        } else if (cellBorderType === 'none') {
          strokeColor = 'none';
        }

        // Border rect
        svgContent += `\n  <rect x="${cellX}" y="${cellY}" width="${scale}" height="${scale}" fill="none" stroke="${strokeColor}" stroke-width="${strokeWidth}" />`;
        
        // Number label (small and clean)
        svgContent += `\n  <text x="${cellX + scale/2}" y="${cellY + scale/2 + 2}" font-family="monospace" font-size="6" font-weight="bold" fill="#6B7280" text-anchor="middle" dominant-baseline="middle">${pixel.colorId}</text>`;
      }
    }
    
    svgContent += '\n</svg>';
    
    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `aponji-outline-${size}x${size}.svg`;
    document.body.appendChild(link);
    try {
      link.click();
    } catch (e) {
      console.error(e);
    }
    document.body.removeChild(link);
  };

  // 1b. Download PDF (Blank Outline Map with Numbers for printing)
  const downloadOutlinePDF = () => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      doc.setTextColor(0, 0, 0);
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(14);
      doc.text(
        language === 'bn' 
          ? `ব্ল্যাঙ্ক পিক্সেল আউটলাইন শিট (${size}x${size})` 
          : `Blank Pixel Outline Worksheet (${size}x${size})`, 
        pageWidth / 2, 20, 
        { align: 'center' }
      );

      const gStartX = 15;
      const gStartY = 28;
      const gWidth = pageWidth - 30; // 180mm standard square
      const cellW = gWidth / size;

      doc.setDrawColor(26, 26, 26);
      doc.setLineWidth(1.5);
      doc.rect(gStartX, gStartY, gWidth, gWidth, 'S');

      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const idx = y * size + x;
          const pixel = pixels[idx];
          const cx = gStartX + x * cellW;
          const cy = gStartY + y * cellW;

          let sColor = 180;
          let sWidth = 0.1;
          if (cellBorderType === 'thick') {
            sColor = 40;
            sWidth = 0.45;
          } else if (cellBorderType === 'glowing') {
            sColor = 80;
            sWidth = 0.25;
          }

          doc.setDrawColor(sColor, sColor, sColor);
          doc.setLineWidth(sWidth);

          if (cellShape === 'polygon') {
            const v0x = cx + cellW * 0.5, v0y = cy + cellW * 0.02;
            const v1x = cx + cellW * 0.98, v1y = cy + cellW * 0.25;
            const v2x = cx + cellW * 0.98, v2y = cy + cellW * 0.75;
            const v3x = cx + cellW * 0.5, v3y = cy + cellW * 0.98;
            const v4x = cx + cellW * 0.02, v4y = cy + cellW * 0.75;
            const v5x = cx + cellW * 0.02, v5y = cy + cellW * 0.25;
            
            doc.line(v0x, v0y, v1x, v1y);
            doc.line(v1x, v1y, v2x, v2y);
            doc.line(v2x, v2y, v3x, v3y);
            doc.line(v3x, v3y, v4x, v4y);
            doc.line(v4x, v4y, v5x, v5y);
            doc.line(v5x, v5y, v0x, v0y);
          } else if (cellShape === 'circle') {
            doc.circle(cx + cellW / 2, cy + cellW / 2, cellW / 2 * 0.98, 'S');
          } else {
            doc.rect(cx, cy, cellW, cellW, 'S');
          }

          // Number Label
          doc.setFont('Helvetica', 'bold');
          doc.setFontSize(cellW * 1.55);
          doc.setTextColor(110, 110, 110);
          doc.text(
            pixel.colorId.toString(),
            cx + cellW / 2,
            cy + cellW / 2 + (cellW * 0.25),
            { align: 'center' }
          );
        }
      }

      try {
        doc.save(`aponji-blank-outline.pdf`);
      } catch (err) {
        console.error("PDF save blocked", err);
      }
      const pdfBlob = doc.output('blob');
    } catch (e) {
      console.error(e);
    }
  };

  // 2. Download SVG (Full Colored Pixel Art Masterpiece)
  const downloadColoredSVG = () => {
    const scale = 20;
    const svgWidth = size * scale;
    const svgHeight = size * scale;
    
    let svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="${svgWidth}" height="${svgHeight}" viewBox="0 0 ${svgWidth} ${svgHeight}" style="background-color: white;">`;
    
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = y * size + x;
        const pixel = pixels[idx];
        const cellX = x * scale;
        const cellY = y * scale;
        
        let strokeColor = '#1A1A1A';
        let strokeWidth = '0.3';
        if (cellBorderType === 'none') {
          strokeColor = 'none';
          strokeWidth = '0';
        } else if (cellBorderType === 'thick') {
          strokeColor = '#000000';
          strokeWidth = '0.8';
        } else if (cellBorderType === 'glowing') {
          strokeColor = '#10B981';
          strokeWidth = '0.5';
        }
        
        const matchedColor = palette.find(c => c.id === pixel.colorId) || {
          r: pixel.r,
          g: pixel.g,
          b: pixel.b,
          rgb: pixel.colorRgb
        };

        const luma = 0.299 * matchedColor.r + 0.587 * matchedColor.g + 0.114 * matchedColor.b;
        const textCol = luma < 135 ? '#FFFFFF' : '#1A1A1A';
        
        if (cellShape === 'polygon') {
          const v0 = `${cellX + scale * 0.5},${cellY + scale * 0.02}`;
          const v1 = `${cellX + scale * 0.98},${cellY + scale * 0.25}`;
          const v2 = `${cellX + scale * 0.98},${cellY + scale * 0.75}`;
          const v3 = `${cellX + scale * 0.5},${cellY + scale * 0.98}`;
          const v4 = `${cellX + scale * 0.02},${cellY + scale * 0.75}`;
          const v5 = `${cellX + scale * 0.02},${cellY + scale * 0.25}`;
          
          svgContent += `\n  <polygon points="${v0} ${v1} ${v2} ${v3} ${v4} ${v5}" fill="${matchedColor.rgb}" stroke="${strokeColor}" stroke-width="${strokeWidth}" />`;
          svgContent += `\n  <text x="${cellX + scale/2}" y="${cellY + scale/2 + 1}" font-family="monospace" font-size="6" font-weight="bold" fill="${textCol}" text-anchor="middle" dominant-baseline="middle">${pixel.colorId}</text>`;
        } else if (cellShape === 'circle') {
          svgContent += `\n  <circle cx="${cellX + scale/2}" cy="${cellY + scale/2}" r="${scale * 0.48}" fill="${matchedColor.rgb}" stroke="${strokeColor}" stroke-width="${strokeWidth}" />`;
          svgContent += `\n  <text x="${cellX + scale/2}" y="${cellY + scale/2 + 1}" font-family="monospace" font-size="6" font-weight="bold" fill="${textCol}" text-anchor="middle" dominant-baseline="middle">${pixel.colorId}</text>`;
        } else {
          // Rectangle
          svgContent += `\n  <rect x="${cellX}" y="${cellY}" width="${scale}" height="${scale}" fill="${matchedColor.rgb}" stroke="${strokeColor}" stroke-width="${strokeWidth}" />`;
          svgContent += `\n  <text x="${cellX + scale/2}" y="${cellY + scale/2 + 1}" font-family="monospace" font-size="6" font-weight="bold" fill="${textCol}" text-anchor="middle" dominant-baseline="middle">${pixel.colorId}</text>`;
        }
      }
    }
    
    svgContent += '\n</svg>';
    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `aponji-colored-art-${size}x${size}.svg`;
    document.body.appendChild(link);
    try {
      link.click();
    } catch (e) {
      console.error(e);
    }
    document.body.removeChild(link);
  };

  // 3. Download SVG (Separate Swatch Colors Only)
  const downloadSwatchesSVG = () => {
    const colCount = 6;
    const rowCount = Math.ceil(palette.length / colCount);
    const boxSize = 70;
    const spacing = 30;
    const padding = 40;
    const svgWidth = colCount * (boxSize + spacing) - spacing + padding * 2;
    const svgHeight = rowCount * (boxSize + spacing) - spacing + padding * 2 + 60;
    
    let svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="${svgWidth}" height="${svgHeight}" viewBox="0 0 ${svgWidth} ${svgHeight}" style="background-color: #FAF9F6; font-family: monospace;">`;
    
    // Outer border
    svgContent += `\n  <rect x="0" y="0" width="${svgWidth}" height="${svgHeight}" fill="#FAF9F6" stroke="#1A1A1A" stroke-width="4" />`;
    svgContent += `\n  <text x="${svgWidth / 2}" y="45" font-family="'Space Grotesk', sans-serif" font-size="18" font-weight="extrabold" fill="#1A1A1A" text-anchor="middle">APONJI SEPARATE COLOR SWATCHES</text>`;
    svgContent += `\n  <line x1="30" y1="65" x2="${svgWidth - 30}" y2="65" stroke="#1A1A1A" stroke-width="2" />`;
    
    palette.forEach((color, pIdx) => {
      const row = Math.floor(pIdx / colCount);
      const col = pIdx % colCount;
      const x = padding + col * (boxSize + spacing);
      const y = padding + 75 + row * (boxSize + spacing);
      
      // Swatch color block card
      svgContent += `\n  <rect x="${x}" y="${y}" width="${boxSize}" height="${boxSize}" rx="12" fill="${color.rgb}" stroke="#1A1A1A" stroke-width="2" />`;
      
      // Number identification badge inside color block
      svgContent += `\n  <circle cx="${x + boxSize / 2}" cy="${y + boxSize / 2}" r="14" fill="#FFFFFF" stroke="#1A1A1A" stroke-width="1.5" />`;
      svgContent += `\n  <text x="${x + boxSize / 2}" y="${y + boxSize / 2 + 1}" font-family="monospace" font-size="12" font-weight="black" fill="#1A1A1A" text-anchor="middle" dominant-baseline="middle">${color.id}</text>`;
      
      // Label describing the RGB value of separate color
      svgContent += `\n  <text x="${x + boxSize / 2}" y="${y + boxSize + 16}" font-family="monospace" font-size="10" font-weight="bold" fill="#4B5563" text-anchor="middle">${color.hex.toUpperCase()}</text>`;
    });
    
    svgContent += '\n</svg>';
    
    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `aponji-separate-colors.svg`;
    document.body.appendChild(link);
    try {
      link.click();
    } catch (e) {
      console.error(e);
    }
    document.body.removeChild(link);
  };

  // 4. Download JPEG/PNG of current masterpiece
  const downloadMasterpiece = () => {
    const canvas = document.createElement('canvas');
    const scaleFactor = 32; // Make result nice and crisp
    canvas.width = size * scaleFactor;
    canvas.height = size * scaleFactor;
    const ctx = canvas.getContext('2d');
    
    if (ctx) {
      ctx.imageSmoothingEnabled = false; // keep classic pixelized retro feeling
      
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const idx = y * size + x;
          const pixel = pixels[idx];
          const isPainted = paintedCells[idx] || isFinishedMode;
          
          const matchedColor = palette.find(c => c.id === pixel.colorId) || {
            r: pixel.r,
            g: pixel.g,
            b: pixel.b,
            rgb: pixel.colorRgb
          };
          
          const cx = x * scaleFactor;
          const cy = y * scaleFactor;
          
          ctx.fillStyle = isPainted ? matchedColor.rgb : '#FFFFFF';
          
          if (cellShape === 'polygon') {
            ctx.beginPath();
            ctx.moveTo(cx + scaleFactor * 0.5, cy + scaleFactor * 0.02);
            ctx.lineTo(cx + scaleFactor * 0.98, cy + scaleFactor * 0.25);
            ctx.lineTo(cx + scaleFactor * 0.98, cy + scaleFactor * 0.75);
            ctx.lineTo(cx + scaleFactor * 0.5, cy + scaleFactor * 0.98);
            ctx.lineTo(cx + scaleFactor * 0.02, cy + scaleFactor * 0.75);
            ctx.lineTo(cx + scaleFactor * 0.02, cy + scaleFactor * 0.25);
            ctx.closePath();
            ctx.fill();
            
            let bColor = '#E5E7EB';
            if (cellBorderType === 'thick') bColor = '#1A1A1A';
            if (cellBorderType === 'glowing') bColor = '#10B981';
            
            if (cellBorderType !== 'none') {
              ctx.strokeStyle = bColor;
              ctx.lineWidth = cellBorderType === 'thick' ? 2 : 1;
              ctx.stroke();
            }
            
            // Draw color ID text label
            const luma = 0.299 * matchedColor.r + 0.587 * matchedColor.g + 0.114 * matchedColor.b;
            const textCol = isPainted ? (luma < 135 ? '#FFFFFF' : '#1A1A1A') : '#9CA3AF';
            ctx.fillStyle = textCol;
            ctx.font = `${scaleFactor * 0.35}px monospace`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(pixel.colorId.toString(), cx + scaleFactor/2, cy + scaleFactor/2);
          } else if (cellShape === 'circle') {
            ctx.beginPath();
            ctx.arc(cx + scaleFactor / 2, cy + scaleFactor / 2, scaleFactor / 2 - 0.5, 0, 2 * Math.PI);
            ctx.closePath();
            ctx.fill();
            
            let bColor = '#E5E7EB';
            if (cellBorderType === 'thick') bColor = '#1A1A1A';
            if (cellBorderType === 'glowing') bColor = '#10B981';
            
            if (cellBorderType !== 'none') {
              ctx.strokeStyle = bColor;
              ctx.lineWidth = cellBorderType === 'thick' ? 2 : 1;
              ctx.stroke();
            }
            
            // Draw color ID text label
            const luma = 0.299 * matchedColor.r + 0.587 * matchedColor.g + 0.114 * matchedColor.b;
            const textCol = isPainted ? (luma < 135 ? '#FFFFFF' : '#1A1A1A') : '#9CA3AF';
            ctx.fillStyle = textCol;
            ctx.font = `${scaleFactor * 0.35}px monospace`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(pixel.colorId.toString(), cx + scaleFactor/2, cy + scaleFactor/2);
          } else {
            // Rectangle mode (standard square)
            ctx.fillRect(cx, cy, scaleFactor, scaleFactor);
            
            let bColor = '#E5E7EB';
            if (cellBorderType === 'thick') bColor = '#1A1A1A';
            if (cellBorderType === 'glowing') bColor = '#10B981';
            
            if (cellBorderType !== 'none') {
              ctx.strokeStyle = bColor;
              ctx.lineWidth = cellBorderType === 'thick' ? 2 : 1;
              ctx.strokeRect(cx, cy, scaleFactor, scaleFactor);
            }
            
            // Draw color ID text label
            const luma = 0.299 * matchedColor.r + 0.587 * matchedColor.g + 0.114 * matchedColor.b;
            const textCol = isPainted ? (luma < 135 ? '#FFFFFF' : '#1A1A1A') : '#9CA3AF';
            ctx.fillStyle = textCol;
            ctx.font = `${scaleFactor * 0.35}px monospace`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(pixel.colorId.toString(), cx + scaleFactor/2, cy + scaleFactor/2);
          }
        }
      }
      
      const url = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = url;
      link.download = `aponji-masterpiece.png`;
      document.body.appendChild(link);
      try {
        link.click();
      } catch (e) {
        console.error("Link click blocked", e);
      }
      document.body.removeChild(link);
    }
  };

  // 4b. Download JPEG of current masterpiece
  const downloadMasterpieceJPG = () => {
    const canvas = document.createElement('canvas');
    const scaleFactor = 32; // Make result nice and crisp
    canvas.width = size * scaleFactor;
    canvas.height = size * scaleFactor;
    const ctx = canvas.getContext('2d');
    
    if (ctx) {
      ctx.imageSmoothingEnabled = false; // keep classic pixelized retro feeling
      
      // Set background color to white (for JPEG output)
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const idx = y * size + x;
          const pixel = pixels[idx];
          const isPainted = paintedCells[idx] || isFinishedMode;
          
          const matchedColor = palette.find(c => c.id === pixel.colorId) || {
            r: pixel.r,
            g: pixel.g,
            b: pixel.b,
            rgb: pixel.colorRgb
          };
          
          const cx = x * scaleFactor;
          const cy = y * scaleFactor;
          
          ctx.fillStyle = isPainted ? matchedColor.rgb : '#FFFFFF';
          
          if (cellShape === 'polygon') {
            ctx.beginPath();
            ctx.moveTo(cx + scaleFactor * 0.5, cy + scaleFactor * 0.02);
            ctx.lineTo(cx + scaleFactor * 0.98, cy + scaleFactor * 0.25);
            ctx.lineTo(cx + scaleFactor * 0.98, cy + scaleFactor * 0.75);
            ctx.lineTo(cx + scaleFactor * 0.5, cy + scaleFactor * 0.98);
            ctx.lineTo(cx + scaleFactor * 0.02, cy + scaleFactor * 0.75);
            ctx.lineTo(cx + scaleFactor * 0.02, cy + scaleFactor * 0.25);
            ctx.closePath();
            ctx.fill();
            
            let bColor = '#E5E7EB';
            if (cellBorderType === 'thick') bColor = '#1A1A1A';
            if (cellBorderType === 'glowing') bColor = '#10B981';
            
            if (cellBorderType !== 'none') {
              ctx.strokeStyle = bColor;
              ctx.lineWidth = cellBorderType === 'thick' ? 2 : 1;
              ctx.stroke();
            }
            
            // Draw color ID text label
            const luma = 0.299 * matchedColor.r + 0.587 * matchedColor.g + 0.114 * matchedColor.b;
            const textCol = isPainted ? (luma < 135 ? '#FFFFFF' : '#1A1A1A') : '#9CA3AF';
            ctx.fillStyle = textCol;
            ctx.font = `${scaleFactor * 0.35}px monospace`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(pixel.colorId.toString(), cx + scaleFactor/2, cy + scaleFactor/2);
          } else if (cellShape === 'circle') {
            ctx.beginPath();
            ctx.arc(cx + scaleFactor / 2, cy + scaleFactor / 2, scaleFactor / 2 - 0.5, 0, 2 * Math.PI);
            ctx.closePath();
            ctx.fill();
            
            let bColor = '#E5E7EB';
            if (cellBorderType === 'thick') bColor = '#1A1A1A';
            if (cellBorderType === 'glowing') bColor = '#10B981';
            
            if (cellBorderType !== 'none') {
              ctx.strokeStyle = bColor;
              ctx.lineWidth = cellBorderType === 'thick' ? 2 : 1;
              ctx.stroke();
            }
            
            // Draw color ID text label
            const luma = 0.299 * matchedColor.r + 0.587 * matchedColor.g + 0.114 * matchedColor.b;
            const textCol = isPainted ? (luma < 135 ? '#FFFFFF' : '#1A1A1A') : '#9CA3AF';
            ctx.fillStyle = textCol;
            ctx.font = `${scaleFactor * 0.35}px monospace`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(pixel.colorId.toString(), cx + scaleFactor/2, cy + scaleFactor/2);
          } else {
            // Rectangle mode (standard square)
            ctx.fillRect(cx, cy, scaleFactor, scaleFactor);
            
            let bColor = '#E5E7EB';
            if (cellBorderType === 'thick') bColor = '#1A1A1A';
            if (cellBorderType === 'glowing') bColor = '#10B981';
            
            if (cellBorderType !== 'none') {
              ctx.strokeStyle = bColor;
              ctx.lineWidth = cellBorderType === 'thick' ? 2 : 1;
              ctx.strokeRect(cx, cy, scaleFactor, scaleFactor);
            }
            
            // Draw color ID text label
            const luma = 0.299 * matchedColor.r + 0.587 * matchedColor.g + 0.114 * matchedColor.b;
            const textCol = isPainted ? (luma < 135 ? '#FFFFFF' : '#1A1A1A') : '#9CA3AF';
            ctx.fillStyle = textCol;
            ctx.font = `${scaleFactor * 0.35}px monospace`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(pixel.colorId.toString(), cx + scaleFactor/2, cy + scaleFactor/2);
          }
        }
      }
      
      const url = canvas.toDataURL('image/jpeg', 0.95);
      const link = document.createElement('a');
      link.href = url;
      link.download = `aponji-masterpiece.jpg`;
      document.body.appendChild(link);
      try {
        link.click();
      } catch (e) {
        console.error("Link click blocked", e);
      }
      document.body.removeChild(link);
    }
  };

  // 5. PDF Download - Separate stand-alone swatches list
  const downloadSeparateSwatchesPDF = () => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });
      const pageWidth = doc.internal.pageSize.getWidth();

      // Title
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(16);
      doc.text(language === 'bn' ? 'আলাদা রঙের বিবরণী তালিকা' : 'Separate Color Palette & Swatches Swatchbook', pageWidth / 2, 22, { align: 'center' });
      doc.setFontSize(10);
      doc.setFont('Helvetica', 'normal');
      doc.setTextColor(110, 110, 110);
      doc.text(language === 'bn' ? `রং এর সংখ্যা: ${palette.length}` : `TOTAL SEPARATE COLORS: ${palette.length}`, pageWidth / 2, 28, { align: 'center' });
      
      doc.setDrawColor(26, 26, 26);
      doc.line(15, 33, pageWidth - 15, 33);

      const sX = 18;
      const sY = 40;
      const cardW = 38;
      const cardH = 22;

      palette.forEach((color, idx) => {
        const colIdx = idx % 4;
        const rowIdx = Math.floor(idx / 4);
        const bx = sX + colIdx * (cardW + 5);
        const by = sY + rowIdx * (cardH + 5);

        // draw border card
        doc.setDrawColor(180, 180, 180);
        doc.setFillColor(252, 252, 252);
        doc.rect(bx, by, cardW, cardH, 'FD');

        // color indicator circle
        doc.setFillColor(color.r, color.g, color.b);
        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.3);
        doc.ellipse(bx + 7, by + 11, 4.5, 4.5, 'FD');

        // text id labels
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(0, 0, 0);
        doc.text(`ID: ${color.id}`, bx + 14, by + 9);

        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 100, 100);
        doc.text(color.hex.toUpperCase(), bx + 14, by + 16);
      });

      try {
        doc.save(`aponji-separate-colors-swatchbook.pdf`);
      } catch (err) {
        console.error("PDF save blocked", err);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // 6. PDF Download - Fully colored masterpiece grid
  const downloadColoredPDF = () => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      // Draw Colored Grid centered with no page text
      const gWidth = 170; // 170mm width
      const gStartX = (pageWidth - gWidth) / 2;
      const gStartY = (pageHeight - gWidth) / 2;
      const cellW = gWidth / size;

      // Draw border exactly around the colored grid (no gaps, fits perfectly)
      doc.setDrawColor(26, 26, 26);
      doc.setLineWidth(1.5);
      doc.rect(gStartX, gStartY, gWidth, gWidth, 'S');

      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const idx = y * size + x;
          const pixel = pixels[idx];
          const cx = gStartX + x * cellW;
          const cy = gStartY + y * cellW;

          const matchedColor = palette.find(c => c.id === pixel.colorId) || {
            r: pixel.r,
            g: pixel.g,
            b: pixel.b,
            rgb: pixel.colorRgb
          };

          doc.setFillColor(matchedColor.r, matchedColor.g, matchedColor.b);

          let sColor = 180;
          let sWidth = 0.15;
          if (cellBorderType === 'thick') {
            sColor = 40;
            sWidth = 0.45;
          } else if (cellBorderType === 'glowing') {
            sColor = 80;
            sWidth = 0.25;
          }

          doc.setDrawColor(sColor, sColor, sColor);
          doc.setLineWidth(sWidth);

          if (cellShape === 'polygon') {
            const v0x = cx + cellW * 0.5, v0y = cy + cellW * 0.02;
            const v1x = cx + cellW * 0.98, v1y = cy + cellW * 0.25;
            const v2x = cx + cellW * 0.98, v2y = cy + cellW * 0.75;
            const v3x = cx + cellW * 0.5, v3y = cy + cellW * 0.98;
            const v4x = cx + cellW * 0.02, v4y = cy + cellW * 0.75;
            const v5x = cx + cellW * 0.02, v5y = cy + cellW * 0.25;
            
            // Draw 4 triangles to fill the hexagon
            doc.triangle(v0x, v0y, v1x, v1y, v5x, v5y, 'F');
            doc.triangle(v1x, v1y, v2x, v2y, v5x, v5y, 'F');
            doc.triangle(v5x, v5y, v2x, v2y, v4x, v4y, 'F');
            doc.triangle(v2x, v2y, v3x, v3y, v4x, v4y, 'F');

            if (showGridLines && cellBorderType !== 'none') {
              doc.line(v0x, v0y, v1x, v1y);
              doc.line(v1x, v1y, v2x, v2y);
              doc.line(v2x, v2y, v3x, v3y);
              doc.line(v3x, v3y, v4x, v4y);
              doc.line(v4x, v4y, v5x, v5y);
              doc.line(v5x, v5y, v0x, v0y);
            }
          } else if (cellShape === 'circle') {
            if (showGridLines && cellBorderType !== 'none') {
              doc.circle(cx + cellW / 2, cy + cellW / 2, cellW / 2 * 0.98, 'FD');
            } else {
              doc.circle(cx + cellW / 2, cy + cellW / 2, cellW / 2 * 0.98, 'F');
            }
          } else {
            // Rectangle
            if (showGridLines && cellBorderType !== 'none') {
              doc.rect(cx, cy, cellW, cellW, 'FD');
            } else {
              doc.rect(cx, cy, cellW, cellW, 'F');
            }
          }

          // Compute contrast color for text label
          const luma = 0.299 * matchedColor.r + 0.587 * matchedColor.g + 0.114 * matchedColor.b;
          const labelColor = luma < 135 ? 255 : 30; // White (255) for dark, charcoal (30) for light background

          doc.setFont('Helvetica', 'bold');
          doc.setFontSize(cellW * 1.55);
          doc.setTextColor(labelColor, labelColor, labelColor);
          doc.text(
            pixel.colorId.toString(),
            cx + cellW / 2,
            cy + cellW / 2 + (cellW * 0.25),
            { align: 'center' }
          );
        }
      }
      try {
        doc.save(`aponji-completed-art.pdf`);
      } catch (err) {
        console.error("PDF save blocked", err);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // 7. Complete Bundle Worksheet Activity compilation
  const downloadCompleteWorksheetPDF = () => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      // --- PAGE 1: PREVIEW AND SEPARATE COLORS ---
      // Clean Header (Without page border and filled banner block)
      doc.setTextColor(0, 0, 0);
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(16);
      doc.text(language === 'bn' ? 'পিক্সেল আর্ট কালারিং বুকলেট' : 'Pixel Art Coloring Booklet', pageWidth / 2, 20, { align: 'center' });

      // Left-side: Original Image Reference Guide
      doc.setFontSize(11);
      doc.setTextColor(0, 0, 0);
      doc.text(language === 'bn' ? '১. মূল রেফারেন্স ছবি:' : '1. Original Image Reference:', 15, 38);
      
      let imageY = 43;
      if (uploadedImageSrc) {
        try {
          doc.addImage(uploadedImageSrc, 'PNG', 15, imageY, 70, 70);
        } catch (imgError) {
          console.error("Error adding uploaded image to PDF", imgError);
          // Draw a placeholder box if addImage fails
          doc.setDrawColor(180, 180, 180);
          doc.setLineWidth(0.5);
          doc.rect(15, imageY, 70, 70, 'S');
          doc.text("Reference Image", 50, imageY + 35, { align: 'center' });
        }
      } else {
        // Draw standard preview placeholder text
        doc.setDrawColor(210, 213, 219);
        doc.setLineWidth(0.5);
        doc.rect(15, imageY, 70, 70, 'S');
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(10);
        doc.setTextColor(100, 100, 100);
        doc.text(language === 'bn' ? 'রেফারেন্স ইমেজ' : 'Reference Image', 50, imageY + 35, { align: 'center' });
      }

      // Right-side: Quick description/info
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(26, 26, 26);
      doc.text(language === 'bn' ? 'কাজের নির্দেশিকা:' : 'Guides & Info:', 95, 38);
      
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(60, 60, 60);

      const bulletPointsBn = [
        '- প্রতিটি সংখ্যা একটি নির্দিষ্ট রঙের প্যালেটের সাথে যুক্ত।',
        '- নিচের রঙের টেবিল থেকে নম্বর অনুযায়ী আপনার পেন্সিল বেছে নিন।',
        '- পরবর্তী পৃষ্ঠার গ্রিড বক্সে নিখুঁতভাবে রঙ করুন।',
        `- গ্রিড রেজোলিউশন: ${size} x ${size} পিক্সেল`,
        `- আলাদা রঙের সংখ্যা: ${palette.length} টি রং`
      ];

      const bulletPointsEn = [
        '- Each number corresponds to a unique color palette ID.',
        '- Choose your pencils or crayons matching the colors below.',
        '- Carefully fill in the corresponding grid cells on Page 2.',
        `- Grid resolution is formatted at ${size} x ${size} pixels.`,
        `- Palette includes ${palette.length} separate colors to mix.`
      ];

      const bulletPoints = language === 'bn' ? bulletPointsBn : bulletPointsEn;
      bulletPoints.forEach((bp, index) => {
        doc.text(bp, 95, 46 + index * 7);
      });

      // Bottom-side: Separate Colors Palette Section
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(16, 185, 129); // emerald green
      doc.text(language === 'bn' ? '২. আলাদা রঙের গাইড প্যালেট (Separate Color Swatches):' : '2. Separate Palette Color Swatches:', 15, 124);

      // Draw separate color boxes
      const maxCols = 5;
      const boxW = 32;
      const boxH = 18;
      const startX = 15;
      const startS_Y = 131;
      
      palette.forEach((color, idx) => {
        const colIdx = idx % maxCols;
        const rowIdx = Math.floor(idx / maxCols);
        const bx = startX + colIdx * (boxW + 3.5);
        const by = startS_Y + rowIdx * (boxH + 3.5);

        // draw card boundary
        doc.setDrawColor(210, 213, 219);
        doc.setLineWidth(0.2);
        doc.setFillColor(248, 250, 252);
        doc.rect(bx, by, boxW, boxH, 'FD');

        // draw swatch color rectangle inside the card
        doc.setFillColor(color.r, color.g, color.b);
        doc.setDrawColor(26, 26, 26);
        doc.setLineWidth(0.4);
        doc.rect(bx + 2, by + 2, 7, boxH - 4, 'FD');

        // Text color details
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(0, 0, 0);
        doc.text(`ID: ${color.id}`, bx + 11, by + 6);
        
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(80, 80, 80);
        doc.text(color.hex.toUpperCase(), bx + 11, by + 12);
      });

      // --- PAGE 2: MAIN BLANK OUTLINE COLOR-BY-NUMBER GRID ---
      doc.addPage();
      
      // Clean page 2 title
      doc.setTextColor(0, 0, 0);
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(13);
      doc.text(language === 'bn' ? `রং কারুকার্য শিট (${size}x${size})` : `Coloring Practice Worksheet (${size}x${size})`, pageWidth / 2, 20, { align: 'center' });

      // Draw blank outlined numbers grid
      const gStartX = 15;
      const gStartY = 28;
      const gWidth = pageWidth - 30; // 180mm standard square
      const cellW = gWidth / size;

      // Draw border exactly around the outlined grid (no more gaps, fits perfectly)
      doc.setDrawColor(26, 26, 26);
      doc.setLineWidth(1.5);
      doc.rect(gStartX, gStartY, gWidth, gWidth, 'S');

      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const idx = y * size + x;
          const pixel = pixels[idx];
          const cx = gStartX + x * cellW;
          const cy = gStartY + y * cellW;

          // Outlines
          let sColor = 180;
          let sWidth = 0.1;
          if (cellBorderType === 'thick') {
            sColor = 40;
            sWidth = 0.45;
          } else if (cellBorderType === 'glowing') {
            sColor = 80; // slightly colored
            sWidth = 0.25;
          }

          doc.setDrawColor(sColor, sColor, sColor);
          doc.setLineWidth(sWidth);
          if (cellShape === 'polygon') {
            const v0x = cx + cellW * 0.5, v0y = cy + cellW * 0.02;
            const v1x = cx + cellW * 0.98, v1y = cy + cellW * 0.25;
            const v2x = cx + cellW * 0.98, v2y = cy + cellW * 0.75;
            const v3x = cx + cellW * 0.5, v3y = cy + cellW * 0.98;
            const v4x = cx + cellW * 0.02, v4y = cy + cellW * 0.75;
            const v5x = cx + cellW * 0.02, v5y = cy + cellW * 0.25;
            
            doc.line(v0x, v0y, v1x, v1y);
            doc.line(v1x, v1y, v2x, v2y);
            doc.line(v2x, v2y, v3x, v3y);
            doc.line(v3x, v3y, v4x, v4y);
            doc.line(v4x, v4y, v5x, v5y);
            doc.line(v5x, v5y, v0x, v0y);
          } else if (cellShape === 'circle') {
            doc.circle(cx + cellW / 2, cy + cellW / 2, cellW / 2 * 0.98, 'S');
          } else {
            doc.rect(cx, cy, cellW, cellW, 'S');
          }

          // Number text label centered inside cell
          doc.setFont('Helvetica', 'normal');
          doc.setFontSize(cellW * 1.55); // dynamically sized based on cell pixel size
          doc.setTextColor(110, 110, 110);
          doc.text(
            pixel.colorId.toString(),
            cx + cellW / 2,
            cy + cellW / 2 + (cellW * 0.25),
            { align: 'center' }
          );
        }
      }

      try {
        doc.save(`aponji-colorbynumber-combo-worksheet.pdf`);
      } catch (err) {
        console.error("PDF save blocked", err);
      }
    } catch (pdfErr) {
      console.error("Failed to compile complete PDF worksheet", pdfErr);
      alert("Error generating PDF: " + (pdfErr as Error).message);
    }
  };

  // Helpers to check color completion
  const getColorCompletedCount = (colorId: number): number => {
    let matches = 0;
    let painted = 0;
    pixels.forEach((p, idx) => {
      if (p.colorId === colorId) {
        matches++;
        if (paintedCells[idx]) {
          painted++;
        }
      }
    });
    return matches > 0 ? Math.round((painted / matches) * 100) : 0;
  };

  return (
    <div className="flex flex-col gap-8 w-full lg:col-span-8">
      {/* Dynamic Header Toolbelt */}
      <div className="bg-white rounded-3xl border-[3px] border-[#1A1A1A] p-5 shadow-[8px_8px_0px_#1A1A1A] flex flex-col gap-4">
        <div className="flex flex-wrap gap-4 items-center justify-between w-full">
          <div className="flex flex-wrap gap-3.5 items-center">
            {/* Cell Sizing Slider directly in the main Toolbelt (No redundant Zoom controls) */}
            <div className="flex items-center gap-2.5 bg-[#FAF9F6] px-3.5 py-1.5 rounded-xl border-2 border-[#1A1A1A] text-xs font-black shadow-[2px_2px_0px_#1A1A1A]">
              <span className="text-[10px] uppercase font-display text-slate-500 whitespace-nowrap">
                {language === 'bn' ? 'ঘরের সাইজ (Room Size):' : 'Cell Size:'}
              </span>
              <input 
                type="range"
                min="3"
                max="150"
                step="1"
                value={cellSize}
                onChange={(e) => setCellSize(parseInt(e.target.value, 10))}
                className="w-24 sm:w-36 accent-indigo-500 cursor-pointer h-1.5 rounded-lg bg-slate-200"
                title={language === 'bn' ? 'ঘর বড় বা ছোট করুন' : 'Resize pixel cells'}
              />
              <span className="text-indigo-600 font-mono font-black text-center min-w-[32px]">
                {cellSize}px
              </span>
            </div>
   

   
            {/* Auto Pick Mode Toggle */}
            <button
              onClick={() => setIsAutoPickMode(!isAutoPickMode)}
              className={`p-2 px-3.5 rounded-xl border-2 border-[#1A1A1A] transition-all text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-[3px_3px_0px_#1A1A1A] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_#1A1A1A] cursor-pointer ${
                isAutoPickMode
                  ? 'bg-amber-100 text-[#1A1A1A] border-amber-500'
                  : 'bg-white text-[#1A1A1A] hover:bg-slate-50'
              }`}
              title={language === 'bn' ? 'স্বয়ংক্রিয় রঙ চয়নকারী' : 'Auto Paint Color Picker'}
            >
              <Paintbrush className="w-3.5 h-3.5 text-amber-500" />
              <span>
                {language === 'bn' 
                  ? (isAutoPickMode ? 'অটো রঙ চালূ' : 'ম্যানুয়াল রঙ') 
                  : (isAutoPickMode ? 'Auto Color' : 'Manual Color')}
              </span>
            </button>
   
            {/* Toggle Grid Lines */}
            <button
              onClick={() => setShowGridLines(!showGridLines)}
              className={`p-2 px-3.5 rounded-xl border-2 border-[#1A1A1A] transition-all text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-[3px_3px_0px_#1A1A1A] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_#1A1A1A] cursor-pointer ${
                showGridLines
                  ? 'bg-[#1A1A1A] text-white'
                  : 'bg-white text-[#1A1A1A] hover:bg-slate-50'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>
                {language === 'bn' 
                  ? (showGridLines ? 'গ্রিড বন্ধ' : 'গ্রিড চালু') 
                  : (showGridLines ? 'Hide Grid' : 'Show Grid')}
              </span>
            </button>
   
            {/* Border style controls selector */}
            <div className="flex items-center gap-1.5 bg-[#FAF9F6] px-3 py-1.5 rounded-xl border-2 border-[#1A1A1A] text-xs font-black shadow-[2px_2px_0px_#1A1A1A]">
              <Sliders className="w-3.5 h-3.5 text-[#10B981]" />
              <span className="text-[10px] uppercase font-display hidden sm:inline text-slate-500">
                {language === 'bn' ? 'বর্ডার:' : 'Borders:'}
              </span>
              <select
                value={cellBorderType}
                onChange={(e) => setCellBorderType(e.target.value as any)}
                className="bg-transparent font-bold outline-hidden cursor-pointer text-[#1A1A1A] pr-1"
              >
                <option value="thin">{language === 'bn' ? 'পাতলা বর্ডার' : 'Thin Outline'}</option>
                <option value="thick">{language === 'bn' ? 'গাঢ় মসৃণ বর্ডার' : 'Thick Solid'}</option>
                <option value="glowing">{language === 'bn' ? 'সবুজ বর্ডার' : 'Neon Green'}</option>
                <option value="none">{language === 'bn' ? 'বর্ডার ছাড়া' : 'Borderless'}</option>
              </select>
            </div>

            {/* Cell Shape Selector */}
            <div className="flex items-center gap-1.5 bg-[#FAF9F6] px-3 py-1.5 rounded-xl border-2 border-[#1A1A1A] text-xs font-black shadow-[2px_2px_0px_#1A1A1A]">
              <Grid className="w-3.5 h-3.5 text-indigo-500" />
              <span className="text-[10px] uppercase font-display hidden sm:inline text-slate-500">
                {language === 'bn' ? 'আকৃতি:' : 'Shape:'}
              </span>
              <select
                value={cellShape}
                onChange={(e) => {
                  setCellShape(e.target.value as any);
                }}
                className="bg-transparent font-bold outline-hidden cursor-pointer text-[#1A1A1A] pr-1"
              >
                <option value="polygon">{language === 'bn' ? 'পলিগন' : 'Polygon'}</option>
                <option value="rectangle">{language === 'bn' ? 'রেক্টাঙ্গেল' : 'Rectangle'}</option>
                <option value="circle">{language === 'bn' ? 'বৃত্ত' : 'Circle'}</option>
              </select>
            </div>

            {/* Ruler & Border Tuning Toggler */}
            <button
              onClick={() => setIsTuningPanelOpen(!isTuningPanelOpen)}
              className={`p-2 px-3.5 rounded-xl border-2 border-[#1A1A1A] transition-all text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-[3px_3px_0px_#1A1A1A] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_#1A1A1A] cursor-pointer ${
                isTuningPanelOpen
                  ? 'bg-indigo-100 text-[#1A1A1A] border-indigo-500'
                  : 'bg-white text-[#1a1a1a] hover:bg-slate-50'
              }`}
              title={language === 'bn' ? 'রুলার ও বর্ডার সাইজ পরিবর্তন এবং কাস্টমাইজ কন্ট্রোল' : 'Tuning Panel'}
            >
              <Sliders className="w-3.5 h-3.5 text-indigo-500 animate-spin-slow" />
              <span>
                {language === 'bn' ? 'রুলার ও বর্ডার টিউন' : 'Tuning'}
              </span>
            </button>

            {/* Show Art Mode */}
            <button
              onClick={() => setIsFinishedMode(!isFinishedMode)}
              className={`p-2 px-3.5 rounded-xl border-2 border-[#1A1A1A] transition-all text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-[3px_3px_0px_#1A1A1A] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_#1A1A1A] cursor-pointer ${
                isFinishedMode
                  ? 'bg-[#10B981] text-white'
                  : 'bg-white text-[#1A1A1A] hover:bg-slate-50'
              }`}
            >
              {isFinishedMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>
                {language === 'bn'
                  ? (isFinishedMode ? 'কালারিং মোড' : 'আর্ট দেখুন')
                  : (isFinishedMode ? 'Coloring Mode' : 'Reveal Art')}
              </span>
            </button>
          </div>
   
          {/* Action Controls (Downloads, Resets) */}
          <div className="flex flex-wrap gap-2.5 items-center">
            {/* Fill All */}
            <button
              onClick={onFillAll}
              className="p-2.5 px-4 bg-[#10B981] text-white border-2 border-[#1A1A1A] rounded-xl hover:bg-[#1A1A1A] transition-all text-xs font-black uppercase tracking-widest flex items-center gap-1.5 shadow-[3px_3px_0px_#1A1A1A] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_#1A1A1A] cursor-pointer"
              title={language === 'bn' ? 'সব কালার স্বয়ংক্রিয়ভাবে আর্ট' : 'Auto Fill Entire Masterpiece'}
            >
              <Sparkles className="w-3.5 h-3.5 animate-pulse" />
              <span>{language === 'bn' ? 'অটো রং' : 'Auto Fill'}</span>
            </button>

            {/* Combined PDF Worksheet link */}
            <button
              onClick={downloadCompleteWorksheetPDF}
              className="p-2.5 px-4 bg-emerald-50 text-emerald-800 border-2 border-[#1A1A1A] rounded-xl hover:bg-[#10B981] hover:text-white transition-all text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-[3px_3px_0px_#1A1A1A] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_#1A1A1A] cursor-pointer"
              title={language === 'bn' ? 'ডাউনলোড সম্পূর্ণ কাস্টম বুকলেট PDF' : 'Download Complete Printable Worksheet PDF'}
            >
              <FileText className="w-3.5 h-3.5 text-emerald-600 hover:text-white" />
              <span>{language === 'bn' ? 'পিডিএফ বুকলেট' : 'Worksheet PDF'}</span>
            </button>
   
            {/* Reset Board */}
            <button
              onClick={() => {
                const msg = language === 'bn' 
                  ? 'আপনি কি সব কালার মুছতে চান?' 
                  : 'Are you sure you want to reset coloring progress?';
                if (confirm(msg)) {
                  onReset();
                }
              }}
              className="p-2.5 bg-white hover:bg-rose-500 hover:text-white border-2 border-[#1A1A1A] text-[#1A1A1A] rounded-xl transition-all shadow-[3px_3px_0px_#1A1A1A] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_#1A1A1A] cursor-pointer"
              title={language === 'bn' ? 'রিসেট করুন' : 'Reset Progress'}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Expandable Slide Tuning Workshop Container */}
        <AnimatePresence>
          {isTuningPanelOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: 'easeInOut' }}
              className="w-full overflow-hidden bg-[#FAF9F6] border-2 border-[#1A1A1A] rounded-2xl p-4 md:p-5 flex flex-col gap-4 shadow-[4px_4px_0px_#1A1A1A]"
            >
              <div className="flex items-center gap-2 border-b border-[#1A1A1A]/10 pb-2">
                <Sliders className="w-4 h-4 text-indigo-500" />
                <h4 className="font-extrabold text-[11px] text-[#1A1A1A] uppercase tracking-wider font-display">
                  {language === 'bn' ? 'রুলার ও বর্ডার টিউনিং অপশন' : 'Ruler & Grid Outline Tuning System'}
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7 gap-4">
                {/* 1. Show Coordinate Rulers Toggle */}
                <div className="flex flex-col gap-1.5 bg-white p-3 rounded-xl border border-[#1A1A1A]/10">
                  <span className="text-[10px] font-black uppercase text-slate-500 font-display">
                    {language === 'bn' ? 'স্কেলিং রুলার দেখান' : 'Coordinate Rulers'}
                  </span>
                  <div className="flex items-center gap-2 mt-1">
                    <input 
                      type="checkbox"
                      checked={showCoordinateRulers}
                      onChange={(e) => setShowCoordinateRulers(e.target.checked)}
                      className="w-4 h-4 rounded-md border-2 border-[#1A1A1A] text-indigo-600 focus:ring-0 cursor-pointer"
                    />
                    <span className="text-xs font-bold text-slate-700">
                      {language === 'bn' ? 'রুলার দেখান' : 'Show Rulers'}
                    </span>
                  </div>
                </div>

                {/* 2. Ruler Font Size Slider */}
                <div className="flex flex-col gap-1 bg-white p-3 rounded-xl border border-[#1A1A1A]/10">
                  <div className="flex items-center justify-between text-[10px] font-black uppercase text-slate-500 font-display">
                    <span>{language === 'bn' ? 'রুলার সাইজ' : 'Ruler Font Size'}</span>
                    <span className="text-indigo-600 font-mono font-bold">{rulerFontSize}px</span>
                  </div>
                  <input 
                    type="range"
                    min="6"
                    max="22"
                    value={rulerFontSize}
                    onChange={(e) => setRulerFontSize(parseInt(e.target.value, 10))}
                    className="w-full accent-indigo-500 mt-2 cursor-pointer"
                  />
                </div>

                {/* 3. Border Stroke Width Slider */}
                <div className="flex flex-col gap-1 bg-white p-3 rounded-xl border border-[#1A1A1A]/10">
                  <div className="flex items-center justify-between text-[10px] font-black uppercase text-slate-500 font-display">
                    <span>{language === 'bn' ? 'বর্ডার পুরুত্ব' : 'Grid Border Width'}</span>
                    <span className="text-indigo-600 font-mono font-bold">{rulerStrokeWidth}px</span>
                  </div>
                  <input 
                    type="range"
                    min="0.5"
                    max="6.0"
                    step="0.1"
                    value={rulerStrokeWidth}
                    onChange={(e) => setRulerStrokeWidth(parseFloat(e.target.value))}
                    className="w-full accent-indigo-500 mt-2 cursor-pointer"
                  />
                </div>

                {/* 4. Background Dot Spacing Slider */}
                <div className="flex flex-col gap-1 bg-white p-3 rounded-xl border border-[#1A1A1A]/10">
                  <div className="flex items-center justify-between text-[10px] font-black uppercase text-slate-500 font-display">
                    <span>{language === 'bn' ? 'রুলার ডট দূরত্ব' : 'Dot Spacing'}</span>
                    <span className="text-indigo-600 font-mono font-bold">{rulerDotGap}px</span>
                  </div>
                  <input 
                    type="range"
                    min="8"
                    max="50"
                    step="2"
                    value={rulerDotGap}
                    onChange={(e) => setRulerDotGap(parseInt(e.target.value, 10))}
                    className="w-full accent-indigo-500 mt-2 cursor-pointer"
                  />
                </div>

                {/* 5. Background Dot Size Slider */}
                <div className="flex flex-col gap-1 bg-white p-3 rounded-xl border border-[#1A1A1A]/10">
                  <div className="flex items-center justify-between text-[10px] font-black uppercase text-slate-500 font-display">
                    <span>{language === 'bn' ? 'রুলার ডটের সাইজ' : 'Dot Size'}</span>
                    <span className="text-indigo-600 font-mono font-bold">{rulerDotSize}px</span>
                  </div>
                  <input 
                    type="range"
                    min="0.5"
                    max="5.0"
                    step="0.1"
                    value={rulerDotSize}
                    onChange={(e) => setRulerDotSize(parseFloat(e.target.value))}
                    className="w-full accent-indigo-500 mt-2 cursor-pointer"
                  />
                </div>



                {/* 7. Interactive Coloring (Click to Color) Toggle */}
                <div className="flex flex-col gap-1.5 bg-white p-3 rounded-xl border border-[#1A1A1A]/10">
                  <span className="text-[10px] font-black uppercase text-slate-500 font-display">
                    {language === 'bn' ? 'ক্লিক কালারিং' : 'Paint on Click'}
                  </span>
                  <div className="flex items-center gap-2 mt-1">
                    <input 
                      type="checkbox"
                      checked={allowClickColoring}
                      onChange={(e) => setAllowClickColoring(e.target.checked)}
                      className="w-4 h-4 rounded-md border-2 border-[#1A1A1A] text-indigo-600 focus:ring-0 cursor-pointer"
                    />
                    <span className="text-xs font-bold text-slate-700">
                      {language === 'bn' ? 'ইন্টারঅ্যাক্টিভ কালার' : 'Interactive Paint'}
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Main Grid Interactive Node */}
      <div 
        className="w-full flex justify-center items-center overflow-hidden border-[3px] border-[#1A1A1A] bg-[#F0EFED] rounded-3xl p-6 relative select-none md:p-12 min-h-[480px] shadow-[16px_16px_0px_#1A1A1A]"
        ref={boardContainerRef}
        onMouseLeave={handleMouseUp}
        style={{
          backgroundImage: `radial-gradient(#1a1a1a ${rulerDotSize}px, transparent ${rulerDotSize}px)`,
          backgroundSize: `${rulerDotGap}px ${rulerDotGap}px`,
        }}
      >
        {/* Drag Instructions overlay */}
        {zoom > 1 && (
          <div className="absolute top-4 left-4 bg-slate-900 border-2 border-[#1A1A1A] text-[10px] text-white px-3 py-1.5 rounded-lg flex items-center gap-1.5 pointer-events-none shadow-[2px_2px_0px_#1A1A1A] z-10 font-bold uppercase tracking-wider">
            <Info className="w-3.5 h-3.5 text-yellow-400" />
            <span>
              {language === 'bn' ? 'রেকর্ড স্ক্রীন ড্র্যাগ করতে Space চাপুন!' : 'Hold Space to pan!'}
            </span>
          </div>
        )}

        {/* Interactive Canvas Grid Wrapper for the Graphic Elements */}
        <div className="relative pt-12 pb-10 px-4">
          
          {/* Floating Canvas top label */}
          <div className="absolute top-2 left-4 bg-[#10B981] text-white px-4 py-1.5 text-[11px] font-black uppercase tracking-wider italic skew-x-[-10deg] border-2 border-[#1A1A1A] shadow-[3px_3px_0px_#1A1A1A] z-10">
            {language === 'bn' ? 'ক্যানভাস সক্রিয় ফ্লো' : 'Aponji Canvas Active'}
          </div>

          <motion.div
            id="drawing-grid-parent"
            animate={{
              scale: zoom,
              x: panX,
              y: panY,
              cursor: isSpacePressed ? 'grab' : 'crosshair'
            }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            onMouseUp={handleMouseUp}
            onTouchEnd={handleMouseUp}
            className="flex flex-col items-stretch relative bg-white/50 p-3 rounded-2xl border border-[#1A1A1A]/10"
          >
            {showCoordinateRulers && (
              <div 
                className="flex font-mono font-black text-slate-500 select-none pb-1.5 border-b border-[#1A1A1A]/10 items-center justify-start w-full overflow-hidden"
                style={{
                  fontSize: `${rulerFontSize}px`,
                  lineHeight: '1'
                }}
              >
                <div 
                  style={{ 
                    width: `${rulerFontSize * 1.5}px`, 
                    minWidth: `${rulerFontSize * 1.5}px`,
                    marginRight: '6px'
                  }} 
                  className="shrink-0"
                />
                <div 
                  className="shrink-0"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: `repeat(${size}, 1fr)`,
                    width: `${boardSize}px`,
                    maxWidth: '92vw',
                    gap: cellShape !== 'rectangle' ? '1.5px' : '0px',
                    paddingLeft: '3px',
                    paddingRight: '3px'
                  }}
                >
                  {Array.from({ length: size }).map((_, i) => {
                    const isHighlighted = hoveredCol === i;
                    return (
                      <span 
                        key={i} 
                        className={`text-center truncate transition-all duration-150 ${
                          isHighlighted 
                            ? 'text-[#10B981] font-black scale-135 bg-[#e0fbec]/80 border border-[#10B981]/30 rounded-xs' 
                            : 'font-bold'
                        }`}
                      >
                        {i + 1}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex items-stretch flex-row">
              {showCoordinateRulers && (
                <div 
                  className="font-mono font-black text-slate-500 select-none border-r border-[#1A1A1A]/10 shrink-0 mr-1.5"
                  style={{
                    width: `${rulerFontSize * 1.5}px`,
                    minWidth: `${rulerFontSize * 1.5}px`,
                    fontSize: `${rulerFontSize}px`,
                    height: `${boardSize}px`,
                    maxHeight: '92vw',
                    paddingTop: '3px',
                    paddingBottom: '3px',
                    display: 'grid',
                    gridTemplateRows: `repeat(${size}, 1fr)`,
                    gap: cellShape !== 'rectangle' ? '1.5px' : '0px'
                  }}
                >
                  {Array.from({ length: size }).map((_, i) => {
                    const isHighlighted = hoveredRow === i;
                    return (
                      <span 
                        key={i} 
                        className={`text-right flex items-center justify-end pr-1.5 truncate transition-all duration-150 ${
                          isHighlighted 
                            ? 'text-[#10B981] font-black scale-135 bg-[#e0fbec]/80 border border-[#10B981]/30 rounded-xs' 
                            : 'font-bold'
                        }`}
                      >
                        {i + 1}
                      </span>
                    );
                  })}
                </div>
              )}

              <div
                id="drawing-grid"
                className="bg-white border-[3px] border-[#1A1A1A] shadow-[14px_14px_0px_#1A1A1A] overflow-hidden"
                style={{
                  display: 'grid',
                  gridTemplateColumns: `repeat(${size}, 1fr)`,
                  gridTemplateRows: `repeat(${size}, 1fr)`,
                  width: `${boardSize}px`,
                  height: `${boardSize}px`,
                  maxWidth: '92vw',
                  maxHeight: '92vw',
                  imageRendering: 'pixelated',
                  gap: cellShape !== 'rectangle' ? '1.5px' : '0px'
                }}
              >
                {pixels.map((p, idx) => {
                  const isPainted = paintedCells[idx] || isFinishedMode;
                  // Reveal on mouse hover as requested by prototype
                  const isHoveredAndShowing = hoveredCell === idx;
                  const isWrongColor = errorCell === idx;

                  // Resolve custom colors from palette
                  const matchedColor = palette.find(c => c.id === p.colorId) || {
                    r: p.r,
                    g: p.g,
                    b: p.b,
                    rgb: p.colorRgb
                  };

                  // Compute cell styles
                  let cellColor = isPainted 
                    ? matchedColor.rgb 
                    : (isHoveredAndShowing ? matchedColor.rgb : 'rgb(255, 255, 255)');
                  
                  // Text color visibility (high-contrast overlay text)
                  let textColor = '#1A1A1A';
                  if (isPainted) {
                    const lum = 0.299 * matchedColor.r + 0.587 * matchedColor.g + 0.114 * matchedColor.b;
                    textColor = lum < 135 ? '#FFFFFF' : '#1A1A1A';
                  }

                  let borderHex = 'transparent';
                  if (showGridLines) {
                    borderHex = 'rgba(26, 26, 26, 0.18)';
                    if (cellBorderType === 'thick') {
                      borderHex = '#1A1A1A';
                    } else if (cellBorderType === 'glowing') {
                      borderHex = '#10B981';
                    }
                  }

                  const cellStyle: React.CSSProperties = {
                    backgroundColor: cellShape === 'rectangle' ? (isWrongColor ? '#EF4444' : cellColor) : 'transparent',
                    transform: isWrongColor ? 'scale(0.85)' : 'scale(1)',
                    boxShadow: (cellShape === 'rectangle' && isWrongColor) ? 'inset 0 0 0 10px rgba(239, 68, 68, 0.5)' : 'none'
                  };

                  if (showGridLines && cellShape === 'rectangle') {
                    const borderValue = `${rulerStrokeWidth}px solid ${borderHex}`;
                    cellStyle.borderBottom = borderValue;
                    cellStyle.borderRight = borderValue;
                  }

                  const shapeFillColor = isWrongColor ? '#EF4444' : cellColor;

                  return (
                    <div
                      key={idx}
                      data-cell-index={idx}
                      onMouseDown={(e) => handleMouseDown(e, idx)}
                      onMouseEnter={(e) => handleMouseMove(e, idx)}
                      onTouchStart={(e) => handleTouchStart(e, idx)}
                      onTouchMove={handleTouchMove}
                      className="flex items-center justify-center relative select-none font-mono font-bold select-none cursor-pointer group transition-all duration-150"
                      style={cellStyle}
                    >
                      {/* Polygon (pointed-top hexagon) SVG background */}
                      {cellShape === 'polygon' && (
                        <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none">
                          <polygon 
                            points="50,2 98,25 98,75 50,98 2,75 2,25" 
                            fill={shapeFillColor} 
                            stroke={borderHex} 
                            strokeWidth={showGridLines ? rulerStrokeWidth * 2 : 0} 
                          />
                        </svg>
                      )}

                      {/* Circle SVG background */}
                      {cellShape === 'circle' && (
                        <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none">
                          <circle 
                            cx="50" 
                            cy="50" 
                            r="47" 
                            fill={shapeFillColor} 
                            stroke={borderHex} 
                            strokeWidth={showGridLines ? rulerStrokeWidth * 2 : 0} 
                          />
                        </svg>
                      )}

                      {/* Visual Number Label */}
                      {!isPainted && (
                        <span 
                          className="pointer-events-none transition-all font-mono font-bold text-slate-400 group-hover:scale-125 z-10"
                          style={{
                            fontSize: `${Math.max(4, Math.min(14, cellSize * 0.55))}px`,
                            color: isHoveredAndShowing ? textColor : '#7F8C8D',
                            opacity: cellSize < 7 ? 0 : (isHoveredAndShowing ? 0.9 : 1)
                          }}
                        >
                          {p.colorId}
                        </span>
                      )}
                      
                      {/* Glow ripple for newly painted items */}
                      {isPainted && !isFinishedMode && (
                        <span className="absolute inset-0 bg-white/20 scale-0 group-hover:scale-100 rounded-none transition-transform duration-200 pointer-events-none z-10" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>

          {/* Floating Canvas bottom layer detail */}
          <div className="absolute bottom-2 right-4 text-[10px] font-mono font-black text-[#1A1A1A] uppercase tracking-widest bg-white border border-[#1A1A1A] p-1 px-2.5 shadow-[1.5px_1.5px_0px_#1A1A1A]">
            {language === 'bn' ? `গ্রিড সাইজ: ${size}x${size}` : `GRID SIZE: ${size}x${size}`}
          </div>

        </div>
      </div>

      {/* PRINT & EXPORT PORTAL CARD */}
      <div className="bg-white rounded-3xl border-[3px] border-[#1A1A1A] p-6 shadow-[8px_8px_0px_#1A1A1A] flex flex-col gap-5">
        <div className="flex items-center gap-2.5 pb-3 border-b-2 border-[#1A1A1A]/10">
          <Printer className="w-5 h-5 text-[#10B981]" />
          <h3 className="font-extrabold text-sm text-[#1A1A1A] uppercase tracking-wider font-display">
            {language === 'bn' ? 'ডাউনলোড ও প্রিন্ট স্টুডিও' : 'Print & Export Studio'}
          </h3>
          <span className="text-[10px] font-black text-rose-600 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-full uppercase tracking-widest font-display">
            {language === 'bn' ? 'আলাদা আলাদা ফাইল ডাউনলোড' : 'Individual Assets'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Card 1: Combined Activity Worksheet PDF */}
          <div className="flex flex-col justify-between p-4.5 bg-[#FAF9F6] border-2 border-[#1A1A1A] rounded-2xl shadow-[4px_4px_0px_#1A1A1A] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[5px_5px_0px_#1A1A1A] transition-all">
            <div className="flex flex-col gap-1.5 pb-3">
              <div className="flex justify-between items-center">
                <span className="text-[9px] font-black text-emerald-600 bg-emerald-100 px-2 py-0.5 rounded-md uppercase font-display border border-emerald-300">
                  {language === 'bn' ? 'কম্প্লিট বান্ডেল' : 'Recommended'}
                </span>
              </div>
              <h4 className="font-bold text-xs text-[#1A1A1A]">
                {language === 'bn' ? '১. কার্যপত্রিকা বুকলেট (সব এক সাথে)' : '1. Combo Worksheet Booklet'}
              </h4>
              <p className="text-[10px] text-slate-500 font-bold leading-normal">
                {language === 'bn' 
                  ? 'আপনার দেয়া মূল ছবি, রঙের চার্ট নম্বর এবং কলারিং গ্রিড একসাথে সমৃদ্ধ পিডিএফ।'
                  : 'Includes original uploaded reference image, separate swatches chart, and outline map.'}
              </p>
            </div>
            <button
              onClick={downloadCompleteWorksheetPDF}
              className="w-full py-2.5 bg-[#10B981] hover:bg-[#1A1A1A] text-white font-black text-[11px] rounded-xl border-2 border-[#1A1A1A] transition-colors cursor-pointer shadow-sm shadow-emerald-200 flex items-center justify-center gap-2"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{language === 'bn' ? 'সম্পূর্ণ বুকলেট PDF ডাউনলোড' : 'Download Combo PDF'}</span>
            </button>
          </div>

          {/* Card 2: Only Swatches PDF/SVG */}
          <div className="flex flex-col justify-between p-4.5 bg-[#FAF9F6] border-2 border-[#1A1A1A] rounded-2xl shadow-[4px_4px_0px_#1A1A1A] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[5px_5px_0px_#1A1A1A] transition-all">
            <div className="flex flex-col gap-1.5 pb-3">
              <div className="flex justify-between items-center">
                <span className="text-[9px] font-black text-blue-600 bg-blue-100 px-2 py-0.5 rounded-md uppercase font-display border border-blue-300 w-max">
                  {language === 'bn' ? 'রঙের বিবরণী' : 'Swatches Key'}
                </span>
              </div>
              <h4 className="font-bold text-xs text-[#1A1A1A]">
                {language === 'bn' ? '২. আলাদা আলাদা কালার চিপ্স' : '2. Separate Colors Swatches'}
              </h4>
              <p className="text-[10px] text-slate-500 font-bold leading-normal">
                {language === 'bn' 
                  ? 'গ্রুপ ভেক্টর রঙ আলাদা ডাউনলোড করুন SVG অথবা হাই-ডেফিনিশন মাল্টি-কালার প্রিন্ট প্রিন্ট পিডিএফ।'
                  : 'Download color swatches as a vector palette, in both editable SVG and HD PDF format.'}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={downloadSwatchesSVG}
                className="flex-1 py-1.5 bg-white hover:bg-slate-100 text-[#1A1A1A] font-extrabold text-[10px] rounded-lg border border-[#1A1A1A] transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                title={language === 'bn' ? 'SVG ডাউনলোড করুন' : 'Download SVG'}
              >
                <span>{language === 'bn' ? 'SVG ডাউনলোড' : 'SVG'}</span>
              </button>
              <button
                onClick={downloadSeparateSwatchesPDF}
                className="flex-1 py-1.5 bg-white hover:bg-slate-100 text-[#1A1A1A] font-extrabold text-[10px] rounded-lg border border-[#1A1A1A] transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                title={language === 'bn' ? 'PDF ডাউনলোড করুন' : 'Download PDF'}
              >
                <span>{language === 'bn' ? 'PDF ডাউনলোড' : 'PDF'}</span>
              </button>
            </div>
          </div>

          {/* Card 3: Outlines & Colors Grid (Print and Keep) */}
          <div className="flex flex-col justify-between p-4.5 bg-[#FAF9F6] border-2 border-[#1A1A1A] rounded-2xl shadow-[4px_4px_0px_#1A1A1A] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[5px_5px_0px_#1A1A1A] transition-all">
            <div className="flex flex-col gap-1.5 pb-2">
              <div className="flex justify-between items-center">
                <span className="text-[9px] font-black text-rose-600 bg-rose-100 px-2 py-0.5 rounded-md uppercase font-display border border-rose-300 w-max">
                  {language === 'bn' ? 'গ্রিড ফাইল' : 'Pixel Grid'}
                </span>
              </div>
              <h4 className="font-bold text-xs text-[#1A1A1A]">
                {language === 'bn' ? '৩. একক গ্রিড ফাইলসমূহ ডাউনলোড' : '3. Standalone Map Vectors'}
              </h4>
              <p className="text-[10px] text-slate-500 font-bold leading-normal">
                {language === 'bn' 
                  ? 'আলাদা আলাদা ফাঁকা আউটলাইন এবং সম্পূর্ণ রঙিন গ্রিড ফাইল ডাউনলোড করুন।'
                  : 'Download individual blank outlines or completed colored grids as vectors/images.'}
              </p>
            </div>

            <div className="flex flex-col gap-3">
              {/* Blank Black & White Outline Map */}
              <div className="flex flex-col gap-1.5 border-t border-[#1A1A1A]/10 pt-2">
                <span className="text-[10px] font-black uppercase text-slate-500 tracking-wider">
                  {language === 'bn' ? 'ফাঁকা আউটলাইন নকশা (Blank Outline):' : 'Blank Black & White Outline:'}
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={downloadOutline}
                    className="py-1.5 bg-white hover:bg-indigo-50 text-[#1A1A1A] font-extrabold text-[9px] rounded-lg border border-[#1A1A1A] transition-colors cursor-pointer"
                    title={language === 'bn' ? 'ফাঁকা SVG ডাউনলোড' : 'Download Blank SVG'}
                  >
                    SVG
                  </button>
                  <button
                    onClick={downloadOutlinePDF}
                    className="py-1.5 bg-white hover:bg-indigo-50 text-[#1A1A1A] font-extrabold text-[9px] rounded-lg border border-[#1A1A1A] transition-colors cursor-pointer"
                    title={language === 'bn' ? 'ফাঁকা PDF ডাউনলোড' : 'Download Blank PDF'}
                  >
                    PDF
                  </button>
                </div>
              </div>

              {/* Completed Colored Art */}
              <div className="flex flex-col gap-1.5 border-t border-[#1A1A1A]/10 pt-2">
                <span className="text-[10px] font-black uppercase text-slate-500 tracking-wider">
                  {language === 'bn' ? 'পূর্ণ রঙিন ডিজাইন (Completed Art):' : 'Completed Colored Art:'}
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={downloadMasterpieceJPG}
                    className="py-1.5 bg-white hover:bg-emerald-50 text-[#1A1A1A] font-extrabold text-[9px] rounded-lg border border-[#1A1A1A] transition-colors cursor-pointer"
                    title={language === 'bn' ? 'JPG ডাউনলোড' : 'Download JPG'}
                  >
                    JPG
                  </button>
                  <button
                    onClick={downloadColoredSVG}
                    className="py-1.5 bg-white hover:bg-emerald-50 text-[#1A1A1A] font-extrabold text-[9px] rounded-lg border border-[#1A1A1A] transition-colors cursor-pointer"
                    title={language === 'bn' ? 'SVG ডাউনলোড' : 'Download SVG'}
                  >
                    SVG
                  </button>
                  <button
                    onClick={downloadMasterpiece}
                    className="py-1.5 bg-white hover:bg-emerald-50 text-[#1A1A1A] font-extrabold text-[9px] rounded-lg border border-[#1A1A1A] transition-colors cursor-pointer"
                    title={language === 'bn' ? 'PNG ডাউনলোড' : 'Download PNG'}
                  >
                    PNG
                  </button>
                  <button
                    onClick={downloadColoredPDF}
                    className="py-1.5 bg-white hover:bg-emerald-50 text-[#1A1A1A] font-extrabold text-[9px] rounded-lg border border-[#1A1A1A] transition-colors cursor-pointer"
                    title={language === 'bn' ? 'PDF ডাউনলোড' : 'Download PDF'}
                  >
                    PDF
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Guide/Legend showing status information of active coloring */}
      <div className="bg-white border-[3px] border-[#1A1A1A] rounded-2xl p-5 flex flex-col md:flex-row gap-4 items-center justify-between text-xs text-[#1A1A1A] font-bold shadow-[6px_6px_0px_#1A1A1A]">
        <div className="flex items-center gap-2.5">
          <Paintbrush className="w-5 h-5 text-[#10B981] shrink-0 animate-bounce" />
          <span className="leading-relaxed font-black uppercase tracking-wider font-display">
            {language === 'bn' ? 'রঙের কাজের রিয়েল-টাইম অগ্রগতি তথ্য' : 'Real-time Coloring Progress Metrics'}
          </span>
        </div>
        <div className="flex flex-wrap gap-3.5 border-t-2 border-[#1A1A1A]/10 pt-3 md:pt-0 md:border-0 grow-0 shrink-0">
          <div className="flex items-center gap-2 bg-[#10B981]/15 border-2 border-[#1A1A1A] p-2 px-3.5 rounded-xl">
            <span className="w-2.5 h-2.5 bg-[#10B981] rounded-full inline-block animate-pulse" />
            <span className="font-mono">
              {language === 'bn' 
                ? `পূরণ: ${Object.keys(paintedCells).length}/${pixels.length}` 
                : `PAINTED: ${Object.keys(paintedCells).length}/${pixels.length}`}
            </span>
          </div>
          <div className="flex items-center gap-2 bg-yellow-400/20 border-2 border-[#1A1A1A] p-2 px-3.5 rounded-xl">
            <span className="w-2.5 h-2.5 bg-yellow-500 rounded-full inline-block" />
            <span className="font-mono">
              {language === 'bn' 
                ? `মোট রং: ${palette.length}` 
                : `COLORS: ${palette.length}`}
            </span>
          </div>
        </div>
      </div>

      {/* Selected Color Alert Banner (if incorrect paint is triggered) */}
      <AnimatePresence>
        {errorCell !== null && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 15 }}
            className="bg-[#FFF0F0] text-[#1A1A1A] p-4.5 rounded-2xl border-[3px] border-[#1A1A1A] flex items-center justify-center gap-3 text-xs font-black uppercase tracking-wider shadow-[5px_5px_0px_#1A1A1A]"
          >
            <AlertTriangle className="w-5 h-5 text-rose-500 fill-white" />
            <span>
              {language === 'bn' 
                ? `ভুল কালার! অনুগ্রহ করে কালার নং ${pixels[errorCell]?.colorId} ব্যবহার করুন!` 
                : `Ops! Incorrect color brush. Use Paint ID ${pixels[errorCell]?.colorId} on this tile!`}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
};

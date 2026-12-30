import React, { useEffect, useRef, useState, useCallback } from 'react';
import { 
  ZoomIn, 
  ZoomOut, 
  Move, 
  ScanLine, 
  Sparkles, 
  Plus, 
  Layers, 
  Trash2, 
  Undo2, 
  Maximize2,
  Crosshair,
  ShieldAlert
} from 'lucide-react';
import Button from './Button';
import { Point, AspectRatio, ImageResolution, CropData } from '../types';

interface FaceZoomerProps {
  imageSrc: string;
  onCropAndEnhance: (crops: CropData[], config: { aspectRatio: AspectRatio; resolution: ImageResolution; prompt?: string }) => void;
  onAnalyze: (base64Crop: string) => void;
  onCancel: () => void;
  onUndo?: () => void;
  canUndo?: boolean;
  initialAspectRatio: AspectRatio;
  initialResolution: ImageResolution;
  initialPrompt?: string;
}

type ResizeHandle = 'tl' | 'tr' | 'br' | 'bl' | 't' | 'r' | 'b' | 'l' | null;

export const FaceZoomer: React.FC<FaceZoomerProps> = ({ 
  imageSrc, 
  onCropAndEnhance, 
  onAnalyze, 
  onCancel, 
  onUndo, 
  canUndo,
  initialAspectRatio,
  initialResolution,
  initialPrompt = ''
}) => {
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);

  // Canvas Transform State
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState<Point>({ x: 0, y: 0 });

  // Settings
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>(initialAspectRatio || '1:1');
  const [resolution, setResolution] = useState<ImageResolution>(initialResolution || '4K');
  const [prompt, setPrompt] = useState<string>(initialPrompt);

  // Interactive Resizable Box State
  const [boxSize, setBoxSize] = useState<{ width: number; height: number }>({ width: 330, height: 330 });
  const [boxCenter, setBoxCenter] = useState<Point>({ x: 0, y: 0 });

  // Multi-Enhance Queue
  const [markedRegions, setMarkedRegions] = useState<CropData[]>([]);

  // Drag & Interaction State
  const [dragMode, setDragMode] = useState<'pan' | 'move-box' | 'resize' | null>(null);
  const [activeHandle, setActiveHandle] = useState<ResizeHandle>(null);
  const [hoverHandle, setHoverHandle] = useState<ResizeHandle>(null);
  const [isInsideBox, setIsInsideBox] = useState(false);
  const [dragStart, setDragStart] = useState<Point>({ x: 0, y: 0 });
  const [initialBoxSize, setInitialBoxSize] = useState<{ width: number; height: number }>({ width: 330, height: 330 });
  const [initialOffset, setInitialOffset] = useState<Point>({ x: 0, y: 0 });
  const [initialBoxCenter, setInitialBoxCenter] = useState<Point>({ x: 0, y: 0 });

  // Helper to compute dimensions from aspect ratio preset
  const getAspectRatioDim = useCallback((ar: AspectRatio, baseMax: number = 340) => {
    if (ar === 'custom') {
      return null; // Return null when custom, as we don't want to override the current box size
    }
    const [w, h] = ar.split(':').map(Number);
    if (!w || !h) return { width: baseMax, height: baseMax };
    
    if (w >= h) {
      return { width: baseMax, height: Math.round(baseMax * (h / w)) };
    } else {
      return { width: Math.round(baseMax * (w / h)), height: baseMax };
    }
  }, []);

  // Load Image and Initial Fit
  useEffect(() => {
    const img = new Image();
    img.src = imageSrc;
    img.onerror = () => { console.error("Failed to load image"); if(onCancel) onCancel(); };
    img.onload = () => { console.log("Image loaded", img.width, img.height);
      setImage(img);
      if (containerRef.current) {
        const clientWidth = Math.max(containerRef.current.clientWidth, 300);
        const clientHeight = Math.max(containerRef.current.clientHeight, 300);
        const scaleX = (clientWidth * 0.75) / (img.width || 1);
        const scaleY = (clientHeight * 0.75) / (img.height || 1);
        const initialScale = Math.min(scaleX, scaleY, 1);
        setScale(initialScale);
        setOffset({
          x: (clientWidth - img.width * initialScale) / 2,
          y: (clientHeight - img.height * initialScale) / 2
        });
        setBoxCenter({ x: 0, y: 0 });
      }
    };
  }, [imageSrc]);

  // Update box size when preset aspect ratio changes
  useEffect(() => {
    if (aspectRatio !== 'custom') {
      const newDim = getAspectRatioDim(aspectRatio, 340);
      if (newDim) {
        setBoxSize(prev => {
          if (prev.width === newDim.width && prev.height === newDim.height) {
            return prev;
          }
          return newDim;
        });
      }
    }
  }, [aspectRatio, getAspectRatioDim]);

  // Calculate Viewport Box Bounds on Canvas
  const getBoxBounds = useCallback(() => {
    if (!containerRef.current) return { left: 0, top: 0, right: 0, bottom: 0, width: 300, height: 300, cx: 0, cy: 0 };
    const { clientWidth, clientHeight } = containerRef.current;
    const cx = clientWidth / 2 + boxCenter.x;
    const cy = clientHeight / 2 + boxCenter.y;
    const halfW = boxSize.width / 2;
    const halfH = boxSize.height / 2;
    return {
      left: cx - halfW,
      top: cy - halfH,
      right: cx + halfW,
      bottom: cy + halfH,
      width: boxSize.width,
      height: boxSize.height,
      cx,
      cy
    };
  }, [boxSize, boxCenter]);

  // Handle Detection Helper
  const getHandleUnderPoint = useCallback((px: number, py: number): ResizeHandle => {
    const bounds = getBoxBounds();
    const handleThreshold = 18;

    // Check 4 Corners
    if (Math.hypot(px - bounds.left, py - bounds.top) <= handleThreshold) return 'tl';
    if (Math.hypot(px - bounds.right, py - bounds.top) <= handleThreshold) return 'tr';
    if (Math.hypot(px - bounds.right, py - bounds.bottom) <= handleThreshold) return 'br';
    if (Math.hypot(px - bounds.left, py - bounds.bottom) <= handleThreshold) return 'bl';

    // Check 4 Edges
    if (Math.abs(py - bounds.top) <= handleThreshold && px >= bounds.left && px <= bounds.right) return 't';
    if (Math.abs(px - bounds.right) <= handleThreshold && py >= bounds.top && py <= bounds.bottom) return 'r';
    if (Math.abs(py - bounds.bottom) <= handleThreshold && px >= bounds.left && px <= bounds.right) return 'b';
    if (Math.abs(px - bounds.left) <= handleThreshold && py >= bounds.top && py <= bounds.bottom) return 'l';

    return null;
  }, [getBoxBounds]);

  // Draw Scene on Canvas with Aetheris Aesthetic
  const draw = useCallback(() => { console.log("Draw called, image:", !!image);
    const canvas = canvasRef.current;
    if (!canvas || !image || !containerRef.current) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { clientWidth, clientHeight } = containerRef.current;
    
    if (canvas.width !== clientWidth || canvas.height !== clientHeight) {
      canvas.width = clientWidth;
      canvas.height = clientHeight;
    }

    // 1. Aetheris Deep Blue Background (#000000)
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 2. Subtle Forensic Grid Lines
    ctx.strokeStyle = 'rgba(58, 71, 80, 0.25)';
    ctx.lineWidth = 1;
    const gridSize = 36;
    for (let x = 0; x < canvas.width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // 3. Draw Transformed Image
    ctx.save();
    ctx.translate(offset.x, offset.y);
    ctx.scale(scale, scale);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, 0, 0);
    ctx.restore();

    // 4. Draw Marked Regions (Batch items)
    if (markedRegions.length > 0) {
      ctx.save();
      markedRegions.forEach((region, index) => {
        const rX = (region.rect.x * scale) + offset.x;
        const rY = (region.rect.y * scale) + offset.y;
        const rW = region.rect.width * scale;
        const rH = region.rect.height * scale;

        ctx.strokeStyle = '#FFD700';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(rX, rY, rW, rH);
        ctx.setLineDash([]);
        
        // Badge
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(rX, rY - 22, 34, 20);
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.fillText(`#${index + 1}`, rX + 6, rY - 8);
      });
      ctx.restore();
    }

    // 5. Draw Viewport & Darkened Overlay
    const bounds = getBoxBounds();
    
    ctx.save();
    ctx.fillStyle = 'rgba(10, 17, 40, 0.78)';
    ctx.beginPath();
    ctx.rect(0, 0, canvas.width, canvas.height);
    ctx.rect(bounds.left, bounds.top, bounds.width, bounds.height);
    ctx.fill('evenodd');
    ctx.restore();

    // 6. Viewport Border in Neural Gold / Forensic Steel
    ctx.save();
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bounds.left, bounds.top, bounds.width, bounds.height);

    // Rule of Thirds Guide Lines inside box
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    // vertical
    ctx.moveTo(bounds.left + bounds.width / 3, bounds.top);
    ctx.lineTo(bounds.left + bounds.width / 3, bounds.bottom);
    ctx.moveTo(bounds.left + (bounds.width * 2) / 3, bounds.top);
    ctx.lineTo(bounds.left + (bounds.width * 2) / 3, bounds.bottom);
    // horizontal
    ctx.moveTo(bounds.left, bounds.top + bounds.height / 3);
    ctx.lineTo(bounds.right, bounds.top + bounds.height / 3);
    ctx.moveTo(bounds.left, bounds.top + (bounds.height * 2) / 3);
    ctx.lineTo(bounds.right, bounds.top + (bounds.height * 2) / 3);
    ctx.stroke();

    // Center Crosshair
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.35)';
    ctx.lineWidth = 1;
    const chSize = 10;
    ctx.beginPath();
    ctx.moveTo(bounds.cx - chSize, bounds.cy);
    ctx.lineTo(bounds.cx + chSize, bounds.cy);
    ctx.moveTo(bounds.cx, bounds.cy - chSize);
    ctx.lineTo(bounds.cx, bounds.cy + chSize);
    ctx.stroke();

    // 7. Architectural Heavy Corner Bracket Markers
    const cornerLen = Math.min(26, Math.min(bounds.width, bounds.height) / 4);
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 3.5;
    
    // Top Left
    ctx.beginPath();
    ctx.moveTo(bounds.left, bounds.top + cornerLen);
    ctx.lineTo(bounds.left, bounds.top);
    ctx.lineTo(bounds.left + cornerLen, bounds.top);
    ctx.stroke();

    // Top Right
    ctx.beginPath();
    ctx.moveTo(bounds.right - cornerLen, bounds.top);
    ctx.lineTo(bounds.right, bounds.top);
    ctx.lineTo(bounds.right, bounds.top + cornerLen);
    ctx.stroke();
    
    // Bottom Right
    ctx.beginPath();
    ctx.moveTo(bounds.right, bounds.bottom - cornerLen);
    ctx.lineTo(bounds.right, bounds.bottom);
    ctx.lineTo(bounds.right - cornerLen, bounds.bottom);
    ctx.stroke();

    // Bottom Left
    ctx.beginPath();
    ctx.moveTo(bounds.left + cornerLen, bounds.bottom);
    ctx.lineTo(bounds.left, bounds.bottom);
    ctx.lineTo(bounds.left, bounds.bottom - cornerLen);
    ctx.stroke();

    // 8. Draggable Handle Dots on Corners and Midpoints
    const drawHandleDot = (x: number, y: number, isHovered: boolean) => {
      ctx.save();
      ctx.fillStyle = isHovered ? '#FFFFFF' : '#FFD700';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, isHovered ? 6 : 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    drawHandleDot(bounds.left, bounds.top, hoverHandle === 'tl' || activeHandle === 'tl');
    drawHandleDot(bounds.right, bounds.top, hoverHandle === 'tr' || activeHandle === 'tr');
    drawHandleDot(bounds.right, bounds.bottom, hoverHandle === 'br' || activeHandle === 'br');
    drawHandleDot(bounds.left, bounds.bottom, hoverHandle === 'bl' || activeHandle === 'bl');

    // Midpoints
    drawHandleDot(bounds.cx, bounds.top, hoverHandle === 't' || activeHandle === 't');
    drawHandleDot(bounds.right, bounds.cy, hoverHandle === 'r' || activeHandle === 'r');
    drawHandleDot(bounds.cx, bounds.bottom, hoverHandle === 'b' || activeHandle === 'b');
    drawHandleDot(bounds.left, bounds.cy, hoverHandle === 'l' || activeHandle === 'l');

    // 9. Dimension Badge above box
    const dimText = `${Math.round(bounds.width)} × ${Math.round(bounds.height)} PX • ${aspectRatio === 'custom' ? 'CUSTOM FREEFORM' : aspectRatio}`;
    ctx.font = 'bold 11px "JetBrains Mono", monospace';
    const textW = ctx.measureText(dimText).width;
    
    ctx.fillStyle = '#0A0A0A';
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 1;
    const badgeX = bounds.cx - textW / 2 - 10;
    const badgeY = Math.max(12, bounds.top - 28);
    ctx.beginPath();
    ctx.roundRect(badgeX, badgeY, textW + 20, 22, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFD700';
    ctx.fillText(dimText, bounds.cx - textW / 2, badgeY + 15);

    ctx.restore();
  }, [image, scale, offset, boxSize, boxCenter, markedRegions, aspectRatio, hoverHandle, activeHandle, getBoxBounds]);

  // Request Animation Frame on Redraw
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver(() => {
      window.requestAnimationFrame(draw);
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [draw]);

  useEffect(() => {
    draw();
  }, [draw]);

  // Dynamic Cursor Logic
  const getCursorStyle = useCallback(() => {
    if (activeHandle || hoverHandle) {
      const h = activeHandle || hoverHandle;
      if (h === 'tl' || h === 'br') return 'nwse-resize';
      if (h === 'tr' || h === 'bl') return 'nesw-resize';
      if (h === 't' || h === 'b') return 'ns-resize';
      if (h === 'l' || h === 'r') return 'ew-resize';
    }
    if (dragMode === 'pan') return 'grabbing';
    if (dragMode === 'move-box') return 'move';
    if (isInsideBox) return 'grab';
    return 'grab';
  }, [activeHandle, hoverHandle, dragMode, isInsideBox]);

  // Mouse Down: Start Pan or Resize
  const handleMouseDown = (e: React.MouseEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    const handle = getHandleUnderPoint(px, py);
    const bounds = getBoxBounds();
    const inside = px >= bounds.left && px <= bounds.right && py >= bounds.top && py <= bounds.bottom;

    setDragStart({ x: e.clientX, y: e.clientY });
    setInitialBoxSize({ ...boxSize });
    setInitialOffset({ ...offset });
    setInitialBoxCenter({ ...boxCenter });

    if (handle) {
      setDragMode('resize');
      setActiveHandle(handle);
    } else if (inside && e.altKey) {
      setDragMode('move-box');
    } else {
      setDragMode('pan');
    }
  };

  // Mouse Move: Hover Handle Detection & Active Dragging
  const handleMouseMove = (e: React.MouseEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    if (!dragMode) {
      const handle = getHandleUnderPoint(px, py);
      setHoverHandle(handle);
      const bounds = getBoxBounds();
      const inside = px >= bounds.left && px <= bounds.right && py >= bounds.top && py <= bounds.bottom;
      setIsInsideBox(inside);
      return;
    }

    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;

    if (dragMode === 'pan') {
      setOffset({
        x: initialOffset.x + dx,
        y: initialOffset.y + dy
      });
    } else if (dragMode === 'move-box') {
      setBoxCenter({
        x: initialBoxCenter.x + dx,
        y: initialBoxCenter.y + dy
      });
    } else if (dragMode === 'resize' && activeHandle) {
      let newW = initialBoxSize.width;
      let newH = initialBoxSize.height;

      if (activeHandle === 'r') {
        newW = initialBoxSize.width + dx * 2;
      } else if (activeHandle === 'l') {
        newW = initialBoxSize.width - dx * 2;
      } else if (activeHandle === 'b') {
        newH = initialBoxSize.height + dy * 2;
      } else if (activeHandle === 't') {
        newH = initialBoxSize.height - dy * 2;
      } else if (activeHandle === 'br') {
        newW = initialBoxSize.width + dx * 2;
        newH = initialBoxSize.height + dy * 2;
      } else if (activeHandle === 'bl') {
        newW = initialBoxSize.width - dx * 2;
        newH = initialBoxSize.height + dy * 2;
      } else if (activeHandle === 'tr') {
        newW = initialBoxSize.width + dx * 2;
        newH = initialBoxSize.height - dy * 2;
      } else if (activeHandle === 'tl') {
        newW = initialBoxSize.width - dx * 2;
        newH = initialBoxSize.height - dy * 2;
      }

      const minDim = 80;
      const maxW = Math.max(minDim, containerRef.current.clientWidth - 40);
      const maxH = Math.max(minDim, containerRef.current.clientHeight - 40);

      newW = Math.max(minDim, Math.min(newW, maxW));
      newH = Math.max(minDim, Math.min(newH, maxH));

      if (aspectRatio !== 'custom') {
        setAspectRatio('custom');
      }

      setBoxSize({
        width: Math.round(newW),
        height: Math.round(newH)
      });
    }
  };

  const handleMouseUp = () => {
    setDragMode(null);
    setActiveHandle(null);
  };

  // Smooth Zoom In / Out Buttons
  const handleZoomBtn = (factor: number, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    if (!containerRef.current || !image) return;

    const { clientWidth, clientHeight } = containerRef.current;
    const centerX = clientWidth / 2 + boxCenter.x;
    const centerY = clientHeight / 2 + boxCenter.y;
    
    const newScale = Math.min(Math.max(0.05, scale * factor), 25);
    
    const imgX = (centerX - offset.x) / scale;
    const imgY = (centerY - offset.y) / scale;
    
    const newOffsetX = centerX - (imgX * newScale);
    const newOffsetY = centerY - (imgY * newScale);
    
    setScale(newScale);
    setOffset({ x: newOffsetX, y: newOffsetY });
  };

  // Smooth Wheel Zoom anchored to Cursor
  const handleWheel = (e: React.WheelEvent) => {
    if (!containerRef.current || !image) return;
    e.preventDefault();
    e.stopPropagation();

    const rect = containerRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const zoomSpeed = 0.0015;
    const zoomFactor = Math.exp(-e.deltaY * zoomSpeed);
    const newScale = Math.min(Math.max(0.05, scale * zoomFactor), 25);

    const imgX = (mouseX - offset.x) / scale;
    const imgY = (mouseY - offset.y) / scale;

    const newOffsetX = mouseX - (imgX * newScale);
    const newOffsetY = mouseY - (imgY * newScale);

    setScale(newScale);
    setOffset({ x: newOffsetX, y: newOffsetY });
  };

  // Reset View to fit container
  const resetView = (e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    if (!image || !containerRef.current) return;
    const clientWidth = Math.max(containerRef.current.clientWidth, 300);
    const clientHeight = Math.max(containerRef.current.clientHeight, 300);
    const scaleX = (clientWidth * 0.75) / (image.width || 1);
    const scaleY = (clientHeight * 0.75) / (image.height || 1);
    const initialScale = Math.min(scaleX, scaleY, 1);
    setScale(initialScale);
    setOffset({
      x: (clientWidth - image.width * initialScale) / 2,
      y: (clientHeight - image.height * initialScale) / 2
    });
    setBoxCenter({ x: 0, y: 0 });
  };

  // Extract High Quality Crop from Canvas Coordinates
  const getCropData = (): CropData | null => {
    if (!canvasRef.current || !image || !containerRef.current) return null;
    
    const bounds = getBoxBounds();
    
    const imgX = (bounds.left - offset.x) / scale;
    const imgY = (bounds.top - offset.y) / scale;
    const imgW = bounds.width / scale;
    const imgH = bounds.height / scale;

    const tempCanvas = document.createElement('canvas');
    const MAX_TEMP_DIM = 1200; 
    let tempWidth = MAX_TEMP_DIM;
    let tempHeight = MAX_TEMP_DIM;

    if (bounds.width >= bounds.height) {
      tempHeight = Math.round(MAX_TEMP_DIM * (bounds.height / bounds.width));
    } else {
      tempWidth = Math.round(MAX_TEMP_DIM * (bounds.width / bounds.height));
    }
    
    tempCanvas.width = Math.max(64, tempWidth);
    tempCanvas.height = Math.max(64, tempHeight);

    const tCtx = tempCanvas.getContext('2d');
    let base64 = '';
    
    if (tCtx) {
      tCtx.imageSmoothingEnabled = true;
      tCtx.imageSmoothingQuality = 'high';
      tCtx.drawImage(image, imgX, imgY, imgW, imgH, 0, 0, tempCanvas.width, tempCanvas.height);
      base64 = tempCanvas.toDataURL('image/png');
    }
    
    return {
      base64,
      rect: { x: imgX, y: imgY, width: imgW, height: imgH }
    };
  };

  const handleMarkRegion = () => {
    const data = getCropData();
    if (data && data.base64) {
      setMarkedRegions(prev => [...prev, data]);
    }
  };

  const handleClearRegions = () => {
    setMarkedRegions([]);
  };

  const handleEnhanceAction = () => {
    let cropToProcess: CropData | null = null;
    if (markedRegions.length > 0) {
      cropToProcess = markedRegions[0];
    } else {
      cropToProcess = getCropData();
    }

    if (cropToProcess && cropToProcess.base64) {
      onCropAndEnhance([cropToProcess], { aspectRatio, resolution, prompt });
    }
  };

  return (
    <div className="flex flex-col h-full w-full gap-4">
      {/* Top Configuration Bar */}
      <div className="flex flex-wrap justify-between items-center gap-3 shrink-0 bg-[#0A0A0A] p-3 md:p-3.5 rounded-2xl border border-[#3A4750] shadow-xl">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#FFD700]/10 border border-[#FFD700]/30 flex items-center justify-center text-[#FFD700]">
            <ScanLine size={16} />
          </div>
          <div>
            <h2 className="text-sm font-bold font-heading text-white uppercase tracking-wider flex items-center gap-2">
              <span>{markedRegions.length > 0 ? `BATCH FRAMING (${markedRegions.length} REGIONS)` : "FORENSIC VIEWPORT CALIBRATION"}</span>
            </h2>
            <p className="text-[11px] text-slate-400 font-mono-tech hidden sm:block">
              + DRAG CORNER DOTS TO RESIZE • PAN TO RE-CENTER TARGET
            </p>
          </div>
        </div>
        
        {/* Controls: Aspect Ratio & Resolution */}
        <div className="flex flex-wrap gap-2 items-center ml-auto">
          {/* Aspect Ratio Selector */}
          <div className="flex items-center gap-1.5 bg-[#000000] px-2.5 py-1 rounded-xl border border-[#3A4750]">
            <span className="text-[10px] text-slate-400 font-mono-tech font-bold uppercase">RATIO:</span>
            <select 
              className="bg-transparent text-xs text-[#FFD700] font-mono-tech font-bold border-none focus:outline-none cursor-pointer pr-1"
              value={aspectRatio}
              onChange={(e) => {
                const val = e.target.value as AspectRatio;
                setAspectRatio(val);
                if (val !== 'custom') {
                  setBoxSize(getAspectRatioDim(val, 340));
                }
              }}
              title="Target Aspect Ratio"
            >
              <option value="custom" className="bg-[#0A0A0A] text-white">✨ Custom (Freeform)</option>
              <option value="1:1" className="bg-[#0A0A0A] text-white">1:1 Square (Avatar)</option>
              <option value="3:4" className="bg-[#0A0A0A] text-white">3:4 Portrait</option>
              <option value="4:3" className="bg-[#0A0A0A] text-white">4:3 Standard</option>
              <option value="9:16" className="bg-[#0A0A0A] text-white">9:16 Mobile Story</option>
              <option value="16:9" className="bg-[#0A0A0A] text-white">16:9 Widescreen</option>
              <option value="21:9" className="bg-[#0A0A0A] text-white">21:9 Ultra-Wide</option>
            </select>
          </div>

          {/* Resolution Selector */}
          <div className="flex items-center gap-1.5 bg-[#000000] px-2.5 py-1 rounded-xl border border-[#3A4750]">
            <span className="text-[10px] text-slate-400 font-mono-tech font-bold uppercase">TARGET:</span>
            <select 
              className="bg-transparent text-xs text-[#FFD700] font-mono-tech font-bold border-none focus:outline-none cursor-pointer pr-1"
              value={resolution}
              onChange={(e) => setResolution(e.target.value as ImageResolution)}
              title="Enhancement Quality"
            >
              <option value="1K" className="bg-[#0A0A0A] text-white">1K HD</option>
              <option value="2K" className="bg-[#0A0A0A] text-white">2K QuadHD</option>
              <option value="4K" className="bg-[#0A0A0A] text-white">4K UltraHD (Master)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Canvas Area Container */}
      <div 
        ref={containerRef} 
        className="flex-1 min-h-[460px] md:min-h-[520px] relative overflow-hidden rounded-3xl border border-[#3A4750] bg-[#000000] shadow-2xl group select-none"
        style={{ cursor: getCursorStyle() }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
      >
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
        
        {/* Floating Zoom & Centering Controls */}
        <div 
          className="absolute bottom-6 right-6 flex flex-col gap-1.5 bg-[#0A0A0A]/95 backdrop-blur-md border border-[#3A4750] p-1.5 rounded-xl shadow-2xl transition-opacity opacity-85 group-hover:opacity-100 z-30"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          <button 
            type="button"
            className="p-2 hover:bg-[#1A1A1A] rounded-lg text-[#FFD700] hover:text-white transition-colors"
            onClick={(e) => handleZoomBtn(1.25, e)}
            title="Zoom In"
          >
            <ZoomIn size={18} />
          </button>
          <button 
            type="button"
            className="p-2 hover:bg-[#1A1A1A] rounded-lg text-slate-300 hover:text-white transition-colors"
            onClick={(e) => handleZoomBtn(0.8, e)}
            title="Zoom Out"
          >
            <ZoomOut size={18} />
          </button>
          <button 
            type="button"
            className="p-2 hover:bg-[#1A1A1A] rounded-lg text-slate-300 hover:text-white transition-colors"
            onClick={(e) => resetView(e)}
            title="Fit to Screen"
          >
            <Move size={18} />
          </button>
        </div>
        
        {/* Helper Tip Badge */}
        <div className="absolute top-4 left-4 bg-[#000000]/90 backdrop-blur border border-[#3A4750] text-slate-200 text-xs px-3.5 py-1.5 rounded-full pointer-events-none flex items-center gap-2 shadow-lg font-mono-tech">
          <span className="w-2 h-2 rounded-full bg-[#FFD700] animate-pulse"></span>
          <span>DRAG CORNERS TO RESIZE • PAN CANVAS TO POSITION</span>
        </div>

        {/* Zoom Scale Pill */}
        {scale > 0 && (
          <div className="absolute bottom-6 left-6 bg-[#000000]/90 backdrop-blur text-slate-400 text-[11px] px-3 py-1.5 rounded-full font-mono-tech border border-[#3A4750] pointer-events-none">
            {Math.round(scale * 100)}% SCALE
          </div>
        )}
      </div>

      {/* Bottom Controls Bar */}
      <div className="flex justify-between items-center bg-[#0A0A0A] p-3 md:p-4 rounded-2xl border border-[#3A4750] shrink-0 flex-wrap gap-3 shadow-xl">
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={onCancel} className="text-xs md:text-sm">
            Cancel
          </Button>
          {canUndo && onUndo && (
            <Button variant="secondary" onClick={onUndo} className="text-xs md:text-sm" title="Undo last enhancement">
              <Undo2 size={16} /> Undo
            </Button>
          )}
          {markedRegions.length > 0 && (
            <Button variant="danger" onClick={handleClearRegions} className="text-xs md:text-sm">
              <Trash2 size={16} /> Clear ({markedRegions.length})
            </Button>
          )}
        </div>

        {/* Prompt Input */}
        <div className="flex-1 min-w-[200px] max-w-lg mx-1">
          <input 
            type="text" 
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Forensic instructions (e.g. 'sharp iris details', 'remove blur', 'preserve skin texture')..."
            className="w-full bg-[#000000] border border-[#3A4750] focus:border-[#FFD700] rounded-xl px-3.5 py-2.5 text-xs md:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#FFD700]/20 shadow-inner transition-all"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 md:gap-3 ml-auto">
          <Button 
            onClick={handleMarkRegion} 
            variant="outline"
            className="text-xs md:text-sm"
            title="Queue this framed area for batch enhancement"
          >
            <Plus size={16} /> Mark Region
          </Button>

          <Button 
            onClick={handleEnhanceAction} 
            variant="gold"
            className="text-xs md:text-sm px-6 py-2.5 font-black uppercase tracking-wider"
          >
            {markedRegions.length > 0 ? (
              <><Layers size={16} /> Reconstruct Batch ({markedRegions.length})</>
            ) : (
              <><Sparkles size={16} /> Reconstruct in {resolution}</>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default FaceZoomer;

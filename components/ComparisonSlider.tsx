import React, { useState, useRef, useEffect, useCallback } from 'react';
import Button from './Button';
import { 
  ArrowLeft, 
  RotateCw, 
  Download, 
  ZoomIn, 
  ZoomOut, 
  Move, 
  Sparkles, 
  Copy, 
  Check, 
  Columns2, 
  SplitSquareVertical, 
  Maximize2, 
  SlidersHorizontal, 
  History, 
  Undo2, 
  Wand2, 
  Crop as CropIcon,
  Image as ImageIcon,
  CheckCircle2,
  ScanLine,
  Layers
} from 'lucide-react';
import { AspectRatio, ImageResolution, EnhancedVersion, SourceImageItem } from '../types';

interface ComparisonSliderProps {
  beforeImage: string;
  afterImage: string;
  originalFullImage?: string;
  sourceImages?: SourceImageItem[]; // For multi-image synthesis comparison
  currentConfig: {
    aspectRatio: AspectRatio;
    resolution: ImageResolution;
    prompt?: string;
  };
  versions: EnhancedVersion[];
  currentVersionIndex: number;
  onSelectVersion: (index: number) => void;
  onDownload: () => void;
  onNewPhoto: () => void;
  onRecrop: () => void;
  onRefine: (editPrompt: string, config: { aspectRatio: AspectRatio; resolution: ImageResolution }) => Promise<void>;
  isRefining?: boolean;
}

const PRESET_PROMPTS = [
  { label: '✨ Smooth Skin', prompt: 'Subtly smooth skin texture while preserving natural pores and realistic fine forensic details' },
  { label: '📸 Studio Lighting', prompt: 'Add crisp professional studio portrait lighting with balanced catchlights in the eyes' },
  { label: '👁️ Sharpen Eyes', prompt: 'Sharpen iris contrast, specular corneal reflections, and forensic clarity in the gaze' },
  { label: '🌅 Golden Hour', prompt: 'Infuse warm sunset golden-hour lighting and subtle warm skin tones' },
  { label: '💇 Refine Hair', prompt: 'Neaten flyaway hair strands while keeping natural hair texture and realism' },
  { label: '🌿 Cinematic Bokeh', prompt: 'Add soft depth of field background blur to make the subject pop with clarity' },
  { label: '🎞️ Forensic B&W', prompt: 'Convert to high-contrast monochrome forensic photographic document' },
];

export const ComparisonSlider: React.FC<ComparisonSliderProps> = ({
  beforeImage,
  afterImage,
  originalFullImage,
  sourceImages = [],
  currentConfig,
  versions,
  currentVersionIndex,
  onSelectVersion,
  onDownload,
  onNewPhoto,
  onRecrop,
  onRefine,
  isRefining = false,
}) => {
  
  const [sliderPosition, setSliderPosition] = useState(50);
  console.log("ComparisonSlider render: afterImage length=", afterImage ? afterImage.length : "null");
  const containerRef = useRef<HTMLDivElement>(null);

  // View modes: 'slider' | 'side-by-side' | 'enhanced-only'
  const [viewMode, setViewMode] = useState<'slider' | 'side-by-side' | 'enhanced-only'>('slider');
  
  // Active comparison source image for multi-image synthesis
  const [selectedSourceIdx, setSelectedSourceIdx] = useState<number>(0);
  const [compareSource, setCompareSource] = useState<'crop' | 'full' | 'multi'>('crop');

  // Zoom & Pan State
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  // Edit / Refine State
  const [editPrompt, setEditPrompt] = useState('');
  const [editResolution, setEditResolution] = useState<ImageResolution>(currentConfig.resolution || '4K');
  const [editAspectRatio, setEditAspectRatio] = useState<AspectRatio>(currentConfig.aspectRatio || '1:1');
  const [copied, setCopied] = useState(false);

  // Determine which beforeImage to show
  let activeBeforeImage = beforeImage;
  if (sourceImages.length > 0 && sourceImages[selectedSourceIdx]) {
    activeBeforeImage = sourceImages[selectedSourceIdx].url || sourceImages[selectedSourceIdx].base64;
  } else if (compareSource === 'full' && originalFullImage) {
    activeBeforeImage = originalFullImage;
  }

  // Handlers for Slider & Pan
  const handleMouseDown = (e: React.MouseEvent | React.TouchEvent) => {
    const target = e.target as HTMLElement;
    const isHandle = target.closest('.slider-handle');

    if (e.type !== 'touchstart') {
      e.preventDefault();
    }

    if (viewMode === 'slider' && (isHandle || scale === 1)) {
      setIsResizing(true);
      updateSliderPosition(e);
    } else {
      setIsPanning(true);
      const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
      setDragStart({ x: clientX - pan.x, y: clientY - pan.y });
    }
  };

  const updateSliderPosition = (e: React.MouseEvent | React.TouchEvent | MouseEvent | TouchEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const clientX = 'touches' in e ? (e as any).touches[0].clientX : (e as any).clientX;
    const x = clientX - rect.left;
    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
    console.log("Slider Pos:", percentage); setSliderPosition(percentage);
  };

  const handleMouseMove = useCallback((e: MouseEvent | TouchEvent) => {
    if (isResizing && viewMode === 'slider') {
      e.preventDefault();
      updateSliderPosition(e);
    } else if (isPanning) {
      e.preventDefault();
      const clientX = 'touches' in e ? (e as any).touches[0].clientX : (e as any).clientX;
      const clientY = 'touches' in e ? (e as any).touches[0].clientY : (e as any).clientY;
      setPan({
        x: clientX - dragStart.x,
        y: clientY - dragStart.y
      });
    }
  }, [isResizing, isPanning, dragStart, viewMode]);

  const handleMouseUp = useCallback(() => {
    setIsPanning(false);
    setIsResizing(false);
  }, []);

  useEffect(() => {
    if (isPanning || isResizing) {
      window.addEventListener('mouseup', handleMouseUp);
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseleave', handleMouseUp);
      window.addEventListener('touchend', handleMouseUp);
      window.addEventListener('touchmove', handleMouseMove, { passive: false });
    }
    return () => {
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseUp);
      window.removeEventListener('touchend', handleMouseUp);
      window.removeEventListener('touchmove', handleMouseMove);
    };
  }, [isPanning, isResizing, handleMouseMove, handleMouseUp]);

  const handleWheel = (e: React.WheelEvent) => {
    if (!containerRef.current) return;
    e.preventDefault();

    const rect = containerRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    const delta = -Math.sign(e.deltaY) * 0.1;
    const zoomFactor = Math.pow(1.1, delta);
    const newScale = Math.min(Math.max(1, scale * zoomFactor), 8);
    
    if (newScale === 1) {
      setPan({ x: 0, y: 0 });
    } else {
      const scaleRatio = newScale / scale;
      const newPanX = mouseX - (mouseX - pan.x) * scaleRatio;
      const newPanY = mouseY - (mouseY - pan.y) * scaleRatio;
      setPan({ x: newPanX, y: newPanY });
    }
    
    setScale(newScale);
  };

  const handleZoomBtn = (factor: number) => {
    const newScale = Math.min(Math.max(1, scale * factor), 8);
    if (newScale === 1) {
      setPan({ x: 0, y: 0 });
    } else {
      setPan(prev => ({
        x: prev.x * (newScale / scale),
        y: prev.y * (newScale / scale)
      }));
    }
    setScale(newScale);
  };

  const resetZoom = () => {
    setScale(1);
    setPan({ x: 0, y: 0 });
  };

  const handleCopyImage = async () => {
    try {
      const res = await fetch(afterImage);
      const blob = await res.blob();
      await navigator.clipboard.write([
        new ClipboardItem({ [blob.type]: blob })
      ]);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy image to clipboard', err);
    }
  };

  const handleRefineSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editPrompt.trim() || isRefining) return;
    await onRefine(editPrompt, { aspectRatio: editAspectRatio, resolution: editResolution });
    setEditPrompt('');
  };

  return (
    <div className="flex flex-col h-full w-full gap-4 max-w-7xl mx-auto">
      {/* Top Header & Forensic Toolbar */}
      <div className="flex flex-wrap justify-between items-center gap-3 bg-[#0A0A0A] p-3 md:p-4 rounded-2xl border border-[#3A4750] shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#FFD700]/10 border border-[#FFD700]/30 flex items-center justify-center text-[#FFD700]">
            <Sparkles size={18} />
          </div>
          <div>
            <h2 className="text-sm md:text-base font-bold font-heading text-white uppercase tracking-wider flex items-center gap-2">
              Forensic Analysis & Master Viewer
              <span className="text-[10px] bg-[#FFD700] text-[#000000] px-2 py-0.5 rounded-full font-mono-tech font-black">
                {currentConfig.resolution} NATIVE
              </span>
            </h2>
            <p className="text-xs text-slate-400 font-mono-tech">
              STATUS: RECONSTRUCTION_COMPLETE • {versions.length > 1 ? `VERSION #${currentVersionIndex + 1} OF ${versions.length}` : 'MASTER RENDER'}
            </p>
          </div>
        </div>

        {/* View Mode Switchers & Primary CTAs */}
        <div className="flex flex-wrap items-center gap-2">
          {/* View Modes */}
          <div className="flex items-center bg-[#000000] p-1 rounded-xl border border-[#3A4750]">
            <button
              type="button"
              onClick={() => setViewMode('slider')}
              className={`px-3 py-1.5 rounded-lg text-xs font-heading font-bold uppercase transition-all flex items-center gap-1.5 ${
                viewMode === 'slider'
                  ? 'bg-[#FFD700] text-[#000000] shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Interactive Comparison Slider"
            >
              <SplitSquareVertical size={14} /> Slider
            </button>
            <button
              type="button"
              onClick={() => setViewMode('side-by-side')}
              className={`px-3 py-1.5 rounded-lg text-xs font-heading font-bold uppercase transition-all flex items-center gap-1.5 ${
                viewMode === 'side-by-side'
                  ? 'bg-[#FFD700] text-[#000000] shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Side-by-Side Dual View"
            >
              <Columns2 size={14} /> Dual View
            </button>
            <button
              type="button"
              onClick={() => setViewMode('enhanced-only')}
              className={`px-3 py-1.5 rounded-lg text-xs font-heading font-bold uppercase transition-all flex items-center gap-1.5 ${
                viewMode === 'enhanced-only'
                  ? 'bg-[#FFD700] text-[#000000] shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Enhanced Result Only"
            >
              <Maximize2 size={14} /> Result Only
            </button>
          </div>

          {/* Quick Actions */}
          <Button 
            variant="outline" 
            onClick={handleCopyImage} 
            className="text-xs px-3 py-1.5"
            title="Copy high-res image to clipboard"
          >
            {copied ? <><Check size={14} className="text-[#FFD700]" /> Copied</> : <><Copy size={14} /> Copy</>}
          </Button>

          <Button 
            variant="gold" 
            onClick={onDownload} 
            className="text-xs px-4 py-1.5 font-bold uppercase tracking-wider shadow-lg"
          >
            <Download size={15} /> Download {currentConfig.resolution}
          </Button>
        </div>
      </div>

      {/* Main Comparison Canvas Area */}
      <div className="flex-1 min-h-[460px] md:min-h-[520px] relative rounded-3xl overflow-hidden border border-[#3A4750] bg-[#000000] shadow-2xl flex flex-col justify-center items-center group select-none">
        
        {/* SLIDER VIEW MODE */}
        {viewMode === 'slider' && (
          <div 
            ref={containerRef}
            className={`relative w-full h-full overflow-hidden ${isPanning ? 'cursor-grabbing' : (scale > 1 ? 'cursor-grab' : 'default')}`}
            onMouseDown={handleMouseDown}
            onTouchStart={handleMouseDown}
            onWheel={handleWheel}
          >
            {/* Enhanced Image (Base Background) */}
            <div 
              className="absolute inset-0 w-full h-full flex items-center justify-center pointer-events-none"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
                transformOrigin: 'center',
                transition: isPanning ? 'none' : 'transform 0.1s ease-out'
              }}
            >
              <img 
                src={afterImage} 
                key={afterImage}
                alt="Enhanced 4K Portrait" 
                className="max-w-full max-h-full object-contain select-none"
                draggable={false}
              />
            </div>

            {/* Before / Original Image (Clipped Overlay) */}
            <div 
              className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none"
              style={{ 
                clipPath: `inset(0 ${100 - sliderPosition}% 0 0)`,
                WebkitClipPath: `inset(0 ${100 - sliderPosition}% 0 0)`
              }}
            >
              <div 
                className="w-full h-full flex items-center justify-center"
                style={{
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
                  transformOrigin: 'center',
                  transition: isPanning ? 'none' : 'transform 0.1s ease-out'
                }}
              >
                <img 
                  src={activeBeforeImage} 
                  alt="Original" 
                  className="max-w-full max-h-full object-contain select-none"
                  draggable={false}
                />
              </div>
            </div>

            {/* Badges */}
            <div className="absolute top-4 left-4 bg-[#000000]/90 backdrop-blur-md text-slate-200 border border-[#3A4750] px-3 py-1.5 rounded-full text-xs font-mono-tech font-semibold select-none pointer-events-none shadow-xl">
              ORIGINAL SOURCE
            </div>

            <div className="absolute top-4 right-4 bg-[#FFD700] text-[#000000] px-3.5 py-1.5 rounded-full text-xs font-heading font-black tracking-wider uppercase select-none pointer-events-none shadow-2xl flex items-center gap-1.5">
              <Sparkles size={14} /> ENHANCED {currentConfig.resolution}
            </div>

            {/* Slider Handle in Neural Gold */}
            <div 
              className="absolute top-0 bottom-0 w-1 bg-[#FFD700] cursor-ew-resize shadow-[0_0_18px_rgba(255,215,0,0.8)] z-10 slider-handle"
              style={{ left: `${sliderPosition}%` }}
            >
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 bg-[#FFD700] rounded-full shadow-2xl flex items-center justify-center text-[#000000] transform active:scale-115 transition-transform ring-4 ring-[#FFD700]/30 font-black">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 8L22 12L18 16" />
                  <path d="M6 8L2 12L6 16" />
                </svg>
              </div>
            </div>
          </div>
        )}

        {/* SIDE BY SIDE VIEW MODE */}
        {viewMode === 'side-by-side' && (
          <div className="w-full h-full grid grid-cols-1 md:grid-cols-2 gap-3 p-3 bg-[#000000]">
            {/* Left: Original */}
            <div className="relative w-full h-full bg-[#0A0A0A] rounded-2xl overflow-hidden flex items-center justify-center border border-[#3A4750]">
              <img 
                src={activeBeforeImage} 
                alt="Original" 
                className="max-w-full max-h-full object-contain"
              />
              <div className="absolute top-3 left-3 bg-[#000000]/90 backdrop-blur-md text-slate-200 border border-[#3A4750] px-2.5 py-1 rounded-full text-xs font-mono-tech font-semibold">
                ORIGINAL SOURCE
              </div>
            </div>

            {/* Right: Enhanced */}
            <div className="relative w-full h-full bg-[#0A0A0A] rounded-2xl overflow-hidden flex items-center justify-center border border-[#FFD700]/40">
              <img 
                src={afterImage} 
                key={afterImage}
                alt="Enhanced Result" 
                className="max-w-full max-h-full object-contain"
              />
              <div className="absolute top-3 right-3 bg-[#FFD700] text-[#000000] px-3 py-1 rounded-full text-xs font-heading font-black tracking-wider uppercase flex items-center gap-1 shadow-lg">
                <Sparkles size={12} /> ENHANCED {currentConfig.resolution}
              </div>
            </div>
          </div>
        )}

        {/* ENHANCED ONLY VIEW MODE */}
        {viewMode === 'enhanced-only' && (
          <div 
            ref={containerRef}
            className={`relative w-full h-full overflow-hidden ${isPanning ? 'cursor-grabbing' : (scale > 1 ? 'cursor-grab' : 'default')}`}
            onMouseDown={handleMouseDown}
            onTouchStart={handleMouseDown}
            onWheel={handleWheel}
          >
            <div 
              className="w-full h-full flex items-center justify-center"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
                transformOrigin: 'center',
                transition: isPanning ? 'none' : 'transform 0.1s ease-out'
              }}
            >
              <img 
                src={afterImage} 
                key={afterImage}
                alt="Enhanced 4K Portrait" 
                className="max-w-full max-h-full object-contain pointer-events-none select-none"
              />
            </div>
            <div className="absolute top-4 right-4 bg-[#FFD700] text-[#000000] px-3.5 py-1.5 rounded-full text-xs font-heading font-black uppercase tracking-wider flex items-center gap-1.5 shadow-xl">
              <Sparkles size={14} /> FULL {currentConfig.resolution} MASTERPIECE
            </div>
          </div>
        )}

        {/* Floating Zoom & Pan Controls */}
        <div 
          className="absolute bottom-6 right-6 flex flex-col gap-1.5 bg-[#0A0A0A]/95 backdrop-blur-md border border-[#3A4750] p-1.5 rounded-xl shadow-2xl transition-opacity opacity-80 group-hover:opacity-100 z-30"
          onMouseDown={(e) => e.stopPropagation()} 
          onClick={(e) => e.stopPropagation()}
        >
          <button 
            type="button"
            className="p-2 hover:bg-[#1A1A1A] rounded-lg text-[#FFD700] hover:text-white transition-colors"
            onClick={(e) => { e.stopPropagation(); handleZoomBtn(1.25); }}
            title="Zoom In"
          >
            <ZoomIn size={18} />
          </button>
          <button 
            type="button"
            className="p-2 hover:bg-[#1A1A1A] rounded-lg text-slate-300 hover:text-white transition-colors"
            onClick={(e) => { e.stopPropagation(); handleZoomBtn(0.8); }}
            title="Zoom Out"
          >
            <ZoomOut size={18} />
          </button>
          <button 
            type="button"
            className="p-2 hover:bg-[#1A1A1A] rounded-lg text-slate-300 hover:text-white transition-colors"
            onClick={(e) => { e.stopPropagation(); resetZoom(); }}
            title="Fit to Screen"
          >
            <Move size={18} />
          </button>
        </div>

        {/* Multi-Source Switcher (If multiple source photos exist) */}
        {sourceImages.length > 1 && (
          <div className="absolute bottom-6 left-6 flex items-center gap-1.5 bg-[#0A0A0A]/95 backdrop-blur-md p-1.5 rounded-xl border border-[#3A4750] z-20">
            <span className="text-[10px] text-slate-400 font-mono-tech px-2">COMPARE WITH:</span>
            {sourceImages.map((srcImg, idx) => (
              <button
                key={srcImg.id}
                type="button"
                onClick={() => setSelectedSourceIdx(idx)}
                className={`text-[11px] font-mono-tech font-bold px-2 py-1 rounded-lg transition-colors ${
                  selectedSourceIdx === idx
                    ? 'bg-[#FFD700] text-[#000000]'
                    : 'text-slate-400 hover:text-white hover:bg-[#1A1A1A]'
                }`}
              >
                Image #{idx + 1}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Version History Navigation Bar */}
      {versions.length > 1 && (
        <div className="bg-[#0A0A0A] p-3 rounded-2xl border border-[#3A4750] shadow-lg flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2 text-xs text-slate-300 font-mono-tech">
            <History size={15} className="text-[#FFD700]" />
            <span className="font-bold uppercase">RECONSTRUCTION VERSION TIMELINE:</span>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full">
            {versions.map((ver, idx) => (
              <button
                key={ver.id}
                type="button"
                onClick={() => onSelectVersion(idx)}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono-tech transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  idx === currentVersionIndex
                    ? 'bg-[#FFD700] text-[#000000] font-bold shadow-md'
                    : 'bg-[#000000] text-slate-400 hover:text-white border border-[#3A4750]'
                }`}
              >
                <span>v{idx + 1}</span>
                <span className="text-[10px] opacity-75">{ver.resolution}</span>
                {idx === currentVersionIndex && <CheckCircle2 size={12} />}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Prompt Refinement & Iterative Editing Section */}
      <div className="bg-[#0A0A0A] border border-[#3A4750] rounded-2xl p-4 md:p-5 shadow-2xl space-y-4">
        <div className="flex justify-between items-center flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Wand2 size={18} className="text-[#FFD700]" />
            <h3 className="text-sm md:text-base font-heading font-bold text-white uppercase tracking-wider">
              Iterative Refinement & Prompt Directives
            </h3>
          </div>
          <span className="text-xs text-slate-400 font-mono-tech">
            ASK FOR SPECIFIC RETOUCHES, LIGHTING OR DETAIL ADJUSTMENTS
          </span>
        </div>

        {/* Quick Refine Pills */}
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-[11px] text-slate-400 font-mono-tech uppercase font-bold mr-1">
            QUICK ENHANCE:
          </span>
          {PRESET_PROMPTS.map((preset, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setEditPrompt(preset.prompt)}
              className="text-xs bg-[#000000] hover:bg-[#1A1A1A] text-slate-300 hover:text-[#FFD700] border border-[#3A4750] hover:border-[#FFD700]/50 px-2.5 py-1 rounded-lg transition-colors font-sans"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Prompt Input Form */}
        <form onSubmit={handleRefineSubmit} className="flex flex-col sm:flex-row gap-3 items-stretch">
          <div className="flex-1 relative">
            <input 
              type="text"
              value={editPrompt}
              onChange={(e) => setEditPrompt(e.target.value)}
              placeholder="e.g. 'Make eyes sharper and add warm studio lighting', 'smooth hair frizz', 'enhance smile naturally'..."
              disabled={isRefining}
              className="w-full bg-[#000000] border border-[#3A4750] focus:border-[#FFD700] rounded-xl px-4 py-3 text-xs md:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#FFD700]/20 shadow-inner"
            />
          </div>

          <div className="flex gap-2 shrink-0">
            {/* Resolution Selector for Refine */}
            <select
              value={editResolution}
              onChange={(e) => setEditResolution(e.target.value as ImageResolution)}
              disabled={isRefining}
              className="bg-[#000000] text-xs text-[#FFD700] font-mono-tech font-bold px-3 py-2 rounded-xl border border-[#3A4750] focus:outline-none cursor-pointer"
            >
              <option value="4K">4K UltraHD</option>
              <option value="2K">2K QuadHD</option>
              <option value="1K">1K HighDef</option>
            </select>

            <Button 
              type="submit"
              variant="gold"
              isLoading={isRefining}
              disabled={!editPrompt.trim() || isRefining}
              className="px-6 py-2.5 text-xs md:text-sm font-bold uppercase tracking-wider shadow-lg"
            >
              <Sparkles size={16} /> Apply Refinement
            </Button>
          </div>
        </form>

        {/* Global Bottom Actions */}
        <div className="flex justify-between items-center pt-2 border-t border-[#3A4750]/60 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={onNewPhoto} className="text-xs">
              <RotateCw size={14} /> Upload Different Source
            </Button>
            <Button variant="outline" onClick={onRecrop} className="text-xs">
              <CropIcon size={14} /> Adjust Viewport / Framing
            </Button>
          </div>

          <div className="text-[11px] text-slate-400 font-mono-tech">
            AETHERIS FORENSIC CLARITY ENGINE // 4K PIPELINE ACTIVE
          </div>
        </div>
      </div>
    </div>
  );
};

export default ComparisonSlider;

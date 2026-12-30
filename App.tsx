import React, { useState, useEffect } from 'react';
import { enhanceFace, editAndRefineFace, synthesizeMultipleImages } from './services/geminiService';
import { 
  AppStep, 
  AppMode, 
  ImageState, 
  MultiImageState, 
  CropData, 
  AspectRatio, 
  ImageResolution, 
  EnhancedVersion, 
  SourceImageItem 
} from './types';
import FaceZoomer from './components/FaceZoomer';
import Button from './components/Button';
import ComparisonSlider from './components/ComparisonSlider';
import ImageUploader from './components/ImageUploader';
import MultiImageSynthesizer from './components/MultiImageSynthesizer';
import AdvancedFeaturesModal from './components/AdvancedFeaturesModal';
import ScreenWatcher, { LogEntry } from './components/ScreenWatcher';
import { 
  ShieldCheck, 
  Sparkles, 
  Scan, 
  Layers, 
  Key, 
  RotateCw, 
  AlertTriangle, 
  Cpu, 
  Database,
  Crosshair,
  Wand2
} from 'lucide-react';

const App: React.FC = () => { 
  const [mode, setMode] = useState<AppMode>('SINGLE_ENHANCE');
  const [step, setStep] = useState<AppStep>(AppStep.IDLE);
  const [isAdvancedModalOpen, setIsAdvancedModalOpen] = useState(false);
  const [isScreenWatcherOpen, setIsScreenWatcherOpen] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([
    {
      id: 'init_1',
      timestamp: new Date().toLocaleTimeString(),
      type: 'info',
      message: 'Google AI Screen Watcher initialized',
      details: 'Active monitor watching image generation, 4K rendering output, and fallback healing.'
    }
  ]);

  const addLog = (type: 'success' | 'error' | 'warning' | 'info', message: string, details?: string) => {
    setLogs(prev => [
      {
        id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
        timestamp: new Date().toLocaleTimeString(),
        type,
        message,
        details
      },
      ...prev
    ]);
  };
  
  // Single image state
  const [imageState, setImageState] = useState<ImageState | null>(null);
  
  // Multi image state
  const [multiState, setMultiState] = useState<MultiImageState>({
    images: [],
    prompt: '',
    aspectRatio: '1:1',
    resolution: '4K',
    enhancedUrl: null,
    history: [],
    currentVersionIndex: 0
  });

  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRefining, setIsRefining] = useState(false);

  // State for FaceZoomer config
  const [currentConfig, setCurrentConfig] = useState<{
    aspectRatio: AspectRatio;
    resolution: ImageResolution;
    prompt?: string;
  }>({
    aspectRatio: '1:1',
    resolution: '4K',
    prompt: '',
  });

  // Workflow 1: Single image upload
  const handleSingleImageSelected = (file: File) => {
    if (!file) return;
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = (reader.result as string).split(',')[1];
      setImageState({
        originalUrl: reader.result as string,
        originalBase64: base64,
        mimeType: file.type,
        currentCrop: null,
        enhancedUrl: null,
        history: [],
        currentVersionIndex: 0,
      });
      setCurrentConfig({
        aspectRatio: '1:1',
        resolution: '4K',
        prompt: '',
      });
      setStep(AppStep.SELECTING);
    };
    reader.readAsDataURL(file);
  };

  // Workflow 2: Multi image selected
  const handleMultiImagesSelected = (items: SourceImageItem[]) => {
    if (items.length === 0) return;
    setError(null);
    setMultiState(prev => ({
      ...prev,
      images: items,
      enhancedUrl: null,
      history: [],
      currentVersionIndex: 0
    }));
    setStep(AppStep.MULTI_SETUP);
  };

  // Single Crop & Enhance Trigger
  const handleCropAndEnhance = async (
    crops: CropData[], 
    config: { aspectRatio: AspectRatio; resolution: ImageResolution; prompt?: string }
  ) => {
    if (!imageState || crops.length === 0) {
      setError("No crop area identified for forensic reconstruction.");
      return;
    }

    const cropToProcess = crops[0];
    setImageState(prev => prev ? { ...prev, currentCrop: cropToProcess } : null);
    setCurrentConfig(config);


    setStep(AppStep.PROCESSING);
    setError(null);
    setIsProcessing(true);
    addLog('info', `Initiating 4K Forensic Enhancement (Resolution: ${config.resolution}, Aspect: ${config.aspectRatio})`, config.prompt ? `Prompt: ${config.prompt}` : 'No custom prompt');

    try {
      const resultUrl = await enhanceFace(cropToProcess, config);

      // Auto-download result
      const downloadLink = document.createElement('a');
      downloadLink.href = resultUrl;
      downloadLink.download = `aetheris-enhanced-${Date.now()}.png`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);

      const initialVer: EnhancedVersion = {
        id: `v_${Date.now()}`,
        url: resultUrl,
        prompt: config.prompt || 'Initial Forensic 4K Enhancement',
        resolution: config.resolution,
        aspectRatio: config.aspectRatio,
        timestamp: Date.now(),
      };

      setImageState(prev => prev ? { 
        ...prev, 
        enhancedUrl: resultUrl,
        history: [initialVer],
        currentVersionIndex: 0,
      } : null);
      setStep(AppStep.RESULT);
      addLog('success', `4K Enhancement successfully generated and rendered on screen.`);
    } catch (err: any) {
      const errMsg = err.message || "Forensic processing failed. Please retry.";
      setError(errMsg);
      setStep(AppStep.SELECTING);
      addLog('error', `Enhancement failed or returned invalid output`, errMsg);
    } finally {
      setIsProcessing(false);
    }
  };

  // Multi-Image Synthesis Trigger
  const handleExecuteMultiSynthesis = async (
    images: SourceImageItem[],
    prompt: string,
    config: { aspectRatio: AspectRatio; resolution: ImageResolution }
  ) => {
    if (images.length < 2) {
      setError("Multi-image synthesis requires at least 2 source images.");
      return;
    }

    setCurrentConfig({
      aspectRatio: config.aspectRatio,
      resolution: config.resolution,
      prompt
    });


    setStep(AppStep.PROCESSING);
    setError(null);
    setIsProcessing(true);

    try {
      const resultUrl = await synthesizeMultipleImages(images, prompt, config);

      const initialVer: EnhancedVersion = {
        id: `v_${Date.now()}`,
        url: resultUrl,
        prompt: prompt,
        resolution: config.resolution,
        aspectRatio: config.aspectRatio,
        timestamp: Date.now(),
      };

      setMultiState(prev => ({
        ...prev,
        images,
        prompt,
        aspectRatio: config.aspectRatio,
        resolution: config.resolution,
        enhancedUrl: resultUrl,
        history: [initialVer],
        currentVersionIndex: 0,
      }));
      setStep(AppStep.RESULT);
    } catch (err: any) {
      setError(err.message || "Multi-image synthesis encountered an error. Please adjust prompt or retry.");
      setStep(AppStep.MULTI_SETUP);
    } finally {
      setIsProcessing(false);
    }
  };

  // Refine & Prompt Modification
  const handleRefine = async (
    editPrompt: string, 
    config: { aspectRatio: AspectRatio; resolution: ImageResolution }
  ) => {
    const activeUrl = mode === 'SINGLE_ENHANCE'
      ? (imageState?.history?.[imageState.currentVersionIndex ?? 0]?.url || imageState?.enhancedUrl)
      : (multiState.history?.[multiState.currentVersionIndex ?? 0]?.url || multiState.enhancedUrl);

    if (!activeUrl) return;


    setIsRefining(true);
    setError(null);

    try {
      const newResultUrl = await editAndRefineFace(activeUrl, editPrompt, config);

      const newVersion: EnhancedVersion = {
        id: `v_${Date.now()}`,
        url: newResultUrl,
        prompt: editPrompt,
        resolution: config.resolution,
        aspectRatio: config.aspectRatio,
        timestamp: Date.now(),
      };

      if (mode === 'SINGLE_ENHANCE') {
        setImageState(prev => {
          if (!prev) return null;
          const history = prev.history ? [...prev.history, newVersion] : [newVersion];
          return {
            ...prev,
            enhancedUrl: newResultUrl,
            history,
            currentVersionIndex: history.length - 1,
          };
        });
      } else {
        setMultiState(prev => {
          const history = [...prev.history, newVersion];
          return {
            ...prev,
            enhancedUrl: newResultUrl,
            history,
            currentVersionIndex: history.length - 1
          };
        });
      }

      setCurrentConfig(prev => ({
        ...prev,
        resolution: config.resolution,
        aspectRatio: config.aspectRatio,
        prompt: editPrompt,
      }));
    } catch (err: any) {
      setError(err.message || "Failed to apply refinement directive.");
    } finally {
      setIsRefining(false);
    }
  };

  const handleSelectVersion = (index: number) => {
    if (mode === 'SINGLE_ENHANCE') {
      if (!imageState || !imageState.history || !imageState.history[index]) return;
      const ver = imageState.history[index];
      setImageState(prev => prev ? {
        ...prev,
        enhancedUrl: ver.url,
        currentVersionIndex: index,
      } : null);
      setCurrentConfig(prev => ({
        ...prev,
        resolution: ver.resolution,
        aspectRatio: ver.aspectRatio,
        prompt: ver.prompt,
      }));
    } else {
      if (!multiState.history[index]) return;
      const ver = multiState.history[index];
      setMultiState(prev => ({
        ...prev,
        enhancedUrl: ver.url,
        currentVersionIndex: index
      }));
      setCurrentConfig(prev => ({
        ...prev,
        resolution: ver.resolution,
        aspectRatio: ver.aspectRatio,
        prompt: ver.prompt,
      }));
    }
  };

  const handleRecrop = () => {
    if (mode === 'SINGLE_ENHANCE') {
      setStep(AppStep.SELECTING);
    } else {
      setStep(AppStep.MULTI_SETUP);
    }
  };

  const resetApp = () => {
    setImageState(null);
    setMultiState({
      images: [],
      prompt: '',
      aspectRatio: '1:1',
      resolution: '4K',
      enhancedUrl: null,
      history: [],
      currentVersionIndex: 0
    });
    setStep(AppStep.IDLE);
    setError(null);
    setIsProcessing(false);
    setIsRefining(false);
  };

  const downloadEnhancedImage = () => {
    const activeUrl = mode === 'SINGLE_ENHANCE'
      ? (imageState?.history?.[imageState.currentVersionIndex ?? 0]?.url || imageState?.enhancedUrl)
      : (multiState.history?.[multiState.currentVersionIndex ?? 0]?.url || multiState.enhancedUrl);

    if (activeUrl) {
      const res = currentConfig.resolution || '4K';
      const link = document.createElement('a');
      link.href = activeUrl;
      link.download = `aetheris-${mode === 'SINGLE_ENHANCE' ? 'forensic-face' : 'synthesis'}-${res.toLowerCase()}-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  // Derived enhanced URL
  const activeEnhancedUrl = mode === 'SINGLE_ENHANCE'
    ? (imageState?.history?.[imageState.currentVersionIndex ?? 0]?.url || imageState?.enhancedUrl)
    : (multiState.history?.[multiState.currentVersionIndex ?? 0]?.url || multiState.enhancedUrl);

  const activeBeforeImage = mode === 'SINGLE_ENHANCE'
    ? (imageState?.currentCrop?.base64 || imageState?.originalUrl || '')
    : (multiState.images[0]?.url || multiState.images[0]?.base64 || '');

  return (
    <div className="min-h-screen bg-[#000000] text-slate-100 flex flex-col selection:bg-[#FFD700] selection:text-[#000000]">
      {/* Top Header Bar */}
      <header className="border-b border-[#3A4750]/60 bg-[#000000]/95 backdrop-blur-xl sticky top-0 z-50 shadow-2xl">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-3.5 flex justify-between items-center">
          {/* Logo & Brand */}
          <div 
            onClick={resetApp}
            className="flex items-center gap-3 cursor-pointer group select-none"
          >
            <div className="w-10 h-10 bg-[#FFD700] rounded-xl flex items-center justify-center shadow-lg shadow-[#FFD700]/20 group-hover:scale-105 transition-transform text-[#000000]">
              <Crosshair size={22} strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="text-base md:text-lg font-black font-heading tracking-wider uppercase text-white flex items-center gap-2">
                AETHERIS
                <span className="text-[10px] font-mono-tech bg-[#FFD700]/15 text-[#FFD700] border border-[#FFD700]/30 px-1.5 py-0.2 rounded">
                  FORENSIC // 4K
                </span>
              </h1>
              <p className="text-[10px] text-slate-400 font-mono-tech uppercase tracking-widest flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FFD700] animate-pulse"></span>
                <span>STRATEGIC CLARITY & MULTI-IMAGE SYNTHESIS</span>
              </p>
            </div>
          </div>

          {/* Right Header Badges & Actions */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsAdvancedModalOpen(true)}
              className="flex items-center gap-2 bg-[#FFD700]/15 hover:bg-[#FFD700]/25 text-[#FFD700] border border-[#FFD700]/40 px-3.5 py-2 rounded-xl text-xs font-mono font-bold tracking-wider transition-all shadow-lg shadow-[#FFD700]/10"
            >
              <Wand2 size={15} /> Advanced Powers & Features
            </button>

            {step === AppStep.RESULT && (
              <Button 
                variant="outline" 
                onClick={resetApp} 
                className="text-xs py-1.5 px-3"
              >
                <RotateCw size={13} />
                <span>New Session</span>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main App Workspace */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 md:px-6 py-6 md:py-8 flex flex-col items-center justify-center">
        
        {/* STEP 1: IDLE / UPLOAD SCREEN */}
        {step === AppStep.IDLE && (
          <div className="w-full space-y-8 animate-in fade-in duration-500">
            {/* Architectural Hero Banner */}
            <div className="text-center max-w-3xl mx-auto space-y-3">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFD700]/10 border border-[#FFD700]/30 text-[#FFD700] text-xs font-mono-tech font-bold uppercase tracking-wider mb-2">
                <ShieldCheck size={14} /> FORENSIC CLARITY & SYNTHETIC ADVANTAGE
              </div>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-black font-heading uppercase tracking-wide leading-tight text-white">
                PRECISION 4K FORENSIC RECONSTRUCTION & AI FUSION
              </h2>
              <p className="text-slate-300 text-xs sm:text-sm md:text-base max-w-2xl mx-auto leading-relaxed">
                Identify the unseen, restore sub-pixel anatomical sharpness, or seamlessly synthesize multiple source photos into a unified, ultra-high-resolution composite.
              </p>
            </div>

            {/* Main Image Uploader with Single & Multi Mode */}
            <ImageUploader 
              onSingleImageSelected={handleSingleImageSelected}
              onMultiImagesSelected={handleMultiImagesSelected}
              mode={mode}
              onModeChange={setMode}
            />

            {/* 3 Core Advantage Pillars */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 max-w-4xl mx-auto">
              <div className="bg-[#0A0A0A] border border-[#3A4750] p-4 rounded-2xl space-y-1.5">
                <div className="flex items-center gap-2 text-[#FFD700] font-heading font-bold text-xs uppercase tracking-wider">
                  <Scan size={16} /> 01 // Surgical Viewfinder
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Calibrate custom bounding viewports with 8-point interactive resizing and locked or freeform aspect ratios.
                </p>
              </div>

              <div className="bg-[#0A0A0A] border border-[#3A4750] p-4 rounded-2xl space-y-1.5">
                <div className="flex items-center gap-2 text-[#FFD700] font-heading font-bold text-xs uppercase tracking-wider">
                  <Cpu size={16} /> 02 // Gemini 3 Pro 4K Engine
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Deep generative sub-pixel reconstruction synthesizes realistic pores, specular reflections, and anatomical fidelity.
                </p>
              </div>

              <div className="bg-[#0A0A0A] border border-[#3A4750] p-4 rounded-2xl space-y-1.5">
                <div className="flex items-center gap-2 text-[#FFD700] font-heading font-bold text-xs uppercase tracking-wider">
                  <Layers size={16} /> 03 // Multi-Source AI Synthesis
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Combine distinct identities, backgrounds, and lighting from multiple source photographs into a single masterpiece.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2A: SINGLE PHOTO FRAMING & VIEWFINDER */}
        {step === AppStep.SELECTING && imageState && (
          <div className="w-full flex flex-col items-center animate-in zoom-in-95 duration-300 max-w-6xl">
            <div className="w-full h-[620px]">
              <FaceZoomer
                imageSrc={imageState.originalUrl}
                onCropAndEnhance={handleCropAndEnhance}
                onAnalyze={() => {}}
                onCancel={resetApp}
                initialAspectRatio={currentConfig.aspectRatio}
                initialResolution={currentConfig.resolution}
                initialPrompt={currentConfig.prompt}
              />
            </div>

            {error && (
              <div className="mt-4 p-4 bg-[#CC0000]/15 border border-[#CC0000]/40 text-red-200 text-xs rounded-2xl flex items-center justify-between gap-4 max-w-lg w-full">
                <div className="flex items-center gap-2">
                  <AlertTriangle size={16} className="text-[#CC0000] shrink-0" />
                  <span>{error}</span>
                </div>
                <button 
                  onClick={() => setError(null)} 
                  className="underline hover:text-white shrink-0 font-mono-tech"
                >
                  Dismiss
                </button>
              </div>
            )}
          </div>
        )}

        {/* STEP 2B: MULTI-IMAGE COMPOSITE STUDIO */}
        {step === AppStep.MULTI_SETUP && multiState.images.length > 0 && (
          <div className="w-full animate-in zoom-in-95 duration-300">
            <MultiImageSynthesizer 
              images={multiState.images}
              onSynthesize={handleExecuteMultiSynthesis}
              onCancel={resetApp}
              onAddImages={(newItems) => {
                setMultiState(prev => ({
                  ...prev,
                  images: [...prev.images, ...newItems]
                }));
              }}
              onRemoveImage={(id) => {
                setMultiState(prev => ({
                  ...prev,
                  images: prev.images.filter(img => img.id !== id)
                }));
              }}
            />

            {error && (
              <div className="mt-4 p-4 bg-[#CC0000]/15 border border-[#CC0000]/40 text-red-200 text-xs rounded-2xl flex items-center justify-between gap-4 max-w-lg mx-auto w-full">
                <div className="flex items-center gap-2">
                  <AlertTriangle size={16} className="text-[#CC0000] shrink-0" />
                  <span>{error}</span>
                </div>
                <button 
                  onClick={() => setError(null)} 
                  className="underline hover:text-white shrink-0 font-mono-tech"
                >
                  Dismiss
                </button>
              </div>
            )}
          </div>
        )}

        {/* STEP 3: PROCESSING / NEURAL COMPUTATION */}
        {step === AppStep.PROCESSING && (
          <div className="text-center py-20 flex flex-col items-center animate-in fade-in duration-500 max-w-md mx-auto">
            {/* Forensic Pulse Indicator */}
            <div className="w-28 h-28 mb-8 relative flex items-center justify-center">
              <div className="absolute inset-0 border-4 border-[#3A4750] rounded-full"></div>
              <div className="absolute inset-0 border-4 border-[#FFD700] rounded-full border-t-transparent animate-spin"></div>
              <div className="w-14 h-14 bg-[#FFD700]/10 rounded-2xl flex items-center justify-center text-[#FFD700] animate-pulse border border-[#FFD700]/30 shadow-lg">
                <Cpu size={28} />
              </div>
            </div>

            <h2 className="text-2xl md:text-3xl font-black font-heading uppercase tracking-wide text-white mb-2">
              {mode === 'SINGLE_ENHANCE' 
                ? 'FORENSIC 4K RECONSTRUCTION IN PROGRESS' 
                : 'SYNTHESIZING MULTI-IMAGE COMPOSITE'}
            </h2>
            
            <p className="text-slate-400 text-xs md:text-sm leading-relaxed mb-6 font-mono-tech">
              [PIPELINE: GEMINI_3_PRO_NATIVE] • Executing sub-pixel detail synthesis at {currentConfig.resolution} quality.
            </p>

            <div className="flex justify-center gap-2">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <div 
                  key={i} 
                  className="w-2 h-2 rounded-full bg-[#FFD700] animate-bounce" 
                  style={{ animationDelay: `${i * 0.12}s` }}
                />
              ))}
            </div>
          </div>
        )}

        {/* STEP 4: RESULT / FORENSIC INSPECTION & REFINEMENT */}
        {step === AppStep.RESULT && activeEnhancedUrl && (
          <div className="w-full flex flex-col items-center animate-in fade-in duration-500">
            {error && (
              <div className="w-full max-w-7xl mb-4 p-3 bg-[#CC0000]/15 border border-[#CC0000]/40 text-red-200 text-xs rounded-xl flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <AlertTriangle size={15} className="text-[#CC0000]" />
                  <span>{error}</span>
                </div>
                <button 
                  onClick={() => setError(null)}
                  className="text-xs underline hover:text-white font-mono-tech"
                >
                  Dismiss
                </button>
              </div>
            )}

            <ComparisonSlider 
              beforeImage={activeBeforeImage}
              afterImage={activeEnhancedUrl}
              originalFullImage={imageState?.originalUrl}
              sourceImages={mode === 'MULTI_SYNTHESIS' ? multiState.images : []}
              currentConfig={currentConfig}
              versions={mode === 'SINGLE_ENHANCE' ? (imageState?.history || []) : (multiState.history || [])}
              currentVersionIndex={mode === 'SINGLE_ENHANCE' ? (imageState?.currentVersionIndex || 0) : (multiState.currentVersionIndex || 0)}
              onSelectVersion={handleSelectVersion}
              onDownload={downloadEnhancedImage}
              onNewPhoto={resetApp}
              onRecrop={handleRecrop}
              onRefine={handleRefine}
              isRefining={isRefining}
            />
          </div>
        )}
      </main>

      {/* Forensic Footer */}
      <footer className="py-4 px-6 border-t border-[#3A4750]/50 text-center text-slate-400 text-xs font-mono-tech mt-auto bg-[#000000]/90">
        <p>© 2026 AETHERIS TECHNOLOGY // FORENSIC RECONSTRUCTION & MULTI-IMAGE COMPOSITING ENGINE.</p>
      </footer>

      {/* Advanced Features Modal */}
      <AdvancedFeaturesModal
        isOpen={isAdvancedModalOpen}
        onClose={() => setIsAdvancedModalOpen(false)}
        currentEnhancedImage={activeEnhancedUrl}
      />

      {/* Google AI Screen Watcher & Quality Inspector */}
      <ScreenWatcher
        logs={logs}
        isOpen={isScreenWatcherOpen}
        onToggle={() => setIsScreenWatcherOpen(!isScreenWatcherOpen)}
        onRetryLastOperation={imageState?.currentCrop ? () => handleCropAndEnhance([imageState.currentCrop!], currentConfig) : undefined}
      />
    </div>
  );
};

export default App;

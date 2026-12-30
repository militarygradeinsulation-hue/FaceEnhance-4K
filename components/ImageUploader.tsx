import React, { useRef, useState } from 'react';
import { 
  Upload, 
  Image as ImageIcon, 
  Layers, 
  Sparkles, 
  Scan, 
  Plus, 
  X, 
  ArrowRight,
  ShieldCheck,
  FileCheck2
} from 'lucide-react';
import Button from './Button';
import { AppMode, SourceImageItem } from '../types';

interface ImageUploaderProps {
  onSingleImageSelected: (file: File) => void;
  onMultiImagesSelected: (images: SourceImageItem[]) => void;
  mode: AppMode;
  onModeChange: (mode: AppMode) => void;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({ 
  onSingleImageSelected, 
  onMultiImagesSelected,
  mode,
  onModeChange
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const multiFileInputRef = useRef<HTMLInputElement>(null);
  
  const [isDragging, setIsDragging] = useState(false);
  const [stagedFiles, setStagedFiles] = useState<SourceImageItem[]>([]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const processFileToItem = (file: File): Promise<SourceImageItem> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const base64 = e.target?.result as string;
        resolve({
          id: Math.random().toString(36).substring(2, 9),
          name: file.name,
          url: reader.result as string,
          base64: base64,
          mimeType: file.type || 'image/png',
          label: `Subject ${stagedFiles.length + 1}`
        });
      };
      reader.readAsDataURL(file);
    });
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'));
      if (files.length === 0) return;

      if (mode === 'SINGLE_ENHANCE') {
        onSingleImageSelected(files[0]);
      } else {
        const newItems = await Promise.all(files.map(processFileToItem));
        setStagedFiles(prev => [...prev, ...newItems]);
      }
    }
  };

  const handleSingleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onSingleImageSelected(e.target.files[0]);
    }
  };

  const handleMultiFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files).filter(f => f.type.startsWith('image/'));
      const newItems = await Promise.all(files.map(processFileToItem));
      setStagedFiles(prev => [...prev, ...newItems]);
    }
  };

  const removeStagedImage = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setStagedFiles(prev => prev.filter(item => item.id !== id));
  };

  const handleProceedMulti = () => {
    if (stagedFiles.length > 0) {
      onMultiImagesSelected(stagedFiles);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      {/* Workflow Mode Selector Tab Bar */}
      <div className="flex justify-center">
        <div className="inline-flex p-1.5 bg-[#0A0A0A] rounded-2xl border border-[#3A4750]/80 shadow-2xl">
          <button
            type="button"
            onClick={() => onModeChange('SINGLE_ENHANCE')}
            className={`flex items-center gap-2.5 px-5 py-2.5 rounded-xl font-heading text-xs uppercase tracking-wider font-bold transition-all ${
              mode === 'SINGLE_ENHANCE'
                ? 'bg-[#FFD700] text-[#000000] shadow-lg shadow-[#FFD700]/20'
                : 'text-slate-400 hover:text-white hover:bg-[#1A1A1A]'
            }`}
          >
            <Scan size={16} />
            <span>Forensic 4K Reconstruction</span>
          </button>
          
          <button
            type="button"
            onClick={() => onModeChange('MULTI_SYNTHESIS')}
            className={`flex items-center gap-2.5 px-5 py-2.5 rounded-xl font-heading text-xs uppercase tracking-wider font-bold transition-all ${
              mode === 'MULTI_SYNTHESIS'
                ? 'bg-[#FFD700] text-[#000000] shadow-lg shadow-[#FFD700]/20'
                : 'text-slate-400 hover:text-white hover:bg-[#1A1A1A]'
            }`}
          >
            <Layers size={16} />
            <span>Multi-Photo AI Synthesis</span>
            <span className="text-[10px] bg-[#FFD700]/20 text-[#FFD700] px-1.5 py-0.5 rounded font-mono-tech border border-[#FFD700]/30 ml-1">
              NEW
            </span>
          </button>
        </div>
      </div>

      {/* Main Upload Dropzone */}
      <div 
        className={`
          relative border-2 border-dashed rounded-3xl p-8 md:p-12 text-center transition-all duration-300
          ${isDragging 
            ? 'border-[#FFD700] bg-[#FFD700]/10 scale-[1.01] glow-gold' 
            : 'border-[#3A4750] bg-[#0A0A0A]/80 hover:border-[#FFD700]/60 hover:bg-[#0A0A0A]'
          }
          shadow-2xl backdrop-blur-md
        `}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {/* Architectural Crosshairs & Corner Accents */}
        <div className="absolute top-3 left-3 text-[#3A4750] font-mono-tech text-[10px] uppercase select-none pointer-events-none">
          + LOC: 001.INPUT_SURFACE
        </div>
        <div className="absolute top-3 right-3 text-[#3A4750] font-mono-tech text-[10px] uppercase select-none pointer-events-none">
          SEC_LVL // UNCLASSIFIED +
        </div>
        <div className="absolute bottom-3 left-3 text-[#3A4750] font-mono-tech text-[10px] uppercase select-none pointer-events-none">
          + AETHERIS FORENSIC CORE
        </div>
        <div className="absolute bottom-3 right-3 text-[#3A4750] font-mono-tech text-[10px] uppercase select-none pointer-events-none">
          4K_NATIVE_READY +
        </div>

        <div className="flex flex-col items-center gap-6 max-w-xl mx-auto py-2">
          {/* Animated Sensor Icon */}
          <div className="p-5 bg-[#111111] rounded-2xl shadow-2xl ring-1 ring-[#3A4750] border border-[#FFD700]/20 relative">
            {isDragging ? (
              <Upload className="w-10 h-10 text-[#FFD700] animate-bounce" />
            ) : mode === 'SINGLE_ENHANCE' ? (
              <Scan className="w-10 h-10 text-[#FFD700]" />
            ) : (
              <Layers className="w-10 h-10 text-[#FFD700]" />
            )}
            <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-[#FFD700] animate-pulse" />
          </div>
          
          {/* Instructions */}
          <div className="space-y-2">
            <h3 className="text-xl md:text-2xl font-bold font-heading tracking-wide uppercase text-white">
              {isDragging 
                ? 'RELEASE EVIDENCE / MEDIA TO LOAD' 
                : mode === 'SINGLE_ENHANCE'
                  ? 'UPLOAD PHOTO FOR 4K FORENSIC ENHANCEMENT'
                  : 'UPLOAD MULTIPLE PHOTOS FOR AI SYNTHESIS'
              }
            </h3>
            <p className="text-slate-300 text-xs md:text-sm leading-relaxed max-w-md mx-auto">
              {mode === 'SINGLE_ENHANCE'
                ? 'Drag and drop an image containing a face to zoom, frame, and reconstruct with forensic detail.'
                : 'Select 2 or more photos (different angles, faces, backgrounds, or styles) to combine them into one unified masterpiece.'
              }
            </p>
          </div>

          {/* Hidden Inputs */}
          {mode === 'SINGLE_ENHANCE' ? (
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleSingleFileInput} 
              accept="image/*" 
              className="hidden" 
            />
          ) : (
            <input 
              type="file" 
              ref={multiFileInputRef} 
              onChange={handleMultiFileInput} 
              accept="image/*" 
              multiple 
              className="hidden" 
            />
          )}
          
          {/* Main Action Button */}
          {mode === 'SINGLE_ENHANCE' ? (
            <Button 
              variant="gold" 
              onClick={() => fileInputRef.current?.click()}
              className="px-8 py-3 text-sm shadow-xl"
            >
              <Upload size={18} />
              <span>Select Source Image</span>
            </Button>
          ) : (
            <div className="flex flex-wrap gap-3 justify-center items-center">
              <Button 
                variant="gold" 
                onClick={() => multiFileInputRef.current?.click()}
                className="px-6 py-3 text-sm shadow-xl"
              >
                <Plus size={18} />
                <span>Add Photos ({stagedFiles.length} Loaded)</span>
              </Button>
              
              {stagedFiles.length >= 2 && (
                <Button 
                  variant="primary" 
                  onClick={handleProceedMulti}
                  className="px-6 py-3 text-sm font-bold bg-white text-[#000000] hover:bg-slate-200"
                >
                  <span>Proceed to Synthesis</span>
                  <ArrowRight size={18} />
                </Button>
              )}
            </div>
          )}

          {/* Technical Specs Footer Badge */}
          <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-slate-400 font-mono-tech pt-2">
            <span className="flex items-center gap-1">
              <ShieldCheck size={14} className="text-[#FFD700]" /> 100% Client Protected
            </span>
            <span>•</span>
            <span>Up to 4K Master UltraHD</span>
            <span>•</span>
            <span>JPEG, PNG, WEBP</span>
          </div>
        </div>
      </div>

      {/* Multi-Image Staged Tray (When in Multi-Synthesis Mode) */}
      {mode === 'MULTI_SYNTHESIS' && stagedFiles.length > 0 && (
        <div className="bg-[#0A0A0A] border border-[#3A4750] rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex justify-between items-center flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FFD700]" />
              <h4 className="font-heading text-xs uppercase tracking-wider font-bold text-white">
                Staged Source Evidence Matrix ({stagedFiles.length} Photos)
              </h4>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => multiFileInputRef.current?.click()}
                className="text-xs text-[#FFD700] hover:underline font-mono-tech flex items-center gap-1"
              >
                <Plus size={14} /> Add More
              </button>
              <span className="text-[#3A4750]">•</span>
              <button
                type="button"
                onClick={() => setStagedFiles([])}
                className="text-xs text-[#CC0000] hover:underline font-mono-tech"
              >
                Clear All
              </button>
            </div>
          </div>

          {/* Grid of staged thumbnails */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {stagedFiles.map((item, idx) => (
              <div 
                key={item.id}
                className="relative group bg-[#000000] border border-[#3A4750] rounded-xl overflow-hidden aspect-square flex flex-col items-center justify-center p-1.5 shadow-md"
              >
                <img 
                  src={item.url} 
                  alt={item.name} 
                  className="w-full h-full object-cover rounded-lg"
                />
                
                {/* Index Pill */}
                <div className="absolute top-2 left-2 bg-[#000000]/90 text-[#FFD700] border border-[#FFD700]/40 text-[10px] font-mono-tech font-bold px-1.5 py-0.5 rounded">
                  #{idx + 1}
                </div>

                {/* Remove Button */}
                <button
                  type="button"
                  onClick={(e) => removeStagedImage(item.id, e)}
                  className="absolute top-2 right-2 bg-[#CC0000] text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                  title="Remove from batch"
                >
                  <X size={12} />
                </button>

                {/* Filename caption */}
                <div className="absolute bottom-0 inset-x-0 bg-[#000000]/90 backdrop-blur-sm px-1.5 py-1 text-[10px] text-slate-300 truncate text-center font-mono-tech border-t border-[#3A4750]">
                  {item.name}
                </div>
              </div>
            ))}
          </div>

          {/* Action Callout if ready */}
          {stagedFiles.length >= 2 ? (
            <div className="pt-2 flex justify-between items-center flex-wrap gap-3 bg-[#111111]/80 p-3 rounded-xl border border-[#FFD700]/30">
              <div className="text-xs text-slate-200">
                <span className="font-bold text-[#FFD700]">{stagedFiles.length} source images</span> ready for prompt-directed composite synthesis.
              </div>
              <Button 
                variant="gold"
                onClick={handleProceedMulti}
                className="px-6 py-2 text-xs"
              >
                Configure Synthesis & Prompt <ArrowRight size={14} />
              </Button>
            </div>
          ) : (
            <div className="text-xs text-[#FFD700]/90 font-mono-tech bg-[#FFD700]/10 p-2.5 rounded-xl border border-[#FFD700]/20 flex items-center gap-2">
              <span>⚠️</span> Please add at least 1 more image (minimum 2 source photos) to proceed with multi-image synthesis.
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ImageUploader;

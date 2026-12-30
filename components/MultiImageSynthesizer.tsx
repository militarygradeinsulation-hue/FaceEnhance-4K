import React, { useState, useRef } from 'react';
import { 
  Layers, 
  Sparkles, 
  Plus, 
  Trash2, 
  ArrowLeft, 
  Wand2, 
  Sliders, 
  Settings2,
  Image as ImageIcon,
  CheckCircle2,
  Info,
  Flame,
  Camera,
  Users,
  Palette
} from 'lucide-react';
import Button from './Button';
import { SourceImageItem, AspectRatio, ImageResolution } from '../types';

interface MultiImageSynthesizerProps {
  images: SourceImageItem[];
  onSynthesize: (images: SourceImageItem[], prompt: string, config: { aspectRatio: AspectRatio; resolution: ImageResolution }) => void;
  onCancel: () => void;
  onAddImages: (newImages: SourceImageItem[]) => void;
  onRemoveImage: (id: string) => void;
}

const PRESET_DIRECTIVES = [
  {
    id: 'blend-scene',
    title: 'Subject & Environment Fusion',
    icon: Camera,
    desc: 'Place the subject from Photo #1 into the environment/lighting of Photo #2',
    prompt: 'Take the main person from Image #1 and seamlessly place them into the background and lighting environment of Image #2. Match the directional lighting, ambient reflections, and camera depth of field so they naturally belong in the scene.'
  },
  {
    id: 'group-composite',
    title: 'Group Portrait Synthesis',
    icon: Users,
    desc: 'Combine multiple people into one unified studio group photo',
    prompt: 'Synthesize the individuals from all uploaded images standing together in a single natural group portrait. Ensure harmonious perspective, matching studio lighting, consistent scale, and authentic expressions.'
  },
  {
    id: 'style-outfit-transfer',
    title: 'Style & Wardrobe Mashup',
    icon: Palette,
    desc: 'Keep the face of Photo #1 with the outfit & aesthetic of Photo #2',
    prompt: 'Synthesize a professional portrait that strictly preserves the facial identity, skin features, and expression of Image #1 while adopting the wardrobe, hairstyle, color grading, and artistic lighting of Image #2.'
  },
  {
    id: 'face-composite',
    title: 'Facial Feature Composite',
    icon: Wand2,
    desc: 'Blend facial characteristics and lighting from all references',
    prompt: 'Create a single masterpiece portrait that synergistically combines the best facial clarity, lighting highlights, and detailed features from all reference images into one ultra-crisp 4K photograph.'
  }
];

export const MultiImageSynthesizer: React.FC<MultiImageSynthesizerProps> = ({
  images,
  onSynthesize,
  onCancel,
  onAddImages,
  onRemoveImage
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [prompt, setPrompt] = useState<string>(PRESET_DIRECTIVES[0].prompt);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
  const [resolution, setResolution] = useState<ImageResolution>('4K');
  const [selectedPreset, setSelectedPreset] = useState<string>('blend-scene');

  const handlePresetClick = (preset: typeof PRESET_DIRECTIVES[0]) => {
    setSelectedPreset(preset.id);
    setPrompt(preset.prompt);
  };

  const handleAddMoreFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files).filter(f => f.type.startsWith('image/'));
      Promise.all(
        files.map(file => new Promise<SourceImageItem>((resolve) => {
          const reader = new FileReader();
          reader.onload = (ev) => {
            resolve({
              id: Math.random().toString(36).substring(2, 9),
              name: file.name,
              url: ev.target?.result as string,
              base64: ev.target?.result as string,
              mimeType: file.type || 'image/png',
              label: `Subject ${images.length + 1}`
            });
          };
          reader.readAsDataURL(file);
        }))
      ).then(newItems => {
        onAddImages(newItems);
      });
    }
  };

  const handleExecute = () => {
    if (images.length < 2) return;
    onSynthesize(images, prompt, { aspectRatio, resolution });
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6">
      {/* Header Bar */}
      <div className="flex flex-wrap justify-between items-center gap-4 bg-[#0A0A0A] p-4 md:p-5 rounded-2xl border border-[#3A4750] shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FFD700]/10 border border-[#FFD700]/30 flex items-center justify-center text-[#FFD700]">
            <Layers size={20} />
          </div>
          <div>
            <h2 className="text-base md:text-lg font-bold font-heading text-white uppercase tracking-wider flex items-center gap-2">
              Multi-Source Synthesis Studio
              <span className="text-[10px] bg-[#FFD700] text-[#000000] px-2 py-0.5 rounded-full font-mono-tech font-black">
                {images.length} SOURCES
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Combine faces, lighting, and elements from multiple photos into a unified 4K composite.
            </p>
          </div>
        </div>

        {/* Global Action */}
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={onCancel} className="text-xs">
            <ArrowLeft size={14} /> Back
          </Button>
          <Button 
            variant="gold" 
            onClick={handleExecute}
            disabled={images.length < 2 || !prompt.trim()}
            className="text-xs md:text-sm px-6 py-2.5 font-black uppercase tracking-wider"
          >
            <Sparkles size={16} /> Synthesize 4K Picture
          </Button>
        </div>
      </div>

      {/* Grid: Left Column (Source Gallery) & Right Column (Prompt & Output Config) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT: Source Images Matrix (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-[#0A0A0A] border border-[#3A4750] rounded-2xl p-4 shadow-xl space-y-3">
            <div className="flex justify-between items-center">
              <span className="font-heading text-xs uppercase tracking-wider font-bold text-white flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#FFD700]" />
                Input Evidence Gallery ({images.length})
              </span>
              
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleAddMoreFiles} 
                accept="image/*" 
                multiple 
                className="hidden" 
              />
              
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-xs text-[#FFD700] hover:underline font-mono-tech flex items-center gap-1 bg-[#FFD700]/10 px-2 py-1 rounded-lg border border-[#FFD700]/30"
              >
                <Plus size={13} /> Add Photo
              </button>
            </div>

            {/* Matrix of items */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[380px] overflow-y-auto pr-1">
              {images.map((item, idx) => (
                <div 
                  key={item.id}
                  className="relative group bg-[#000000] border border-[#3A4750] rounded-xl overflow-hidden aspect-square flex flex-col justify-between p-1.5 shadow-md hover:border-[#FFD700]/50 transition-colors"
                >
                  <img 
                    src={item.url} 
                    alt={item.name} 
                    className="w-full h-full object-cover rounded-lg"
                  />

                  {/* Top Bar inside thumbnail */}
                  <div className="absolute top-2 left-2 right-2 flex justify-between items-center pointer-events-none">
                    <span className="bg-[#000000]/90 text-[#FFD700] border border-[#FFD700]/40 text-[10px] font-mono-tech font-bold px-1.5 py-0.5 rounded shadow">
                      Image #{idx + 1}
                    </span>
                    {images.length > 2 && (
                      <button
                        type="button"
                        onClick={() => onRemoveImage(item.id)}
                        className="bg-[#CC0000] text-white p-1 rounded-full pointer-events-auto opacity-0 group-hover:opacity-100 transition-opacity shadow-lg hover:bg-red-700"
                        title="Remove image"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>

                  {/* Caption */}
                  <div className="absolute bottom-0 inset-x-0 bg-[#000000]/95 backdrop-blur-sm px-2 py-1 text-[10px] text-slate-300 truncate text-center font-mono-tech border-t border-[#3A4750]">
                    {item.name}
                  </div>
                </div>
              ))}
            </div>

            {images.length < 2 && (
              <div className="text-xs text-[#CC0000] bg-[#CC0000]/10 p-2.5 rounded-xl border border-[#CC0000]/30 font-mono-tech">
                ⚠️ Multi-image synthesis requires at least 2 photos. Please click 'Add Photo'.
              </div>
            )}

            <div className="text-[11px] text-slate-400 font-mono-tech flex items-center gap-1.5 pt-1">
              <Info size={13} className="text-[#FFD700] shrink-0" />
              <span>Reference each photo in your prompt by typing <b>"Image #1"</b>, <b>"Image #2"</b>, etc.</span>
            </div>
          </div>
        </div>

        {/* RIGHT: Synthesis Prompt & Configuration (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Preset Directives */}
          <div className="bg-[#0A0A0A] border border-[#3A4750] rounded-2xl p-4 shadow-xl space-y-3">
            <span className="font-heading text-xs uppercase tracking-wider font-bold text-white flex items-center gap-2">
              <Sparkles size={14} className="text-[#FFD700]" />
              Quick Synthesis Blueprints
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {PRESET_DIRECTIVES.map((preset) => {
                const IconComponent = preset.icon;
                const isSelected = selectedPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handlePresetClick(preset)}
                    className={`text-left p-2.5 rounded-xl border transition-all flex items-start gap-2.5 ${
                      isSelected
                        ? 'border-[#FFD700] bg-[#FFD700]/10 text-white glow-gold'
                        : 'border-[#3A4750] bg-[#000000]/70 hover:border-[#FFD700]/40 text-slate-300'
                    }`}
                  >
                    <div className={`p-1.5 rounded-lg shrink-0 ${isSelected ? 'bg-[#FFD700] text-[#000000]' : 'bg-[#1A1A1A] text-[#FFD700]'}`}>
                      <IconComponent size={14} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold font-heading uppercase tracking-wide truncate">
                        {preset.title}
                      </div>
                      <div className="text-[11px] text-slate-400 line-clamp-1">
                        {preset.desc}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Prompt Editor */}
          <div className="bg-[#0A0A0A] border border-[#3A4750] rounded-2xl p-4 shadow-xl space-y-3">
            <div className="flex justify-between items-center">
              <label className="font-heading text-xs uppercase tracking-wider font-bold text-white flex items-center gap-2">
                <Wand2 size={14} className="text-[#FFD700]" />
                Synthesis Directive / Custom Prompt
              </label>
              <span className="text-[10px] text-slate-400 font-mono-tech">
                {prompt.length} chars
              </span>
            </div>

            <textarea 
              rows={4}
              value={prompt}
              onChange={(e) => {
                setPrompt(e.target.value);
                setSelectedPreset('');
              }}
              placeholder="Describe exactly how to combine the photos (e.g. 'Place the person from Image #1 into the lighting and setting of Image #2 with studio 4K clarity')..."
              className="w-full bg-[#000000] border border-[#3A4750] focus:border-[#FFD700] rounded-xl p-3 text-xs md:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#FFD700]/20 leading-relaxed shadow-inner"
            />

            {/* Output Specs: Ratio & Resolution */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {/* Aspect Ratio */}
              <div className="bg-[#000000] border border-[#3A4750] rounded-xl p-2.5 flex items-center justify-between">
                <span className="text-xs text-slate-300 font-bold uppercase font-heading">Output Aspect Ratio:</span>
                <select
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
                  className="bg-[#0A0A0A] text-xs text-[#FFD700] font-mono-tech font-bold px-2 py-1 rounded-lg border border-[#3A4750] focus:outline-none cursor-pointer"
                >
                  <option value="1:1">1:1 Square (Avatar)</option>
                  <option value="3:4">3:4 Portrait</option>
                  <option value="4:3">4:3 Standard</option>
                  <option value="9:16">9:16 Mobile</option>
                  <option value="16:9">16:9 Widescreen</option>
                  <option value="21:9">21:9 Ultra-Wide</option>
                </select>
              </div>

              {/* Resolution */}
              <div className="bg-[#000000] border border-[#3A4750] rounded-xl p-2.5 flex items-center justify-between">
                <span className="text-xs text-slate-300 font-bold uppercase font-heading">Target Resolution:</span>
                <select
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value as ImageResolution)}
                  className="bg-[#0A0A0A] text-xs text-[#FFD700] font-mono-tech font-bold px-2 py-1 rounded-lg border border-[#3A4750] focus:outline-none cursor-pointer"
                >
                  <option value="4K">4K UltraHD (Master)</option>
                  <option value="2K">2K QuadHD</option>
                  <option value="1K">1K HighDef</option>
                </select>
              </div>
            </div>

            {/* Action Trigger */}
            <div className="pt-2">
              <Button 
                variant="gold" 
                onClick={handleExecute}
                disabled={images.length < 2 || !prompt.trim()}
                className="w-full py-3.5 text-sm md:text-base font-black uppercase tracking-wider shadow-2xl"
              >
                <Sparkles size={18} />
                <span>Execute Multi-Image AI Synthesis</span>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MultiImageSynthesizer;

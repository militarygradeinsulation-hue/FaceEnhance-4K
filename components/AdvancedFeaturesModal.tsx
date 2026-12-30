import React, { useState, useEffect } from 'react';
import { 
  X, 
  Sparkles, 
  Database, 
  Search, 
  Video, 
  LogIn, 
  LogOut, 
  Cloud, 
  Upload, 
  Play, 
  Globe, 
  CheckCircle, 
  Loader2, 
  ShieldCheck,
  Cpu
} from 'lucide-react';
import { auth, db, googleProvider, signInWithPopup, signOut, onAuthStateChanged, collection, addDoc, getDocs, query, orderBy, Timestamp } from '../src/services/firebase';

interface AdvancedFeaturesModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentEnhancedImage?: string | null;
}

export default function AdvancedFeaturesModal({ isOpen, onClose, currentEnhancedImage }: AdvancedFeaturesModalProps) {
  const [activeTab, setActiveTab] = useState<'firebase' | 'flash' | 'search' | 'veo'>('firebase');

  // Firebase state
  const [user, setUser] = useState<any>(null);
  const [cloudProjects, setCloudProjects] = useState<any[]>([]);
  const [savingProject, setSavingProject] = useState(false);
  const [projectName, setProjectName] = useState('');

  // Flash Image Studio state
  const [flashPrompt, setFlashPrompt] = useState('');
  const [flashImage, setFlashImage] = useState<string | null>(null);
  const [flashAspectRatio, setFlashAspectRatio] = useState('1:1');
  const [flashResolution, setFlashResolution] = useState('1K');
  const [flashLoading, setFlashLoading] = useState(false);
  const [flashResult, setFlashResult] = useState<string | null>(null);

  // Search Grounding state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchAnswer, setSearchAnswer] = useState<string | null>(null);
  const [searchSources, setSearchSources] = useState<any[]>([]);

  // Veo Video state
  const [veoPrompt, setVeoPrompt] = useState('');
  const [veoImage, setVeoImage] = useState<string | null>(null);
  const [veoAspectRatio, setVeoAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [veoLoading, setVeoLoading] = useState(false);
  const [veoResultUrl, setVeoResultUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!auth) return;
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        fetchCloudProjects(currentUser.uid);
      }
    });
    return () => unsubscribe();
  }, []);

  const handleGoogleSignIn = async () => {
    try {
      if (!auth) {
        alert("Firebase Auth is running in mock mode. Please configure environment variables to connect live.");
        setUser({ displayName: "Demo Forensic Investigator", email: "investigator@aetheris.ai", uid: "demo_uid_123" });
        return;
      }
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      console.error("Sign in error:", err);
      alert("Sign-in failed: " + err.message);
    }
  };

  const handleSignOut = async () => {
    if (auth) await signOut(auth);
    setUser(null);
    setCloudProjects([]);
  };

  const fetchCloudProjects = async (uid: string) => {
    if (!db) return;
    try {
      const q = query(collection(db, 'users', uid, 'projects'), orderBy('timestamp', 'desc'));
      const snapshot = await getDocs(q);
      const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setCloudProjects(items);
    } catch (e) {
      console.error("Failed to fetch cloud projects:", e);
    }
  };

  const handleSaveToCloud = async () => {
    if (!user || !currentEnhancedImage) return;
    setSavingProject(true);
    try {
      if (db) {
        await addDoc(collection(db, 'users', user.uid, 'projects'), {
          name: projectName || `Forensic Enhanced ${new Date().toLocaleString()}`,
          imageUrl: currentEnhancedImage,
          timestamp: Timestamp.now()
        });
        await fetchCloudProjects(user.uid);
      } else {
        setCloudProjects(prev => [{
          id: Date.now().toString(),
          name: projectName || `Forensic Enhanced ${new Date().toLocaleString()}`,
          imageUrl: currentEnhancedImage,
          timestamp: { toDate: () => new Date() }
        }, ...prev]);
      }
      setProjectName('');
      alert("Successfully saved project to Firestore cloud database!");
    } catch (err: any) {
      alert("Failed to save: " + err.message);
    } finally {
      setSavingProject(false);
    }
  };

  // Flash Image Handler
  const handleFlashGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!flashPrompt.trim()) return;
    setFlashLoading(true);
    setFlashResult(null);
    try {
      const res = await fetch('/api/create-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: flashPrompt,
          imageBase64: flashImage,
          aspectRatio: flashAspectRatio,
          resolution: flashResolution,
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Flash image creation failed");
      setFlashResult(data.resultUrl);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setFlashLoading(false);
    }
  };

  // Search Grounding Handler
  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchLoading(true);
    setSearchAnswer(null);
    setSearchSources([]);
    try {
      const res = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: searchQuery })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Search failed");
      setSearchAnswer(data.text);
      setSearchSources(data.sources || []);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSearchLoading(false);
    }
  };

  // Veo Video Handler
  const handleVeoGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!veoPrompt.trim() && !veoImage && !currentEnhancedImage) return;
    setVeoLoading(true);
    setVeoResultUrl(null);
    try {
      const imgToUse = veoImage || currentEnhancedImage;
      const res = await fetch('/api/generate-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: veoPrompt || "Cinematic forensic camera pan and ultra-realistic animation",
          imageBase64: imgToUse,
          aspectRatio: veoAspectRatio,
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Video generation failed");
      setVeoResultUrl(data.videoUrl);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setVeoLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fadeIn">
      <div className="bg-[#0A0A0A] border border-[#FFD700]/30 rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-[#3A4750] bg-[#121212]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFD700]/10 border border-[#FFD700]/30 flex items-center justify-center text-[#FFD700]">
              <Sparkles size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-100">AETHERIS ADVANCED POWERS & FEATURES</h2>
              <p className="text-xs text-slate-400 font-mono">Powered by Gemini 3, Veo 3, Google Search & Firebase</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Feature Tabs */}
        <div className="flex border-b border-[#3A4750] bg-[#0E0E0E] px-6 gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('firebase')}
            className={`flex items-center gap-2 py-3 px-4 font-mono text-xs font-semibold border-b-2 transition-all ${
              activeTab === 'firebase' ? 'border-[#FFD700] text-[#FFD700] bg-[#FFD700]/5' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Database size={16} /> Firebase Auth & Firestore
          </button>
          <button
            onClick={() => setActiveTab('flash')}
            className={`flex items-center gap-2 py-3 px-4 font-mono text-xs font-semibold border-b-2 transition-all ${
              activeTab === 'flash' ? 'border-[#FFD700] text-[#FFD700] bg-[#FFD700]/5' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles size={16} /> Flash Image Studio (Gemini 3.1)
          </button>
          <button
            onClick={() => setActiveTab('search')}
            className={`flex items-center gap-2 py-3 px-4 font-mono text-xs font-semibold border-b-2 transition-all ${
              activeTab === 'search' ? 'border-[#FFD700] text-[#FFD700] bg-[#FFD700]/5' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Search size={16} /> Google Search Grounding
          </button>
          <button
            onClick={() => setActiveTab('veo')}
            className={`flex items-center gap-2 py-3 px-4 font-mono text-xs font-semibold border-b-2 transition-all ${
              activeTab === 'veo' ? 'border-[#FFD700] text-[#FFD700] bg-[#FFD700]/5' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Video size={16} /> Veo Video Studio (Veo 3)
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* TAB 1: FIREBASE AUTH & FIRESTORE */}
          {activeTab === 'firebase' && (
            <div className="space-y-6">
              <div className="bg-[#141414] border border-[#3A4750] p-6 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                    <ShieldCheck className="text-[#FFD700]" size={20} /> Firebase Cloud Vault & Authentication
                  </h3>
                  <p className="text-xs text-slate-400">
                    Securely authenticate investigators with Google Sign-in and persist forensic projects in Firestore database.
                  </p>
                </div>
                {user ? (
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-sm font-bold text-slate-200">{user.displayName || user.email}</p>
                      <span className="text-xs font-mono text-emerald-400 flex items-center gap-1 justify-end">
                        <CheckCircle size={12} /> Authenticated
                      </span>
                    </div>
                    <button
                      onClick={handleSignOut}
                      className="flex items-center gap-2 bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 px-4 py-2 rounded-xl text-xs font-mono transition-colors"
                    >
                      <LogOut size={14} /> Sign Out
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={handleGoogleSignIn}
                    className="flex items-center gap-2 bg-[#FFD700] hover:bg-[#FFC000] text-black font-bold px-5 py-2.5 rounded-xl text-xs uppercase tracking-wider transition-all shadow-lg"
                  >
                    <LogIn size={16} /> Google Sign In
                  </button>
                )}
              </div>

              {/* Firestore Projects section */}
              {user && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-[#121212] p-4 rounded-xl border border-[#3A4750]">
                    <div className="flex-1 w-full">
                      <input
                        type="text"
                        placeholder="Enter project name to save current enhanced photo..."
                        value={projectName}
                        onChange={(e) => setProjectName(e.target.value)}
                        className="w-full bg-[#000] border border-[#3A4750] rounded-xl px-4 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#FFD700]"
                      />
                    </div>
                    <button
                      onClick={handleSaveToCloud}
                      disabled={!currentEnhancedImage || savingProject}
                      className="flex items-center gap-2 bg-[#FFD700] hover:bg-[#FFC000] disabled:opacity-50 text-black font-bold px-5 py-2.5 rounded-xl text-xs uppercase tracking-wider shrink-0 transition-all shadow-lg"
                    >
                      {savingProject ? <Loader2 className="animate-spin" size={16} /> : <Cloud size={16} />} Save to Firestore
                    </button>
                  </div>

                  <h4 className="text-xs font-mono text-[#FFD700] uppercase tracking-wider">Saved Cloud Projects ({cloudProjects.length})</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {cloudProjects.map((p) => (
                      <div key={p.id} className="bg-[#121212] border border-[#3A4750] rounded-xl p-3 flex flex-col gap-2">
                        <div className="h-32 bg-black rounded-lg overflow-hidden flex items-center justify-center border border-slate-800">
                          <img src={p.imageUrl} alt={p.name} className="max-h-full max-w-full object-contain" />
                        </div>
                        <p className="text-xs font-bold text-slate-200 truncate">{p.name}</p>
                        <p className="text-[10px] font-mono text-slate-500">
                          {p.timestamp?.toDate ? p.timestamp.toDate().toLocaleString() : 'Just now'}
                        </p>
                      </div>
                    ))}
                    {cloudProjects.length === 0 && (
                      <div className="col-span-full py-8 text-center text-slate-500 font-mono text-xs">
                        No saved projects in Firestore yet. Enhance an image and save it here.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: FLASH IMAGE STUDIO (gemini-3.1-flash-image-preview) */}
          {activeTab === 'flash' && (
            <div className="space-y-6">
              <div className="bg-[#141414] border border-[#3A4750] p-4 rounded-2xl">
                <h3 className="text-sm font-bold text-slate-100 mb-1">Create & Edit Images with Gemini 3.1 Flash Image</h3>
                <p className="text-xs text-slate-400">Rapidly generate new images from scratch or edit existing source images using state-of-the-art Flash Image generation.</p>
              </div>

              <form onSubmit={handleFlashGenerate} className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-1 space-y-4">
                  <div>
                    <label className="text-xs font-mono text-slate-400 mb-1 block">Prompt / Instructions</label>
                    <textarea
                      rows={4}
                      value={flashPrompt}
                      onChange={(e) => setFlashPrompt(e.target.value)}
                      placeholder="e.g. 'A futuristic cyberpunk portrait with glowing neon reflections and hyper-detailed cybernetics'..."
                      className="w-full bg-[#121212] border border-[#3A4750] rounded-xl p-3 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#FFD700]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-mono text-slate-400 mb-1 block">Aspect Ratio</label>
                      <select
                        value={flashAspectRatio}
                        onChange={(e) => setFlashAspectRatio(e.target.value)}
                        className="w-full bg-[#121212] border border-[#3A4750] rounded-xl p-2.5 text-xs text-[#FFD700] font-mono"
                      >
                        <option value="1:1">1:1 Square</option>
                        <option value="16:9">16:9 Cinematic</option>
                        <option value="9:16">9:16 Portrait</option>
                        <option value="4:3">4:3 Standard</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-mono text-slate-400 mb-1 block">Resolution</label>
                      <select
                        value={flashResolution}
                        onChange={(e) => setFlashResolution(e.target.value)}
                        className="w-full bg-[#121212] border border-[#3A4750] rounded-xl p-2.5 text-xs text-[#FFD700] font-mono"
                      >
                        <option value="1K">1K HighDef</option>
                        <option value="2K">2K QuadHD</option>
                        <option value="4K">4K UltraHD</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-mono text-slate-400 mb-1 block">Optional Base Image for Editing</label>
                    <div className="flex items-center gap-2">
                      <input 
                        type="file" 
                        accept="image/*"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            const r = new FileReader();
                            r.onload = () => setFlashImage(r.result as string);
                            r.readAsDataURL(f);
                          }
                        }}
                        className="w-full text-xs text-slate-400 file:mr-2 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-mono file:bg-[#222] file:text-[#FFD700] hover:file:bg-[#333]"
                      />
                      {flashImage && (
                        <button type="button" onClick={() => setFlashImage(null)} className="text-xs text-rose-400 font-mono">Clear</button>
                      )}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={flashLoading || !flashPrompt.trim()}
                    className="w-full flex items-center justify-center gap-2 bg-[#FFD700] hover:bg-[#FFC000] disabled:opacity-50 text-black font-bold py-3 rounded-xl text-xs uppercase tracking-wider transition-all shadow-lg"
                  >
                    {flashLoading ? <Loader2 className="animate-spin" size={16} /> : <Sparkles size={16} />} Generate Flash Image
                  </button>
                </div>

                <div className="md:col-span-2 bg-[#121212] border border-[#3A4750] rounded-2xl p-4 flex items-center justify-center min-h-[350px]">
                  {flashLoading ? (
                    <div className="flex flex-col items-center gap-3 text-[#FFD700]">
                      <Loader2 className="animate-spin" size={32} />
                      <p className="text-xs font-mono">Gemini 3.1 Flash is rendering image...</p>
                    </div>
                  ) : flashResult ? (
                    <div className="relative w-full h-full flex flex-col items-center justify-center gap-3">
                      <img src={flashResult} alt="Flash Generated" className="max-h-[300px] object-contain rounded-xl border border-[#3A4750]" />
                      <a
                        href={flashResult}
                        download="flash-generated.jpg"
                        className="bg-[#222] hover:bg-[#333] text-[#FFD700] border border-[#FFD700]/30 px-4 py-2 rounded-xl text-xs font-mono transition-colors"
                      >
                        Download Image
                      </a>
                    </div>
                  ) : (
                    <div className="text-center text-slate-500 font-mono text-xs">
                      Enter a prompt and click generate to create images with Gemini 3.1 Flash.
                    </div>
                  )}
                </div>
              </form>
            </div>
          )}

          {/* TAB 3: SEARCH GROUNDING (gemini-3.5-flash + Google Search) */}
          {activeTab === 'search' && (
            <div className="space-y-6">
              <div className="bg-[#141414] border border-[#3A4750] p-4 rounded-2xl">
                <h3 className="text-sm font-bold text-slate-100 mb-1">Grounded Research with Gemini 3.5 Flash & Google Search</h3>
                <p className="text-xs text-slate-400">Perform real-time searches and fact-checking with verified live grounding data sources.</p>
              </div>

              <form onSubmit={handleSearchSubmit} className="flex gap-3">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Ask any research question, forensic fact check, or historical inquiry..."
                  className="flex-1 bg-[#121212] border border-[#3A4750] rounded-xl px-4 py-3 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#FFD700]"
                />
                <button
                  type="submit"
                  disabled={searchLoading || !searchQuery.trim()}
                  className="flex items-center gap-2 bg-[#FFD700] hover:bg-[#FFC000] disabled:opacity-50 text-black font-bold px-6 py-3 rounded-xl text-xs uppercase tracking-wider transition-all shadow-lg shrink-0"
                >
                  {searchLoading ? <Loader2 className="animate-spin" size={16} /> : <Search size={16} />} Search Web
                </button>
              </form>

              {searchAnswer && (
                <div className="bg-[#121212] border border-[#3A4750] rounded-2xl p-6 space-y-4">
                  <h4 className="text-xs font-mono text-[#FFD700] uppercase tracking-wider flex items-center gap-2">
                    <Globe size={16} /> Grounded Synthesis Result
                  </h4>
                  <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">{searchAnswer}</p>

                  {searchSources.length > 0 && (
                    <div className="pt-4 border-t border-[#3A4750]">
                      <p className="text-xs font-mono text-slate-400 mb-2">Verified Sources:</p>
                      <div className="flex flex-wrap gap-2">
                        {searchSources.map((src, i) => (
                          <a
                            key={i}
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bg-[#1a1a1a] hover:bg-[#222] border border-slate-700 text-slate-300 px-3 py-1.5 rounded-lg text-xs font-mono truncate max-w-xs transition-colors"
                          >
                            {src.title}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: VEO VIDEO STUDIO (veo-3.1-fast-generate-preview) */}
          {activeTab === 'veo' && (
            <div className="space-y-6">
              <div className="bg-[#141414] border border-[#3A4750] p-4 rounded-2xl">
                <h3 className="text-sm font-bold text-slate-100 mb-1">Veo 3 Video Studio (Text-to-Video & Image-to-Video)</h3>
                <p className="text-xs text-slate-400">Generate cinematic 16:9 landscape or 9:16 portrait videos using Veo 3 (veo-3.1-fast-generate-preview).</p>
              </div>

              <form onSubmit={handleVeoGenerate} className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-1 space-y-4">
                  <div>
                    <label className="text-xs font-mono text-slate-400 mb-1 block">Video Prompt</label>
                    <textarea
                      rows={4}
                      value={veoPrompt}
                      onChange={(e) => setVeoPrompt(e.target.value)}
                      placeholder="e.g. 'Cinematic slow motion drone shot flying over a high tech forensic laboratory'..."
                      className="w-full bg-[#121212] border border-[#3A4750] rounded-xl p-3 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#FFD700]"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-mono text-slate-400 mb-1 block">Aspect Ratio (Required by Veo 3)</label>
                    <select
                      value={veoAspectRatio}
                      onChange={(e) => setVeoAspectRatio(e.target.value as '16:9' | '9:16')}
                      className="w-full bg-[#121212] border border-[#3A4750] rounded-xl p-2.5 text-xs text-[#FFD700] font-mono"
                    >
                      <option value="16:9">16:9 Landscape</option>
                      <option value="9:16">9:16 Portrait</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-mono text-slate-400 mb-1 block">Source Photo for Image-to-Video</label>
                    <div className="flex items-center gap-2">
                      <input 
                        type="file" 
                        accept="image/*"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            const r = new FileReader();
                            r.onload = () => setVeoImage(r.result as string);
                            r.readAsDataURL(f);
                          }
                        }}
                        className="w-full text-xs text-slate-400 file:mr-2 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-mono file:bg-[#222] file:text-[#FFD700] hover:file:bg-[#333]"
                      />
                    </div>
                    {currentEnhancedImage && !veoImage && (
                      <p className="text-[10px] font-mono text-[#FFD700] mt-1">✨ Will use your current enhanced workspace image if no file is uploaded.</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={veoLoading || (!veoPrompt.trim() && !veoImage && !currentEnhancedImage)}
                    className="w-full flex items-center justify-center gap-2 bg-[#FFD700] hover:bg-[#FFC000] disabled:opacity-50 text-black font-bold py-3 rounded-xl text-xs uppercase tracking-wider transition-all shadow-lg"
                  >
                    {veoLoading ? <Loader2 className="animate-spin" size={16} /> : <Video size={16} />} Generate Veo 3 Video
                  </button>
                </div>

                <div className="md:col-span-2 bg-[#121212] border border-[#3A4750] rounded-2xl p-4 flex items-center justify-center min-h-[350px]">
                  {veoLoading ? (
                    <div className="flex flex-col items-center gap-3 text-[#FFD700]">
                      <Loader2 className="animate-spin" size={32} />
                      <p className="text-xs font-mono text-center">Veo 3 is rendering cinematic video frames (may take up to 30s)...</p>
                    </div>
                  ) : veoResultUrl ? (
                    <div className="relative w-full h-full flex flex-col items-center justify-center gap-3">
                      <video src={veoResultUrl} controls autoPlay loop className="max-h-[300px] w-auto rounded-xl border border-[#3A4750]" />
                      <a
                        href={veoResultUrl}
                        download="veo-cinematic.mp4"
                        className="bg-[#222] hover:bg-[#333] text-[#FFD700] border border-[#FFD700]/30 px-4 py-2 rounded-xl text-xs font-mono transition-colors"
                      >
                        Download Video MP4
                      </a>
                    </div>
                  ) : (
                    <div className="text-center text-slate-500 font-mono text-xs">
                      Enter a prompt or upload an image to animate into video with Veo 3.
                    </div>
                  )}
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

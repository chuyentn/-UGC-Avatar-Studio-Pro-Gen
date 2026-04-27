import React, { useState, useMemo, useRef, useEffect } from 'react';
import { UserSettings, Region, Resolution, AspectRatio, GeneratedImage, AppTab, StoryboardBoard, ContentFormula, VideoDuration, EnhancedVoice } from './types';
import SettingsPanel from './components/SettingsPanel';
import ImageUploader from './components/ImageUploader';
import ApiKeyModal from './components/ApiKeyModal';
import { 
  generateAvatarImage, 
  generateVeoVideo, 
  generateScriptWithFormula, 
  splitScriptStrictly,
  enhanceVoiceDescription,
  constructVeoPrompt,
  generateImageVariation
} from './services/geminiService';
import { 
  Loader2, Sparkles, Video, ChevronRight, 
  Layout, LayoutPanelLeft, FileText, Wand2, CheckCircle2, 
  Trash2, Mic2, Music, Clapperboard, Clock, Settings, Copy, Zap, Eye, Smile, X, UploadCloud, Plus, Volume2, Package, Download, Upload, Save, Sun, Moon, Image as ImageIcon
} from 'lucide-react';

import CharacterSelectionModal from './components/CharacterSelectionModal';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AppTab>('avatar');
  const [avatarMode, setAvatarMode] = useState<'generate' | 'upload'>('generate');
  const [apiKeyReady, setApiKeyReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [changingCharacterForBoard, setChangingCharacterForBoard] = useState<string | null>(null);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');
  
  // Input Files
  const [referenceFiles, setReferenceFiles] = useState<File[]>([]); // Model/Person
  const [productFiles, setProductFiles] = useState<File[]>([]); // Product to hold

  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  
  const [scriptMode, setScriptMode] = useState<'manual' | 'ai'>('manual');
  const [duration, setDuration] = useState<VideoDuration>(VideoDuration.OneMin);
  const [formula, setFormula] = useState<ContentFormula>(ContentFormula.PAS);
  const [fullScript, setFullScript] = useState('');
  const [topic, setTopic] = useState('');
  const [voiceToneInput, setVoiceToneInput] = useState('Năng lượng, thân thiện, miền Nam');
  const [globalMusic, setGlobalMusic] = useState('Nhạc nền năng động, nhịp độ vừa phải, âm thanh hiện đại');
  const [enhancedVoice, setEnhancedVoice] = useState<EnhancedVoice | null>(null);
  
  const [storyboard, setStoryboard] = useState<StoryboardBoard[]>([]);
  const [viewingPrompt, setViewingPrompt] = useState<string | null>(null);

  const [settings, setSettings] = useState<UserSettings>({
    region: Region.Asia,
    resolution: Resolution.Res2K,
    aspectRatio: AspectRatio.Portrait,
    lighting: 'Natural daylight, soft shadows',
    background: '',
    customPrompt: '',
    numberOfImages: 1,
    imageProvider: 'gemini',
    openAIApiKey: '',
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedImages = useMemo(() => generatedImages.filter(img => img.isSelected), [generatedImages]);
  const numScenesNeeded = useMemo(() => duration === VideoDuration.OneMin ? 10 : 20, [duration]);

  // --- IMPORT / EXPORT LOGIC ---
  
  const blobToBase64 = async (url: string): Promise<string> => {
    if (!url || url.startsWith('data:')) return url;
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      return await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(blob);
      });
    } catch (e) {
      console.warn("Failed to convert blob to base64", e);
      return url; // Return original if fail, though it might be broken on import
    }
  };

  const handleExportProject = async () => {
    setLoading(true);
    try {
      // Convert Generated Images
      const processedImages = await Promise.all(generatedImages.map(async (img) => ({
        ...img,
        url: await blobToBase64(img.url)
      })));

      // Convert Storyboard Assets
      const processedStoryboard = await Promise.all(storyboard.map(async (board) => ({
        ...board,
        imageUrl: await blobToBase64(board.imageUrl),
        videoUrl: board.videoUrl ? await blobToBase64(board.videoUrl) : undefined
      })));

      const projectData = {
        version: 1.0,
        timestamp: Date.now(),
        settings,
        scriptData: {
            scriptMode, duration, formula, fullScript, topic, 
            voiceToneInput, globalMusic, enhancedVoice
        },
        generatedImages: processedImages,
        storyboard: processedStoryboard
      };

      const jsonString = JSON.stringify(projectData);
      const blob = new Blob([jsonString], { type: 'application/json' });
      const href = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = href;
      link.download = `ugc-studio-project-${new Date().toISOString().slice(0,10)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (e: any) {
      alert("Xuất dữ liệu thất bại: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleImportProject = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const data = JSON.parse(event.target?.result as string);
            
            // Restore Settings
            if (data.settings) setSettings(data.settings);
            
            // Restore Script Data
            if (data.scriptData) {
                setScriptMode(data.scriptData.scriptMode);
                setDuration(data.scriptData.duration);
                setFormula(data.scriptData.formula);
                setFullScript(data.scriptData.fullScript);
                setTopic(data.scriptData.topic);
                setVoiceToneInput(data.scriptData.voiceToneInput);
                setGlobalMusic(data.scriptData.globalMusic);
                setEnhancedVoice(data.scriptData.enhancedVoice);
            }

            // Restore Images & Storyboard
            if (data.generatedImages) setGeneratedImages(data.generatedImages);
            if (data.storyboard) setStoryboard(data.storyboard);

            // Switch to appropriate tab based on data presence
            if (data.storyboard?.length > 0) setActiveTab('storyboard');
            else if (data.generatedImages?.length > 0) setActiveTab('script');
            else setActiveTab('avatar');

            alert('Import dự án thành công!');
        } catch (err) {
            alert('File JSON không hợp lệ hoặc bị lỗi.');
            console.error(err);
        } finally {
            setLoading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };
    reader.readAsText(file);
  };


  // --- MAIN HANDLERS ---

  const handleGenerateAvatars = async () => {
    setLoading(true);
    try {
      const base64Images = await generateAvatarImage(settings, referenceFiles, productFiles);
      const newImages: GeneratedImage[] = base64Images.map((base64, index) => ({
        id: `img-${Date.now()}-${index}`,
        url: base64,
        timestamp: Date.now(),
        isSelected: false,
      }));
      setGeneratedImages(prev => [...newImages, ...prev]);
      // Clear references after generating to encourage fresh inputs, or keep them if user wants to retry? 
      // Keeping them is usually better UX.
    } catch (err: any) {
      alert(err.message || 'Lỗi khi tạo ảnh');
      if (err.message?.includes("Requested entity was not found")) setApiKeyReady(false);
    } finally {
      setLoading(false);
    }
  };

  const handleAddUploadedImages = () => {
    if (referenceFiles.length === 0) return;
    const newImages: GeneratedImage[] = referenceFiles.map((file, index) => ({
      id: `uploaded-${Date.now()}-${index}`,
      url: URL.createObjectURL(file),
      timestamp: Date.now(),
      isSelected: true,
    }));
    setGeneratedImages(prev => [...newImages, ...prev]);
    setReferenceFiles([]);
  };

  const handleProcessScripting = async () => {
    if (selectedImages.length === 0) {
      alert("Vui lòng chọn ít nhất 1 ảnh ở Step 1");
      return;
    }
    setLoading(true);
    try {
      const voice = await enhanceVoiceDescription(voiceToneInput);
      setEnhancedVoice(voice);

      let scenes: string[] = [];
      if (scriptMode === 'ai') {
        scenes = await generateScriptWithFormula(topic, formula, numScenesNeeded);
      } else {
        scenes = await splitScriptStrictly(fullScript, numScenesNeeded);
      }

      const total = scenes.length;
      const newBoards: StoryboardBoard[] = scenes.map((scene, idx) => ({
        id: `board-${Date.now()}-${idx}`,
        imageUrl: selectedImages[idx % selectedImages.length].url,
        script: scene,
        duration: 7, // Default slightly longer now
        musicDescription: globalMusic,
        veoPrompt: constructVeoPrompt(idx + 1, total, scene, voice, globalMusic, 7)
      }));
      
      setStoryboard(newBoards);
      setActiveTab('storyboard');
    } catch (e: any) {
      alert("Lỗi xử lý: " + e.message);
      if (e?.message?.includes("Requested entity was not found")) setApiKeyReady(false);
    } finally {
      setLoading(false);
    }
  };

  const handleVaryImageForBoard = async (e: React.MouseEvent, boardId: string) => {
    e.preventDefault();
    e.stopPropagation();
    
    const board = storyboard.find(b => b.id === boardId);
    if (!board || board.isImprovingImage) return;

    setStoryboard(prev => prev.map(b => b.id === boardId ? { ...b, isImprovingImage: true } : b));
    
    try {
      const newUrl = await generateImageVariation(board.imageUrl, board.script, settings);
      setStoryboard(prev => prev.map(b => b.id === boardId ? { ...b, isImprovingImage: false, imageUrl: newUrl } : b));
    } catch (e: any) {
      alert("Lỗi tạo biến thể: " + e.message);
      if (e?.message?.includes("Requested entity was not found")) setApiKeyReady(false);
      setStoryboard(prev => prev.map(b => b.id === boardId ? { ...b, isImprovingImage: false } : b));
    }
  };

  const handleGenerateVideoForBoard = async (boardId: string) => {
    const board = storyboard.find(b => b.id === boardId);
    if (!board || !enhancedVoice || board.isGenerating) return;
    
    setStoryboard(prev => prev.map(b => b.id === boardId ? { ...b, isGenerating: true } : b));
    
    const boardIdx = storyboard.findIndex(b => b.id === boardId) + 1;
    const currentJsonPrompt = constructVeoPrompt(
      boardIdx, 
      storyboard.length, 
      board.script, 
      enhancedVoice, 
      board.musicDescription || globalMusic, 
      board.duration
    );

    try {
      const videoUrl = await generateVeoVideo(board.imageUrl, currentJsonPrompt);
      setStoryboard(prev => prev.map(b => b.id === boardId ? { 
        ...b, isGenerating: false, videoUrl, veoPrompt: currentJsonPrompt
      } : b));
    } catch (e: any) {
      alert(`Lỗi Veo: ${e.message}`);
      if (e?.message?.includes("Requested entity was not found")) setApiKeyReady(false);
      setStoryboard(prev => prev.map(b => b.id === boardId ? { ...b, isGenerating: false } : b));
    }
  };

  return (
    <div className="min-h-screen bg-bg-primary text-text-primary transition-colors duration-300">
      {!apiKeyReady && <ApiKeyModal onKeySelected={() => setApiKeyReady(true)} />}

      {/* Hidden File Input for Import */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleImportProject} 
        accept=".json" 
        className="hidden" 
      />

      {viewingPrompt && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/95 backdrop-blur-xl animate-in fade-in duration-300">
          <div className="bg-bg-secondary border border-border-color rounded-3xl p-8 max-w-2xl w-full shadow-2xl relative">
             <button onClick={() => setViewingPrompt(null)} className="absolute top-4 right-4 p-2 bg-bg-tertiary rounded-full hover:bg-bg-secondary transition-colors">
               <X className="w-4 h-4 text-text-secondary" />
             </button>
             <h3 className="text-xl font-black uppercase tracking-tighter mb-4 flex items-center gap-2 text-text-primary">
               <Clapperboard className="w-5 h-5 text-blue-400" /> VEO 3.1 JSON PROMPT
             </h3>
             <div className="bg-bg-tertiary border border-border-color rounded-2xl p-6 text-[11px] font-mono text-blue-400 leading-relaxed overflow-y-auto max-h-[60vh] border-l-4 border-l-blue-600 shadow-inner">
               <pre className="whitespace-pre-wrap">{viewingPrompt}</pre>
             </div>
             <button onClick={() => { navigator.clipboard.writeText(viewingPrompt); alert('Copied!'); }} className="mt-6 w-full py-4 bg-blue-600 hover:bg-blue-500 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg transition-all active:scale-95 text-white">
                <Copy className="w-4 h-4" /> COPY JSON PROMPT
             </button>
          </div>
        </div>
      )}

      <header className="border-b border-border-color bg-bg-secondary/80 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
            <div className="flex items-center gap-3">
                <div className="bg-gradient-to-br from-blue-500 to-indigo-600 w-10 h-10 rounded-xl flex items-center justify-center shadow-lg"><Zap className="w-6 h-6 text-white fill-current" /></div>
                <h1 className="text-xl font-black tracking-tighter uppercase italic text-text-primary">UGC Studio</h1>
            </div>
            
            <nav className="flex items-center gap-2">
                <div className="hidden md:flex items-center bg-bg-tertiary/50 p-1 rounded-xl border border-border-color mr-4">
                  {[
                    { id: 'avatar', icon: LayoutPanelLeft, label: '1. AVATAR' },
                    { id: 'script', icon: FileText, label: '2. SCRIPTS' },
                    { id: 'storyboard', icon: Clapperboard, label: '3. STORYBOARD' }
                  ].map((tab) => (
                    <button key={tab.id} onClick={() => { if (tab.id === 'script' && selectedImages.length === 0) return; if (tab.id === 'storyboard' && storyboard.length === 0) return; setActiveTab(tab.id as AppTab); }}
                      className={`px-4 py-2 rounded-lg text-[10px] font-black transition-all flex items-center gap-2 ${activeTab === tab.id ? 'bg-blue-600 text-white shadow-lg' : 'text-text-secondary hover:text-text-primary'}`}>
                      <tab.icon className="w-3.5 h-3.5" /> {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button onClick={toggleTheme} className="p-2.5 rounded-lg bg-bg-tertiary border border-border-color text-text-secondary hover:text-text-primary transition-all">
                    {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                  </button>
                  <button onClick={() => fileInputRef.current?.click()} className="p-2.5 rounded-lg bg-bg-tertiary border border-border-color text-text-secondary hover:text-text-primary transition-all">
                    <Upload className="w-4 h-4" />
                  </button>
                  <button onClick={handleExportProject} className="p-2.5 rounded-lg bg-bg-tertiary border border-border-color text-text-secondary hover:text-blue-400 transition-all">
                    <Download className="w-4 h-4" />
                  </button>
                </div>
            </nav>
        </div>
        {/* Mobile Nav */}
        <div className="md:hidden flex items-center justify-around bg-bg-tertiary/50 border-t border-border-color p-2">
          {[
            { id: 'avatar', icon: LayoutPanelLeft, label: 'AVATAR' },
            { id: 'script', icon: FileText, label: 'SCRIPTS' },
            { id: 'storyboard', icon: Clapperboard, label: 'STORY' }
          ].map((tab) => (
            <button key={tab.id} onClick={() => { if (tab.id === 'script' && selectedImages.length === 0) return; if (tab.id === 'storyboard' && storyboard.length === 0) return; setActiveTab(tab.id as AppTab); }}
              className={`flex flex-col items-center gap-1 px-3 py-1 rounded-lg text-[9px] font-black transition-all ${activeTab === tab.id ? 'text-blue-600' : 'text-text-secondary'}`}>
              <tab.icon className="w-4 h-4" /> {tab.label}
            </button>
          ))}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {activeTab === 'avatar' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-[calc(100vh-12rem)]">
            <div className="lg:col-span-4 xl:col-span-3 flex flex-col gap-4 h-full">
              {/* Mode Toggle */}
              <div className="flex p-1 bg-bg-tertiary rounded-xl border border-border-color">
                <button onClick={() => setAvatarMode('generate')} className={`flex-1 py-2 rounded-lg text-[10px] font-black tracking-widest transition-all flex items-center justify-center gap-2 ${avatarMode === 'generate' ? 'bg-blue-600 text-white' : 'text-text-secondary hover:text-text-primary'}`}><Sparkles className="w-3 h-3" /> AI GEN</button>
                <button onClick={() => setAvatarMode('upload')} className={`flex-1 py-2 rounded-lg text-[10px] font-black tracking-widest transition-all flex items-center justify-center gap-2 ${avatarMode === 'upload' ? 'bg-indigo-600 text-white' : 'text-text-secondary hover:text-text-primary'}`}><UploadCloud className="w-3 h-3" /> UPLOAD</button>
              </div>

              {/* Upload Section */}
              <div className="space-y-4">
                  {/* Person Upload */}
                  <ImageUploader files={referenceFiles} setFiles={setReferenceFiles} disabled={loading} />
                  
                  {/* Product Upload - Only in Generate Mode */}
                  {avatarMode === 'generate' && (
                    <div className="pt-2 border-t border-border-color">
                      <div className="mb-2 flex items-center gap-2 text-xs font-bold text-text-secondary uppercase tracking-widest">
                        <Package className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Sản phẩm review (Tùy chọn)</span>
                      </div>
                      <div className="bg-emerald-900/10 border border-emerald-900/30 rounded-xl p-2">
                        <ImageUploader files={productFiles} setFiles={setProductFiles} disabled={loading} />
                        <p className="text-[9px] text-emerald-500/80 mt-2 px-1 font-medium">
                          *Tips: Upload ảnh sản phẩm rõ nét, nền trơn để AI ghép vào tay mẫu tự nhiên nhất.
                        </p>
                      </div>
                    </div>
                  )}
              </div>

              <div className="flex-1 overflow-y-auto">
                  {avatarMode === 'generate' ? (
                      <SettingsPanel settings={settings} setSettings={setSettings} disabled={loading} />
                  ) : (
                      <div className="p-6 bg-bg-secondary/50 rounded-2xl border border-border-color flex flex-col items-center text-center gap-4">
                        <div className="bg-indigo-500/10 p-4 rounded-full"><Plus className="w-8 h-8 text-indigo-400" /></div>
                        <h3 className="text-sm font-bold text-text-primary">Direct Asset Upload</h3>
                        <p className="text-[10px] text-text-secondary uppercase tracking-widest font-bold">Tải lên chân dung UGC sẵn có.</p>
                      </div>
                  )}
              </div>

              <div className="pt-2 space-y-3">
                {avatarMode === 'generate' ? (
                  <button onClick={handleGenerateAvatars} disabled={loading || !apiKeyReady} className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-all shadow-lg hover:shadow-blue-500/25">
                    {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
                    GENERATE { (referenceFiles.length || 1) * settings.numberOfImages } ASSETS
                  </button>
                ) : (
                  <button onClick={handleAddUploadedImages} disabled={referenceFiles.length === 0} className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg hover:shadow-indigo-500/25 transition-all">
                    <Plus className="w-5 h-5" /> ADD TO ASSET GALLERY
                  </button>
                )}
                
                {selectedImages.length > 0 && (
                  <button onClick={() => setActiveTab('script')} className="w-full py-4 bg-bg-tertiary border border-border-color hover:bg-bg-secondary text-text-primary rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-all">
                    NEXT: SCRIPTING ({selectedImages.length}) <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Gallery Section */}
            <div className="lg:col-span-8 xl:col-span-9 bg-bg-secondary/30 rounded-3xl border border-border-color p-6 min-h-[400px]">
              {generatedImages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-text-secondary text-center opacity-30">
                      <Layout className="w-20 h-20 mb-6" />
                      <p className="text-lg font-bold uppercase tracking-widest">No Assets Selected</p>
                  </div>
              ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
                      {generatedImages.map((img) => (
                          <div key={img.id} onClick={() => setGeneratedImages(prev => prev.map(i => i.id === img.id ? { ...i, isSelected: !i.isSelected } : i))} 
                            className={`group relative bg-bg-tertiary rounded-2xl overflow-hidden border-2 transition-all cursor-pointer ${img.isSelected ? 'border-blue-500 ring-4 ring-blue-500/10' : 'border-border-color hover:border-slate-400'}`}>
                              <img src={img.url} alt="UGC" className="w-full aspect-[9/16] object-cover" />
                              <div className={`absolute top-4 right-4 w-7 h-7 rounded-full flex items-center justify-center border-2 shadow-lg transition-all ${img.isSelected ? 'bg-blue-500 border-blue-500 text-white' : 'bg-black/40 border-white/20 opacity-0 group-hover:opacity-100'}`}>
                                  <CheckCircle2 className="w-4 h-4" />
                              </div>
                              <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/80 to-transparent">
                                <span className="text-[8px] font-black text-white/60 uppercase tracking-widest">
                                  {img.id.startsWith('uploaded') ? 'Uploaded' : 'AI Generated'}
                                </span>
                              </div>
                          </div>
                      ))}
                  </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'script' && (
          <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in duration-500">
             <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-border-color pb-6">
                <div><h2 className="text-3xl font-black uppercase italic text-text-primary">Scripts & Audio Sync</h2><p className="text-text-secondary text-sm mt-1 uppercase font-bold tracking-widest">Mô tả giọng nói và âm thanh nền</p></div>
                <div className="bg-bg-secondary border border-border-color px-4 py-2 rounded-xl flex items-center gap-3"><Clock className="w-4 h-4 text-blue-400" /><div><p className="text-[10px] font-bold text-text-secondary uppercase tracking-tighter">Production Time</p><select value={duration} onChange={(e) => setDuration(e.target.value as VideoDuration)} className="bg-transparent text-sm font-black focus:outline-none text-text-primary"><option value={VideoDuration.OneMin} className="bg-bg-primary">1 PHÚT (10 SHOTS)</option><option value={VideoDuration.TwoMin} className="bg-bg-primary">2 PHÚT (20 SHOTS)</option></select></div></div>
             </div>
             <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-5 space-y-6">
                   <div className="bg-bg-secondary/50 border border-border-color rounded-3xl p-6 space-y-6 shadow-xl">
                      <div className="flex p-1 bg-bg-tertiary rounded-xl border border-border-color"><button onClick={() => setScriptMode('manual')} className={`flex-1 py-2 rounded-lg text-[10px] font-black tracking-widest transition-all ${scriptMode === 'manual' ? 'bg-bg-secondary text-text-primary shadow' : 'text-text-secondary hover:text-text-primary'}`}>DÙNG FULL SCRIPT</button><button onClick={() => setScriptMode('ai')} className={`flex-1 py-2 rounded-lg text-[10px] font-black tracking-widest transition-all ${scriptMode === 'ai' ? 'bg-blue-600 text-white shadow' : 'text-text-secondary hover:text-text-primary'}`}>AI GENERATE</button></div>
                      {scriptMode === 'ai' ? (
                        <div className="space-y-4">
                          <div className="space-y-2"><label className="text-[10px] font-black uppercase text-text-secondary tracking-widest">Formula</label><select value={formula} onChange={(e) => setFormula(e.target.value as ContentFormula)} className="w-full bg-input-bg border border-border-color rounded-xl px-4 py-3 text-sm font-bold shadow-inner text-text-primary focus:ring-1 focus:ring-blue-500 outline-none">{Object.values(ContentFormula).map(f => <option key={f} value={f} className="bg-bg-primary">{f}</option>)}</select></div>
                          <div className="space-y-2"><label className="text-[10px] font-black uppercase text-text-secondary tracking-widest">Topic</label><textarea value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Review sp..." className="w-full h-32 bg-input-bg border border-border-color rounded-xl p-4 text-sm font-medium focus:ring-1 focus:ring-blue-500 resize-none shadow-inner text-text-primary placeholder-text-secondary/50" /></div>
                        </div>
                      ) : (
                         <div className="space-y-2"><label className="text-[10px] font-black uppercase text-text-secondary tracking-widest">Paste Script</label><textarea value={fullScript} onChange={(e) => setFullScript(e.target.value)} placeholder="Dán kịch bản..." className="w-full h-64 bg-input-bg border border-border-color rounded-xl p-6 text-sm leading-relaxed focus:ring-1 focus:ring-blue-500 resize-none shadow-inner text-text-primary placeholder-text-secondary/50" /></div>
                      )}
                   </div>
                </div>
                <div className="lg:col-span-7 space-y-6">
                   <div className="bg-bg-secondary/50 border border-border-color rounded-3xl p-8 space-y-6 relative overflow-hidden shadow-xl">
                      <div className="flex items-center gap-2 text-violet-400 z-10 relative"><Mic2 className="w-5 h-5" /><h3 className="font-black uppercase tracking-widest text-sm italic">Voice & Audio Master</h3></div>
                      <div className="space-y-4 z-10 relative">
                         <div className="space-y-2"><label className="text-[10px] font-black uppercase text-text-secondary tracking-widest">Mô tả giọng điệu (AI tự tối ưu)</label><input type="text" value={voiceToneInput} onChange={(e) => setVoiceToneInput(e.target.value)} placeholder="VD: Miền Nam, vui vẻ..." className="w-full bg-input-bg border border-border-color rounded-xl px-4 py-3 text-sm font-bold focus:ring-1 focus:ring-violet-500 shadow-inner text-text-primary placeholder-text-secondary/50" /></div>
                         <div className="space-y-2"><label className="flex items-center gap-1.5 text-[10px] font-black uppercase text-text-secondary tracking-widest"><Volume2 className="w-3 h-3 text-blue-400" /> Âm thanh nền ( Music/SFX Master)</label><input type="text" value={globalMusic} onChange={(e) => setGlobalMusic(e.target.value)} placeholder="VD: Nhạc nền năng động..." className="w-full bg-input-bg border border-border-color rounded-xl px-4 py-3 text-sm font-bold shadow-inner focus:ring-1 focus:ring-blue-500 text-text-primary placeholder-text-secondary/50" /></div>
                      </div>
                      <div className="absolute top-0 right-0 w-32 h-32 bg-violet-600/5 blur-[60px] rounded-full" />
                   </div>
                   <button onClick={handleProcessScripting} disabled={loading || (scriptMode === 'manual' && !fullScript) || (scriptMode === 'ai' && !topic)} className="w-full py-6 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-black text-lg uppercase tracking-widest flex items-center justify-center gap-3 transition-all shadow-xl active:scale-95 hover:shadow-blue-500/20">
                      {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Clapperboard className="w-6 h-6" />} SYNC ALL TO PRODUCTION
                   </button>
                </div>
             </div>
          </div>
        )}

        {activeTab === 'storyboard' && (
          <div className="space-y-12 max-w-7xl mx-auto pb-20 animate-in fade-in zoom-in-95 duration-500">
             <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-border-color pb-8">
                <div><h2 className="text-4xl font-black uppercase italic tracking-tighter text-text-primary">Veo 3 Production</h2><p className="text-text-secondary font-bold uppercase tracking-[0.2em] text-[10px] mt-2">Duy trì tone giọng & âm thanh nền xuyên suốt shotlist</p></div>
                <button onClick={() => setActiveTab('script')} className="px-6 py-3 bg-bg-tertiary border border-border-color rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-bg-secondary hover:text-text-primary text-text-secondary transition-all shadow-lg">RE-SYNC SETTINGS</button>
             </div>
             <div className="space-y-12">
                {storyboard.map((board, idx) => (
                    <div key={board.id} className="grid grid-cols-1 md:grid-cols-12 bg-bg-secondary/40 border border-border-color rounded-[2.5rem] overflow-hidden shadow-2xl backdrop-blur-md group hover:border-slate-400 transition-all">
                        <div className="md:col-span-3 border-r border-border-color p-8 flex flex-col gap-6 bg-bg-tertiary/20">
                            <div className="flex items-center justify-between"><span className="bg-blue-600 text-[10px] font-black px-2.5 py-1 rounded shadow-lg uppercase text-white">SHOT {idx + 1}</span><span className="text-[10px] text-text-secondary font-black uppercase">REF_UGC</span></div>
                            <div className="relative aspect-[9/16] rounded-3xl overflow-hidden border-4 border-border-color ring-1 ring-border-color shadow-2xl group/image">
                                <img src={board.imageUrl} className="w-full h-full object-cover" />
                                <div className="absolute inset-0 bg-black/70 opacity-0 group-hover/image:opacity-100 transition-all flex flex-col items-center justify-center p-6 text-center gap-4">
                                  <button onClick={(e) => handleVaryImageForBoard(e, board.id)} disabled={board.isImprovingImage} className={`bg-slate-800/90 backdrop-blur-sm border border-slate-600 text-white px-5 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:bg-slate-700 hover:scale-105 active:scale-95 transition-all shadow-xl ${board.isImprovingImage ? 'cursor-wait opacity-50' : ''}`}>
                                    {board.isImprovingImage ? <Loader2 className="w-4 h-4 animate-spin" /> : <Smile className="w-4 h-4 text-yellow-400" />} CẢI THIỆN CẢM XÚC
                                  </button>
                                  <button onClick={() => setChangingCharacterForBoard(board.id)} className="bg-slate-800/90 backdrop-blur-sm border border-slate-600 text-white px-5 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:bg-slate-700 hover:scale-105 active:scale-95 transition-all shadow-xl">
                                    <ImageIcon className="w-4 h-4 text-blue-400" /> THAY ĐỔI NHÂN VẬT
                                  </button>
                                </div>
                            </div>
                        </div>
                        <div className="md:col-span-6 p-6 md:p-10 flex flex-col gap-8">
                            <div className="space-y-4">
                                <div className="flex items-center justify-between text-text-secondary"><div className="flex items-center gap-2"><FileText className="w-4 h-4 text-blue-400" /><label className="text-[10px] font-black uppercase tracking-[0.2em]">DIALOGUE</label></div><button onClick={() => setViewingPrompt(board.veoPrompt || '')} disabled={!board.veoPrompt} className="text-[9px] font-black text-blue-500 hover:text-blue-400 uppercase tracking-widest flex items-center gap-1.5 transition-colors"><Eye className="w-3.5 h-3.5" /> VEO 3 JSON PROMPT</button></div>
                                <textarea value={board.script} onChange={(e) => setStoryboard(prev => prev.map(b => b.id === board.id ? { ...b, script: e.target.value } : b))} className="w-full h-36 bg-input-bg/30 border border-border-color rounded-3xl p-6 text-text-primary text-lg font-medium italic focus:ring-1 focus:ring-blue-500 outline-none resize-none leading-relaxed shadow-inner" />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                                <div className="space-y-3"><div className="flex items-center gap-2 text-text-secondary"><Volume2 className="w-3.5 h-3.5" /><label className="text-[10px] font-black uppercase tracking-widest">SFX / INDIVIDUAL TRACK</label></div><input type="text" value={board.musicDescription} onChange={(e) => setStoryboard(prev => prev.map(b => b.id === board.id ? { ...b, musicDescription: e.target.value } : b))} className="w-full bg-input-bg/30 border border-border-color rounded-2xl px-5 py-3 text-sm font-bold shadow-inner focus:ring-1 focus:ring-blue-500 text-text-primary" /></div>
                                <div className="space-y-3"><div className="flex items-center gap-2 text-text-secondary"><Clock className="w-3.5 h-3.5" /><label className="text-[10px] font-black uppercase tracking-widest">DURATION (SEC)</label></div><select value={board.duration} onChange={(e) => setStoryboard(prev => prev.map(b => b.id === board.id ? { ...b, duration: parseInt(e.target.value) } : b))} className="w-full bg-input-bg/30 border border-border-color rounded-2xl px-5 py-3 text-sm font-bold shadow-inner focus:ring-1 focus:ring-blue-500 text-text-primary">{[5,6,7,8,9,10].map(s => <option key={s} value={s} className="bg-bg-primary">{s} SECONDS</option>)}</select></div>
                            </div>
                        </div>
                        <div className="md:col-span-3 bg-bg-tertiary/40 border-l border-border-color p-6 md:p-10 flex flex-col justify-center items-center relative overflow-hidden">
                            {board.videoUrl ? (
                                <div className="w-full space-y-6 animate-in zoom-in duration-500 z-10 relative">
                                     <div className="relative aspect-[9/16] rounded-[2rem] overflow-hidden ring-8 ring-emerald-500/10 border-2 border-emerald-500/30 shadow-2xl">
                                        <video src={board.videoUrl} controls className="w-full h-full object-cover" />
                                        <div className="absolute top-4 right-4 bg-emerald-500 p-2 rounded-full shadow-2xl animate-pulse"><CheckCircle2 className="w-5 h-5 text-white" /></div>
                                     </div>
                                     <button onClick={() => handleGenerateVideoForBoard(board.id)} className="w-full py-2 text-[10px] font-black text-text-secondary hover:text-blue-400 uppercase tracking-widest flex items-center justify-center gap-2"><Wand2 className="w-3 h-3" /> RE-RENDER FRAME</button>
                                </div>
                            ) : (
                                <div className="w-full flex flex-col items-center gap-8 z-10 relative">
                                    <div className="w-24 h-24 rounded-full bg-bg-secondary flex items-center justify-center border-2 border-border-color group-hover:border-blue-500/30 transition-all duration-500 shadow-inner overflow-hidden">
                                        {board.isGenerating ? <Loader2 className="w-10 h-10 text-blue-500 animate-spin" /> : <Video className="w-10 h-10 text-text-secondary/30 group-hover:text-blue-500" />}
                                    </div>
                                    <button onClick={() => handleGenerateVideoForBoard(board.id)} disabled={board.isGenerating || !board.script} className={`w-full py-6 rounded-2xl font-black text-[10px] uppercase tracking-[0.3em] transition-all shadow-2xl ${board.isGenerating ? 'bg-bg-tertiary text-text-secondary cursor-wait' : 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-900/40 active:scale-95'}`}>
                                      {board.isGenerating ? 'VEO 3 RENDER...' : 'RENDER WITH VEO 3'}
                                    </button>
                                </div>
                            )}
                            <div className="absolute bottom-0 right-0 w-32 h-32 bg-blue-600/5 blur-[60px] rounded-full translate-y-1/2 translate-x-1/2" />
                        </div>
                    </div>
                ))}
             </div>
          </div>
        )}
      </main>
      
      <CharacterSelectionModal 
        isOpen={!!changingCharacterForBoard}
        onClose={() => setChangingCharacterForBoard(null)}
        onSelect={(imageUrl) => {
          if (changingCharacterForBoard) {
            setStoryboard(prev => prev.map(b => b.id === changingCharacterForBoard ? { ...b, imageUrl } : b));
          }
        }}
        generatedImages={generatedImages}
        setGeneratedImages={setGeneratedImages}
        settings={settings}
        referenceFiles={referenceFiles}
        productFiles={productFiles}
        apiKeyReady={apiKeyReady}
      />
    </div>
  );
};

export default App;
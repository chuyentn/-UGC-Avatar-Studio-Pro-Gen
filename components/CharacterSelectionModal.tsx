import React, { useState } from 'react';
import { X, Image as ImageIcon, Loader2, Sparkles, CheckCircle2 } from 'lucide-react';
import { GeneratedImage, UserSettings } from '../types';
import { generateAvatarImage } from '../services/geminiService';

interface CharacterSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (imageUrl: string) => void;
  generatedImages: GeneratedImage[];
  setGeneratedImages: React.Dispatch<React.SetStateAction<GeneratedImage[]>>;
  settings: UserSettings;
  referenceFiles: File[];
  productFiles: File[];
  apiKeyReady: boolean;
}

const CharacterSelectionModal: React.FC<CharacterSelectionModalProps> = ({
  isOpen,
  onClose,
  onSelect,
  generatedImages,
  setGeneratedImages,
  settings,
  referenceFiles,
  productFiles,
  apiKeyReady
}) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [customPrompt, setCustomPrompt] = useState('');

  if (!isOpen) return null;

  const handleGenerateNew = async () => {
    if (!apiKeyReady) {
      alert("Vui lòng nhập API Key trước khi tạo ảnh.");
      return;
    }
    setIsGenerating(true);
    try {
      const tempSettings = { ...settings, customPrompt: customPrompt, numberOfImages: 1 };
      const base64Images = await generateAvatarImage(tempSettings, referenceFiles, productFiles);
      const newImages: GeneratedImage[] = base64Images.map((base64, index) => ({
        id: `img-${Date.now()}-${index}`,
        url: base64,
        timestamp: Date.now(),
        isSelected: false,
      }));
      setGeneratedImages(prev => [...newImages, ...prev]);
    } catch (err: any) {
      alert(err.message || 'Lỗi khi tạo ảnh');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-bg-secondary border border-border-color rounded-3xl p-6 max-w-4xl w-full shadow-2xl relative flex flex-col max-h-[90vh]">
        <button onClick={onClose} className="absolute top-4 right-4 p-2 bg-bg-tertiary rounded-full hover:bg-bg-primary transition-colors">
          <X className="w-4 h-4 text-text-secondary" />
        </button>
        
        <h3 className="text-xl font-black uppercase tracking-tighter mb-6 flex items-center gap-2 text-text-primary">
          <ImageIcon className="w-5 h-5 text-blue-500" /> CHỌN NHÂN VẬT CHO SHOT
        </h3>

        <div className="flex flex-col md:flex-row gap-6 overflow-hidden">
          {/* Left: Generate New */}
          <div className="w-full md:w-1/3 flex flex-col gap-4 border-b md:border-b-0 md:border-r border-border-color pb-6 md:pb-0 md:pr-6">
            <h4 className="text-sm font-bold text-text-primary uppercase tracking-widest">Tạo nhân vật mới</h4>
            <textarea 
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="Mô tả thêm (VD: mặc áo đỏ, cười tươi...)"
              className="w-full h-24 bg-input-bg border border-border-color rounded-xl p-3 text-sm text-text-primary focus:ring-1 focus:ring-blue-500 resize-none"
            />
            <button 
              onClick={handleGenerateNew} 
              disabled={isGenerating}
              className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-all shadow-lg"
            >
              {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              GENERATE NEW
            </button>
          </div>

          {/* Right: Select Existing */}
          <div className="w-full md:w-2/3 flex flex-col overflow-hidden">
             <h4 className="text-sm font-bold text-text-primary uppercase tracking-widest mb-4">Thư viện ảnh đã tạo</h4>
             <div className="flex-1 overflow-y-auto pr-2 grid grid-cols-2 sm:grid-cols-3 gap-4">
                {generatedImages.map((img) => (
                    <div 
                      key={img.id} 
                      onClick={() => { onSelect(img.url); onClose(); }}
                      className="group relative bg-bg-tertiary rounded-2xl overflow-hidden border-2 border-border-color hover:border-blue-500 transition-all cursor-pointer aspect-[9/16]"
                    >
                        <img src={img.url} alt="UGC" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all flex items-center justify-center">
                           <div className="opacity-0 group-hover:opacity-100 bg-blue-500 text-white p-2 rounded-full transform scale-75 group-hover:scale-100 transition-all shadow-lg">
                              <CheckCircle2 className="w-6 h-6" />
                           </div>
                        </div>
                    </div>
                ))}
                {generatedImages.length === 0 && (
                  <div className="col-span-full py-10 text-center text-text-secondary text-sm">
                    Chưa có ảnh nào trong thư viện.
                  </div>
                )}
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CharacterSelectionModal;

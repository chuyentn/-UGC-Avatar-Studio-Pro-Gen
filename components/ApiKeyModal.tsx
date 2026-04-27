import React, { useEffect, useState } from 'react';
import { Key, ExternalLink } from 'lucide-react';

interface ApiKeyModalProps {
  onKeySelected: () => void;
}

const ApiKeyModal: React.FC<ApiKeyModalProps> = ({ onKeySelected }) => {
  const [checking, setChecking] = useState(true);

  const checkKey = async () => {
    try {
      const hasKey = await window.aistudio.hasSelectedApiKey();
      if (hasKey) {
        onKeySelected();
      }
    } catch (e) {
      console.error("Error checking API key status", e);
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    checkKey();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectKey = async () => {
    try {
      await window.aistudio.openSelectKey();
      // Assume success after dialog interaction, or we could poll/check again
      onKeySelected(); 
    } catch (e) {
      console.error("Failed to select key", e);
      // Even if error, try checking again just in case
      checkKey();
    }
  };

  if (checking) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl p-8 max-w-md w-full shadow-2xl">
        <div className="flex flex-col items-center text-center space-y-6">
          <div className="w-16 h-16 bg-blue-600/20 rounded-full flex items-center justify-center">
            <Key className="w-8 h-8 text-blue-400" />
          </div>
          
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-white">Yêu cầu API Key</h2>
            <p className="text-slate-400">
              Để sử dụng model chất lượng cao (Nano Banana Pro / Gemini 3 Pro), bạn cần chọn một API Key từ dự án Google Cloud có tính phí.
            </p>
          </div>

          <button
            onClick={handleSelectKey}
            className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold rounded-xl transition-all transform hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-blue-500/25"
          >
            Chọn API Key
          </button>

          <a 
            href="https://ai.google.dev/gemini-api/docs/billing" 
            target="_blank" 
            rel="noopener noreferrer"
            className="flex items-center text-sm text-slate-500 hover:text-slate-300 transition-colors"
          >
            <span className="mr-1">Thông tin về Billing</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </div>
  );
};

export default ApiKeyModal;
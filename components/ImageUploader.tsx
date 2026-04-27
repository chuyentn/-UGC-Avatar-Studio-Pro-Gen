import React, { useRef, useEffect } from 'react';
import { Upload, X, Image as ImageIcon, Clipboard } from 'lucide-react';

interface ImageUploaderProps {
  files: File[];
  setFiles: React.Dispatch<React.SetStateAction<File[]>>;
  disabled?: boolean;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({ files, setFiles, disabled }) => {
  const inputRef = useRef<HTMLInputElement>(null);

  // Global paste handler
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (disabled) return;
      
      const items = e.clipboardData?.items;
      if (!items) return;

      const pastedFiles: File[] = [];
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const blob = items[i].getAsFile();
          if (blob) {
            pastedFiles.push(blob);
          }
        }
      }

      if (pastedFiles.length > 0) {
        // Only prevent default if we actually found images to handle
        // e.preventDefault(); 
        // Note: Global paste prevention might block other inputs. 
        // Keeping it simple: If image is pasted anywhere, add to this uploader.
        // Known issue: duplicate upload if multiple uploaders exist.
        setFiles(prev => [...prev, ...pastedFiles]);
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => {
      window.removeEventListener('paste', handlePaste);
    };
  }, [setFiles, disabled]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setFiles((prev) => [...prev, ...newFiles]);
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleManualPaste = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      if (navigator.permissions && navigator.permissions.query) {
        try {
          const permissionStatus = await navigator.permissions.query({ name: 'clipboard-read' as PermissionName });
          if (permissionStatus.state === 'denied') {
             alert('Quyền truy cập clipboard bị từ chối. Vui lòng cho phép trong cài đặt trình duyệt hoặc sử dụng phím tắt Ctrl+V.');
             return;
          }
        } catch (e) {
          // Ignore
        }
      }

      const clipboardItems = await navigator.clipboard.read();
      const pastedFiles: File[] = [];
      
      for (const item of clipboardItems) {
        const imageType = item.types.find(type => type.startsWith('image/'));
        if (imageType) {
          const blob = await item.getType(imageType);
          const file = new File([blob], `pasted-image-${Date.now()}.png`, { type: imageType });
          pastedFiles.push(file);
        }
      }

      if (pastedFiles.length > 0) {
        setFiles(prev => [...prev, ...pastedFiles]);
      } else {
        alert("Không tìm thấy hình ảnh trong clipboard.");
      }
    } catch (err) {
      console.error("Failed to read clipboard:", err);
      alert("Không thể đọc clipboard tự động. Vui lòng nhấn vào vùng upload và nhấn Ctrl+V.");
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <label className="text-xs font-medium text-text-secondary flex items-center">
          <ImageIcon className="w-3 h-3 mr-1.5 text-purple-400" />
          Ảnh mẫu (UGC)
        </label>
        <span className="text-xs text-text-secondary">{files.length} ảnh</span>
      </div>

      <div 
        onClick={() => !disabled && inputRef.current?.click()}
        className={`relative border border-dashed rounded-xl min-h-[100px] flex flex-col items-center justify-center transition-all cursor-pointer group z-0
          ${disabled 
            ? 'border-border-color bg-bg-secondary/50 opacity-50 cursor-not-allowed' 
            : 'border-border-color bg-bg-tertiary/30 hover:border-blue-500/50 hover:bg-bg-secondary/80'
          }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
          disabled={disabled}
        />
        
        {files.length === 0 ? (
          <div className="flex flex-col items-center p-4">
             <div className="bg-bg-secondary p-2 rounded-full mb-2 group-hover:bg-blue-600/20 transition-colors">
                <Upload className={`w-4 h-4 ${disabled ? 'text-text-secondary/50' : 'text-text-secondary group-hover:text-blue-400'}`} />
            </div>
            <p className="text-xs text-text-secondary text-center font-medium">
              Click upload hoặc Dán (Ctrl+V)
            </p>
            {!disabled && (
              <button
                type="button"
                onClick={handleManualPaste}
                className="mt-2 px-3 py-1 bg-bg-tertiary hover:bg-bg-secondary text-text-primary text-[10px] font-medium rounded-md flex items-center gap-1 transition-colors z-10 border border-border-color"
              >
                <Clipboard className="w-3 h-3" />
                Dán ảnh
              </button>
            )}
          </div>
        ) : (
             <div className="flex flex-wrap gap-2 p-2 justify-center w-full">
                {files.map((file, index) => (
                    <div key={index} className="relative group/item w-16 h-16 rounded-lg overflow-hidden border border-border-color flex-shrink-0 z-10">
                    <img
                        src={URL.createObjectURL(file)}
                        alt="preview"
                        className="w-full h-full object-cover"
                    />
                    <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); removeFile(index); }}
                        className="absolute top-0.5 right-0.5 bg-black/60 hover:bg-red-500/90 text-white rounded-full p-0.5 opacity-0 group-hover/item:opacity-100 transition-all"
                    >
                        <X className="w-3 h-3" />
                    </button>
                    </div>
                ))}
                
                {/* Add button placeholder if files exist */}
                <div className="w-16 h-16 rounded-lg border border-border-color border-dashed flex items-center justify-center text-text-secondary hover:text-text-primary hover:border-text-secondary bg-bg-secondary/50 z-10">
                    <Upload className="w-4 h-4" />
                </div>
             </div>
        )}
      </div>
    </div>
  );
};

export default ImageUploader;
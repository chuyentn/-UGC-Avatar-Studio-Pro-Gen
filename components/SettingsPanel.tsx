import React from 'react';
import { UserSettings, Region, Resolution, AspectRatio } from '../types';
import { Settings2, User, Globe, Sun, Image as ImageIcon, Sparkles, Layers } from 'lucide-react';

interface SettingsPanelProps {
  settings: UserSettings;
  setSettings: React.Dispatch<React.SetStateAction<UserSettings>>;
  disabled?: boolean;
}

const SettingsPanel: React.FC<SettingsPanelProps> = ({ settings, setSettings, disabled }) => {
  
  const handleChange = <K extends keyof UserSettings>(key: K, value: UserSettings[K]) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="space-y-4 p-4 bg-bg-secondary/50 rounded-2xl border border-border-color">
      <div className="flex items-center space-x-2 border-b border-border-color pb-3">
        <Settings2 className="w-4 h-4 text-blue-400" />
        <h2 className="text-base font-bold text-text-primary">Cấu hình Avatar</h2>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {/* Region Selection */}
        <div className="space-y-1.5">
          <label className="flex items-center text-xs font-medium text-text-secondary">
            <Globe className="w-3 h-3 mr-1.5 text-indigo-400" />
            Khu vực
          </label>
          <select
            disabled={disabled}
            value={settings.region}
            onChange={(e) => handleChange('region', e.target.value as Region)}
            className="w-full bg-input-bg border border-border-color rounded-lg px-2 py-2 text-sm text-text-primary focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            {Object.values(Region).map((r) => (
              <option key={r} value={r} className="bg-bg-primary">{r}</option>
            ))}
          </select>
        </div>

        {/* Number of Images */}
        <div className="space-y-1.5">
          <label className="flex items-center justify-between text-xs font-medium text-text-secondary">
            <div className="flex items-center">
              <Layers className="w-3 h-3 mr-1.5 text-cyan-400" />
              Số lượng
            </div>
            <span className="text-cyan-400 font-bold">{settings.numberOfImages}</span>
          </label>
          <div className="flex items-center h-[38px] px-1">
             <input 
              type="range" 
              min="1" 
              max="5" 
              step="1"
              disabled={disabled}
              value={settings.numberOfImages}
              onChange={(e) => handleChange('numberOfImages', parseInt(e.target.value))}
              className="w-full h-1.5 bg-input-bg rounded-lg appearance-none cursor-pointer accent-cyan-500"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {/* Resolution */}
        <div className="space-y-1.5">
          <label className="flex items-center text-xs font-medium text-text-secondary">
            <Sparkles className="w-3 h-3 mr-1.5 text-yellow-400" />
            Chất lượng
          </label>
          <select
            disabled={disabled}
            value={settings.resolution}
            onChange={(e) => handleChange('resolution', e.target.value as Resolution)}
            className="w-full bg-input-bg border border-border-color rounded-lg px-2 py-2 text-sm text-text-primary focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            {Object.values(Resolution).map((r) => (
              <option key={r} value={r} className="bg-bg-primary">{r}</option>
            ))}
          </select>
        </div>
        
        {/* Aspect Ratio */}
        <div className="space-y-1.5">
          <label className="flex items-center text-xs font-medium text-text-secondary">
            <ImageIcon className="w-3 h-3 mr-1.5 text-pink-400" />
            Tỷ lệ
          </label>
          <select
            disabled={disabled}
            value={settings.aspectRatio}
            onChange={(e) => handleChange('aspectRatio', e.target.value as AspectRatio)}
            className="w-full bg-input-bg border border-border-color rounded-lg px-2 py-2 text-sm text-text-primary focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
             {Object.values(AspectRatio).map((r) => (
              <option key={r} value={r} className="bg-bg-primary">{r}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Lighting */}
      <div className="space-y-1.5">
        <label className="flex items-center text-xs font-medium text-text-secondary">
          <Sun className="w-3 h-3 mr-1.5 text-orange-400" />
          Ánh sáng
        </label>
        <select
            disabled={disabled}
            value={settings.lighting}
            onChange={(e) => handleChange('lighting', e.target.value)}
            className="w-full bg-input-bg border border-border-color rounded-lg px-2 py-2 text-sm text-text-primary focus:outline-none focus:ring-1 focus:ring-blue-500"
        >
            <option value="Natural daylight, golden hour" className="bg-bg-primary">Giờ vàng (Golden Hour)</option>
            <option value="Soft window light, diffused" className="bg-bg-primary">Ánh sáng cửa sổ mềm</option>
            <option value="Indoor warm ambient light" className="bg-bg-primary">Trong nhà (đèn vàng ấm)</option>
            <option value="Direct harsh sunlight, distinct shadows" className="bg-bg-primary">Nắng gắt, bóng đổ rõ</option>
            <option value="Night street photography, neon ambient" className="bg-bg-primary">Đêm phố (Neon)</option>
            <option value="Overcast day, flat lighting" className="bg-bg-primary">Trời nhiều mây (ánh sáng phẳng)</option>
        </select>
      </div>

      {/* Background */}
      <div className="space-y-1.5">
        <label className="flex items-center text-xs font-medium text-text-secondary">
          <User className="w-3 h-3 mr-1.5 text-green-400" />
          Bối cảnh
        </label>
        <input
          disabled={disabled}
          type="text"
          placeholder="VD: Phòng ngủ, quán cafe..."
          value={settings.background}
          onChange={(e) => handleChange('background', e.target.value)}
          className="w-full bg-input-bg border border-border-color rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-1 focus:ring-blue-500 placeholder-text-secondary/50"
        />
      </div>

      {/* Custom Prompt */}
       <div className="space-y-1.5 col-span-2">
        <label className="text-xs font-medium text-text-secondary">
          Mô tả thêm
        </label>
        <textarea
          disabled={disabled}
          placeholder="VD: Tóc màu hồng, đeo kính cận..."
          value={settings.customPrompt}
          onChange={(e) => handleChange('customPrompt', e.target.value)}
          className="w-full h-16 bg-input-bg border border-border-color rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-1 focus:ring-blue-500 placeholder-text-secondary/50 resize-none"
        />
      </div>

      {/* AI Provider */}
      <div className="space-y-1.5 col-span-2 border-t border-border-color pt-3">
        <label className="flex items-center text-xs font-medium text-text-secondary">
          <Sparkles className="w-3 h-3 mr-1.5 text-blue-400" />
          Mô hình AI Gen Ảnh
        </label>
        <div className="flex gap-2">
           <button onClick={() => handleChange('imageProvider', 'gemini')} className={`flex-1 py-2 text-xs font-bold rounded-lg border ${settings.imageProvider === 'gemini' || !settings.imageProvider ? 'bg-blue-600 border-blue-600 text-white' : 'bg-transparent border-border-color text-text-secondary hover:text-text-primary'}`}>Google Gemini</button>
           <button onClick={() => handleChange('imageProvider', 'openai')} className={`flex-1 py-2 text-xs font-bold rounded-lg border ${settings.imageProvider === 'openai' ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-transparent border-border-color text-text-secondary hover:text-text-primary'}`}>OpenAI DALL-E</button>
        </div>
      </div>
      
      {settings.imageProvider === 'openai' && (
      <div className="space-y-1.5 col-span-2">
        <label className="flex items-center text-xs font-medium text-text-secondary">
          OpenAI API Key
        </label>
        <input
          disabled={disabled}
          type="password"
          placeholder="sk-..."
          value={settings.openAIApiKey || ''}
          onChange={(e) => handleChange('openAIApiKey', e.target.value)}
          className="w-full bg-input-bg border border-border-color rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-1 focus:ring-emerald-500 placeholder-text-secondary/50"
        />
      </div>
      )}
    </div>
  );
};

export default SettingsPanel;
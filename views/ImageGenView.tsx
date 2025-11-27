import React, { useState } from 'react';
import { ImageGenConfig, ImageModelType } from '../types';
import { generateImage } from '../services/geminiService';
import { Download, Loader2, Sparkles, AlertCircle, Image as ImageIcon, Wand2, Zap } from 'lucide-react';

const ASPECT_RATIOS = ['1:1', '2:3', '3:2', '3:4', '4:3', '9:16', '16:9', '21:9'] as const;

const STYLE_PRESETS = [
  { label: 'Cyberpunk', value: 'cyberpunk style, neon lights, futuristic city, high tech, detailed' },
  { label: 'Photorealistic', value: 'photorealistic, 8k, highly detailed, realistic lighting, photography' },
  { label: 'Fantasy', value: 'fantasy art, magical, ethereal, vivid colors, intricate details' },
  { label: 'Anime', value: 'anime style, studio ghibli, cel shaded, vibrant, character design' },
  { label: 'Oil Painting', value: 'oil painting, textured brushstrokes, classical art style' },
  { label: 'Cinematic', value: 'cinematic lighting, dramatic atmosphere, 4k, movie scene' },
  { label: '3D Render', value: 'unreal engine 5, 3d render, ray tracing, octane render' },
  { label: 'Sketch', value: 'pencil sketch, rough lines, charcoal, artistic' },
];

const ImageGenView: React.FC = () => {
  const [config, setConfig] = useState<ImageGenConfig>({
    prompt: '',
    aspectRatio: '1:1',
    imageSize: '1K'
  });
  
  // Use Flash model exclusively to avoid API Key selection prompts
  const selectedModel = ImageModelType.FLASH;
  
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const applyPreset = (presetValue: string) => {
    setConfig(prev => {
      const current = prev.prompt.trim();
      if (!current) return { ...prev, prompt: presetValue };
      if (current.includes(presetValue)) return prev;
      return { ...prev, prompt: `${current}, ${presetValue}` };
    });
  };

  const handleGenerate = async () => {
    if (!config.prompt) return;
    setIsLoading(true);
    setError(null);
    setGeneratedImage(null);

    try {
      const imgData = await generateImage(config, selectedModel);
      setGeneratedImage(imgData);
    } catch (err: any) {
      console.error(err);
      setError("Failed to generate image. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="h-full flex flex-col lg:flex-row bg-gray-950">
      {/* Controls */}
      <div className="w-full lg:w-96 p-6 border-b lg:border-b-0 lg:border-r border-gray-800 overflow-y-auto bg-gray-900/30">
        <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
          <Sparkles className="text-purple-500" />
          Image Studio
        </h2>
        
        <div className="space-y-6">
          
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Prompt</label>
            <textarea
              value={config.prompt}
              onChange={(e) => setConfig({ ...config, prompt: e.target.value })}
              placeholder="Describe your imagination..."
              className="w-full h-32 bg-gray-800 text-white rounded-xl p-4 border border-gray-700 focus:border-purple-500 focus:outline-none resize-none mb-3"
            />

            {/* Presets Section */}
            <div className="flex flex-wrap gap-2">
              <div className="w-full flex items-center gap-2 mb-1">
                 <Wand2 size={12} className="text-purple-400" />
                 <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Quick Styles</span>
              </div>
              {STYLE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  onClick={() => applyPreset(preset.value)}
                  className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-gray-700 bg-gray-800/50 text-gray-400 hover:bg-purple-900/30 hover:text-purple-300 hover:border-purple-500/50 transition-all"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Aspect Ratio</label>
            <div className="grid grid-cols-4 gap-2">
              {ASPECT_RATIOS.map((ratio) => (
                <button
                  key={ratio}
                  onClick={() => setConfig({ ...config, aspectRatio: ratio })}
                  className={`py-2 px-1 text-xs rounded-lg border transition-all ${
                    config.aspectRatio === ratio
                      ? 'bg-purple-600/20 border-purple-500 text-purple-300'
                      : 'border-gray-700 text-gray-500 hover:bg-gray-800'
                  }`}
                >
                  {ratio}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleGenerate}
            disabled={isLoading || !config.prompt}
            className="w-full py-3 rounded-xl text-white font-semibold shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 bg-gradient-to-r from-purple-600 to-blue-600 shadow-purple-900/20 hover:shadow-purple-900/40"
          >
            {isLoading ? <Loader2 className="animate-spin" /> : 'Generate Image'}
          </button>
          
          <div className="p-3 bg-gray-900 border border-gray-800 rounded-lg text-xs text-gray-500 flex items-center gap-2">
             <Zap size={14} className="text-amber-400" />
             <p>Powered by <strong>gemini-2.5-flash-image</strong> (Standard)</p>
          </div>

          {error && (
            <div className="p-4 bg-red-900/20 border border-red-500/50 rounded-xl text-red-200 text-sm flex gap-2 animate-in fade-in slide-in-from-top-1">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>

      {/* Preview Area */}
      <div className="flex-1 p-6 flex items-center justify-center bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-gray-900 to-gray-950">
        {generatedImage ? (
          <div className="relative group max-w-full max-h-full">
            <img 
              src={generatedImage} 
              alt="Generated Result" 
              className="max-w-full max-h-[80vh] rounded-xl shadow-2xl border border-gray-800"
            />
            <a
              href={generatedImage}
              download={`gemini-gen-${Date.now()}.png`}
              className="absolute top-4 right-4 p-2 bg-black/50 hover:bg-black/80 backdrop-blur text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <Download size={20} />
            </a>
          </div>
        ) : (
          <div className="text-center text-gray-600">
             <div className="w-24 h-24 border-2 border-dashed border-gray-700 rounded-xl mx-auto mb-4 flex items-center justify-center">
               <ImageIcon size={32} />
             </div>
             <p>Your masterpiece will appear here</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ImageGenView;
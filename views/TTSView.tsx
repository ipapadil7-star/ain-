import React, { useState } from 'react';
import { generateSpeech } from '../services/geminiService';
import { decodeAudioData, base64ToUint8Array } from '../utils/audioUtils';
import { Play, Loader2, Volume2 } from 'lucide-react';

const TTSView: React.FC = () => {
  const [text, setText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const playAudio = async (base64Audio: string) => {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 24000 });
      const audioData = base64ToUint8Array(base64Audio);
      const audioBuffer = await decodeAudioData(audioData, audioCtx, 24000, 1);
      
      const source = audioCtx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioCtx.destination);
      source.start();
    } catch (e) {
      console.error("Playback error", e);
    }
  };

  const handleGenerate = async () => {
    if (!text.trim()) return;
    setIsLoading(true);
    try {
      const audioBase64 = await generateSpeech(text);
      if (audioBase64) {
        await playAudio(audioBase64);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="h-full flex items-center justify-center bg-gray-950 p-6">
      <div className="w-full max-w-2xl bg-gray-900 rounded-2xl border border-gray-800 p-8 shadow-xl">
        <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
          <Volume2 className="text-green-500" />
          Text to Speech
        </h2>

        <div className="space-y-6">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Enter text to synthesize..."
            className="w-full h-40 bg-gray-950 text-white p-4 rounded-xl border border-gray-700 focus:border-green-500 focus:outline-none resize-none"
          />

          <div className="flex justify-between items-center">
            <div className="text-sm text-gray-500">
               Voice: <span className="text-gray-300 font-medium">Kore</span> (Default)
            </div>
            
            <button
              onClick={handleGenerate}
              disabled={!text || isLoading}
              className="px-8 py-3 bg-green-600 hover:bg-green-500 text-white rounded-xl font-medium flex items-center gap-2 transition-colors disabled:opacity-50"
            >
              {isLoading ? <Loader2 className="animate-spin" size={20} /> : <Play size={20} />}
              Generate & Play
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TTSView;
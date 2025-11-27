import React, { useState, useRef, useEffect } from 'react';
import { editImage } from '../services/geminiService';
import { Upload, ArrowRight, Download, Loader2, Wand2, Plus, Minus, RotateCcw, History, Clock, ChevronRight, AlertTriangle, Lock, Unlock, Eraser, Crop, Check, X, Type, Move, Palette } from 'lucide-react';

const EDIT_STYLE_PRESETS = [
  { label: 'Vintage', value: 'make it look vintage, old photo style' },
  { label: 'B&W', value: 'convert to black and white, high contrast' },
  { label: 'Cyberpunk', value: 'add neon lights, cyberpunk style, futuristic' },
  { label: 'Sketch', value: 'turn into a pencil sketch' },
  { label: 'Oil Painting', value: 'make it look like an oil painting' },
  { label: 'Cartoon', value: 'convert to cartoon style, vibrant colors' },
  { label: 'Watercolor', value: 'watercolor painting style, soft edges' },
  { label: 'Pixel Art', value: 'pixel art style, 8-bit' },
];

const FONTS = ['Arial', 'Times New Roman', 'Courier New', 'Georgia', 'Verdana', 'Impact', 'Comic Sans MS', 'Trebuchet MS'];

interface ZoomableImageProps {
  src: string;
  alt: string;
  locked?: boolean;
}

const ZoomableImage: React.FC<ZoomableImageProps> = ({ src, alt, locked = false }) => {
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });

  const handleZoomIn = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (locked) return;
    setScale(s => Math.min(s + 0.5, 4));
  };

  const handleZoomOut = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (locked) return;
    setScale(s => {
      const newS = Math.max(s - 0.5, 1);
      if (newS === 1) setPosition({ x: 0, y: 0 });
      return newS;
    });
  };

  const handleReset = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (locked) return;
    setScale(1);
    setPosition({ x: 0, y: 0 });
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (locked) return;
    if (scale > 1) {
      e.preventDefault();
      setIsDragging(true);
      dragStart.current = { x: e.clientX - position.x, y: e.clientY - position.y };
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (isDragging && scale > 1 && !locked) {
      e.preventDefault();
      setPosition({
        x: e.clientX - dragStart.current.x,
        y: e.clientY - dragStart.current.y
      });
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (isDragging) {
      setIsDragging(false);
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const onDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (locked) return;
    setScale(1);
    setPosition({ x: 0, y: 0 });
  };

  // Reset zoom if source changes
  useEffect(() => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  }, [src]);

  return (
    <div 
      className={`relative w-full h-full overflow-hidden flex items-center justify-center bg-gray-900/50 touch-none ${
        locked ? 'cursor-default' : scale > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'
      }`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onDoubleClick={onDoubleClick}
    >
      <img 
        src={src} 
        alt={alt} 
        className="max-w-full max-h-full object-contain select-none"
        style={{ 
          transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
          transition: isDragging ? 'none' : 'transform 0.2s ease-out'
        }}
        draggable={false}
      />
      
      {/* Zoom Controls */}
      <div 
        className={`absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-gray-950/80 backdrop-blur-md px-2 py-1.5 rounded-full border border-gray-700/50 shadow-xl z-10 transition-opacity duration-200 ${locked ? 'opacity-80' : ''}`} 
        onClick={e => e.stopPropagation()}
      >
        <button 
          onClick={handleZoomOut} 
          className="p-1.5 hover:bg-gray-800 rounded-full text-gray-300 disabled:opacity-30 transition-colors" 
          disabled={scale <= 1 || locked}
        >
          <Minus size={14} />
        </button>
        <span className="text-xs font-mono text-gray-300 w-10 text-center select-none flex justify-center items-center gap-1">
          {Math.round(scale * 100)}%
          {locked && <Lock size={10} className="text-amber-500" />}
        </span>
        <button 
          onClick={handleZoomIn} 
          className="p-1.5 hover:bg-gray-800 rounded-full text-gray-300 disabled:opacity-30 transition-colors" 
          disabled={scale >= 4 || locked}
        >
          <Plus size={14} />
        </button>
        <div className="w-px h-3 bg-gray-700 mx-1" />
        <button 
          onClick={handleReset} 
          className="p-1.5 hover:bg-gray-800 rounded-full text-gray-300 transition-colors disabled:opacity-30" 
          title="Reset"
          disabled={locked}
        >
          <RotateCcw size={14} />
        </button>
      </div>
    </div>
  );
};

interface ImageCropperProps {
  src: string;
  onCrop: (croppedBase64: string) => void;
  onCancel: () => void;
}

const ImageCropper: React.FC<ImageCropperProps> = ({ src, onCrop, onCancel }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [selection, setSelection] = useState<{x: number, y: number, w: number, h: number} | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });

  const getRelativeCoords = (e: React.MouseEvent) => {
    if (!containerRef.current || !imgRef.current) return { x: 0, y: 0 };
    const rect = imgRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    const y = Math.max(0, Math.min(e.clientY - rect.top, rect.height));
    return { x, y };
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const coords = getRelativeCoords(e);
    setStartPos(coords);
    setSelection({ x: coords.x, y: coords.y, w: 0, h: 0 });
    setIsDragging(true);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const current = getRelativeCoords(e);
    
    setSelection({
      x: Math.min(startPos.x, current.x),
      y: Math.min(startPos.y, current.y),
      w: Math.abs(current.x - startPos.x),
      h: Math.abs(current.y - startPos.y)
    });
  };

  const handleMouseUp = () => setIsDragging(false);

  const performCrop = () => {
    if (!imgRef.current || !selection || selection.w < 5 || selection.h < 5) return;
    
    const canvas = document.createElement('canvas');
    const scaleX = imgRef.current.naturalWidth / imgRef.current.width;
    const scaleY = imgRef.current.naturalHeight / imgRef.current.height;

    canvas.width = selection.w * scaleX;
    canvas.height = selection.h * scaleY;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(
      imgRef.current,
      selection.x * scaleX,
      selection.y * scaleY,
      selection.w * scaleX,
      selection.h * scaleY,
      0, 0, canvas.width, canvas.height
    );

    onCrop(canvas.toDataURL());
  };

  return (
    <div 
      ref={containerRef}
      className="w-full h-full relative flex items-center justify-center bg-gray-950 select-none overflow-hidden"
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      <img 
        ref={imgRef}
        src={src} 
        alt="Crop Target" 
        className="max-w-full max-h-full object-contain pointer-events-none"
        draggable={false}
      />
      
      {/* Overlay for events */}
      <div 
        className="absolute inset-0 cursor-crosshair z-10"
        onMouseDown={handleMouseDown}
      />

      {/* Selection Box */}
      {selection && selection.w > 0 && (
         <div 
           className="absolute border-2 border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.6)] pointer-events-none z-20"
           style={{
             left: imgRef.current?.offsetLeft! + selection.x,
             top: imgRef.current?.offsetTop! + selection.y,
             width: selection.w,
             height: selection.h
           }}
         >
           <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-30">
             <div className="border-r border-white"></div><div className="border-r border-white"></div><div></div>
             <div className="border-r border-white border-t border-b"></div><div className="border-r border-white border-t border-b"></div><div className="border-t border-b border-white"></div>
             <div className="border-r border-white"></div><div className="border-r border-white"></div><div></div>
           </div>
         </div>
      )}

      {/* Controls */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-3 z-30">
        <button 
          onClick={onCancel}
          className="flex items-center gap-2 px-4 py-2 bg-gray-800 text-white rounded-lg shadow-lg hover:bg-gray-700 transition-colors font-medium border border-gray-700"
        >
          <X size={16} /> Cancel
        </button>
        <button 
          onClick={performCrop}
          disabled={!selection || selection.w < 10}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg shadow-lg hover:bg-blue-500 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Check size={16} /> Apply Crop
        </button>
      </div>
    </div>
  );
};

interface TextOverlayEditorProps {
  src: string;
  onSave: (newImage: string) => void;
  onCancel: () => void;
}

const TextOverlayEditor: React.FC<TextOverlayEditorProps> = ({ src, onSave, onCancel }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  
  const [text, setText] = useState('Double click to edit');
  const [config, setConfig] = useState({
    x: 50, // percentage
    y: 50, // percentage
    fontSize: 24, // visual size
    color: '#ffffff',
    fontFamily: 'Arial',
  });
  const [isDragging, setIsDragging] = useState(false);

  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging || !imgRef.current) return;
    
    const rect = imgRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    
    setConfig(prev => ({
      ...prev,
      x: Math.max(0, Math.min(100, x)),
      y: Math.max(0, Math.min(100, y))
    }));
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    setIsDragging(false);
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const performSave = () => {
    if (!imgRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = imgRef.current.naturalWidth;
    canvas.height = imgRef.current.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Draw Image
    ctx.drawImage(imgRef.current, 0, 0);

    // Calculate scale factor from displayed image to natural image
    const scale = canvas.width / imgRef.current.width;

    // Configure Text
    const fontSize = config.fontSize * scale;
    ctx.font = `${fontSize}px ${config.fontFamily}`;
    ctx.fillStyle = config.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Calculate position
    const x = canvas.width * (config.x / 100);
    const y = canvas.height * (config.y / 100);

    // Draw Text
    ctx.fillText(text, x, y);

    onSave(canvas.toDataURL());
  };

  return (
    <div className="w-full h-full relative flex flex-col items-center bg-gray-950 overflow-hidden">
      
      {/* Canvas Area */}
      <div 
        ref={containerRef}
        className="flex-1 w-full relative flex items-center justify-center overflow-hidden p-4 select-none touch-none"
        onMouseMove={(e: any) => isDragging && handlePointerMove(e)}
        onMouseUp={(e: any) => isDragging && handlePointerUp(e)}
      >
        <div className="relative inline-block">
          <img 
            ref={imgRef}
            src={src} 
            alt="Text Target" 
            className="max-w-full max-h-[70vh] object-contain pointer-events-none"
            draggable={false}
          />
          
          {/* Text Overlay Element */}
          <div
            className="absolute cursor-move whitespace-nowrap select-none border border-transparent hover:border-dashed hover:border-white/50 px-2 py-1"
            style={{
              left: `${config.x}%`,
              top: `${config.y}%`,
              transform: 'translate(-50%, -50%)',
              color: config.color,
              fontFamily: config.fontFamily,
              fontSize: `${config.fontSize}px`,
              textShadow: '0 2px 4px rgba(0,0,0,0.5)'
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
          >
            {text}
          </div>
        </div>
      </div>

      {/* Editor Controls */}
      <div className="w-full bg-gray-900 border-t border-gray-800 p-4 shrink-0 z-20">
         <div className="max-w-4xl mx-auto flex flex-col gap-4">
           
           <div className="flex flex-wrap gap-4 items-center justify-center">
             <input
               type="text"
               value={text}
               onChange={(e) => setText(e.target.value)}
               className="bg-gray-800 border border-gray-700 text-white px-3 py-2 rounded-lg focus:border-blue-500 outline-none w-64"
               placeholder="Enter text..."
             />
             
             <div className="flex items-center gap-2 bg-gray-800 border border-gray-700 rounded-lg px-2">
                <Type size={16} className="text-gray-400" />
                <select 
                  value={config.fontFamily}
                  onChange={(e) => setConfig({...config, fontFamily: e.target.value})}
                  className="bg-transparent text-white text-sm py-2 outline-none cursor-pointer"
                >
                  {FONTS.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
             </div>

             <div className="flex items-center gap-2 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2">
               <span className="text-xs text-gray-400">Size</span>
               <input 
                 type="range" 
                 min="10" 
                 max="200" 
                 value={config.fontSize} 
                 onChange={(e) => setConfig({...config, fontSize: parseInt(e.target.value)})}
                 className="w-24 accent-blue-500 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer"
               />
               <span className="text-xs text-gray-300 w-6">{config.fontSize}</span>
             </div>

             <div className="flex items-center gap-2 bg-gray-800 border border-gray-700 rounded-lg px-2 py-1.5">
               <Palette size={16} className="text-gray-400" />
               <input 
                 type="color" 
                 value={config.color}
                 onChange={(e) => setConfig({...config, color: e.target.value})}
                 className="w-8 h-6 bg-transparent border-none cursor-pointer"
               />
             </div>
           </div>

           <div className="flex justify-center gap-3 pt-2 border-t border-gray-800/50">
              <button 
                onClick={onCancel}
                className="flex items-center gap-2 px-6 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-700 transition-colors font-medium border border-gray-700"
              >
                <X size={16} /> Cancel
              </button>
              <button 
                onClick={performSave}
                className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-500 transition-colors font-medium shadow-lg shadow-blue-900/20"
              >
                <Check size={16} /> Apply Text
              </button>
           </div>
         </div>
      </div>
    </div>
  );
};


interface HistoryItem {
  id: string;
  image: string; // base64
  prompt: string;
  timestamp: number;
}

const ImageEditView: React.FC = () => {
  const [sourceImage, setSourceImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [pendingRestore, setPendingRestore] = useState<HistoryItem | null>(null);
  const [isZoomLocked, setIsZoomLocked] = useState(false);
  const [isCropping, setIsCropping] = useState(false);
  const [isAddingText, setIsAddingText] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setSourceImage(result);
        setResultImage(null);
        // Reset history with the new original image
        setHistory([{
          id: Date.now().toString(),
          image: result,
          prompt: 'Original',
          timestamp: Date.now()
        }]);
      };
      reader.readAsDataURL(file);
    }
  };

  const applyPreset = (presetValue: string) => {
    setPrompt(prev => {
      const current = prev.trim();
      if (!current) return presetValue;
      if (current.includes(presetValue)) return prev;
      return `${current}, ${presetValue}`;
    });
  };

  const handleEdit = async (promptOverride?: string) => {
    const promptToUse = typeof promptOverride === 'string' ? promptOverride : prompt;
    if (!sourceImage || !promptToUse) return;
    
    // Extract base64 content
    const base64Data = sourceImage.split(',')[1];
    
    setIsLoading(true);
    try {
      const edited = await editImage(base64Data, promptToUse);
      setResultImage(edited);
      
      // Add to history
      setHistory(prev => [...prev, {
        id: Date.now().toString(),
        image: edited,
        prompt: promptToUse,
        timestamp: Date.now()
      }]);
    } catch (e) {
      console.error(e);
      alert('Failed to edit image');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveBackground = () => {
    const bgPrompt = "Remove the background, isolate the subject on a white background";
    setPrompt(bgPrompt);
    handleEdit(bgPrompt);
  };

  const handleCropSave = (croppedBase64: string) => {
    setSourceImage(croppedBase64);
    setResultImage(null); // Clear result as source changed
    // Add to history
    setHistory(prev => [...prev, {
        id: Date.now().toString(),
        image: croppedBase64,
        prompt: 'Cropped',
        timestamp: Date.now()
    }]);
    setIsCropping(false);
  };

  const handleTextSave = (newImage: string) => {
    setSourceImage(newImage);
    setResultImage(null);
    setHistory(prev => [...prev, {
        id: Date.now().toString(),
        image: newImage,
        prompt: 'Added Text',
        timestamp: Date.now()
    }]);
    setIsAddingText(false);
  };

  const requestRestore = (item: HistoryItem) => {
    if (isCropping || isAddingText) return;
    setPendingRestore(item);
  };

  const confirmRestore = () => {
    if (pendingRestore) {
      setSourceImage(pendingRestore.image);
      setResultImage(null);
      setPrompt(''); 
      setPendingRestore(null);
    }
  };

  const isEditingToolActive = isCropping || isAddingText;

  return (
    <div className="h-full flex bg-gray-950 relative">
      {/* Main Workspace */}
      <div className="flex-1 flex flex-col p-6 overflow-y-auto min-w-0">
        <div className="flex items-center justify-between mb-8 shrink-0">
          <div>
             <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <Wand2 className="text-blue-500" />
              Magic Editor
             </h2>
             <p className="text-gray-400 text-sm mt-1">Modify images with natural language using Gemini 2.5 Flash</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsZoomLocked(!isZoomLocked)}
              disabled={isEditingToolActive}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border ${
                isZoomLocked 
                  ? 'bg-amber-500/10 border-amber-500 text-amber-500' 
                  : 'bg-gray-800 border-gray-700 text-gray-400 hover:text-white hover:bg-gray-700 disabled:opacity-50'
              }`}
            >
              {isZoomLocked ? <Lock size={16} /> : <Unlock size={16} />}
              {isZoomLocked ? 'Zoom Locked' : 'Lock Zoom'}
            </button>
          </div>
        </div>

        <div className="flex-1 flex flex-col xl:flex-row gap-8 min-h-[500px]">
          {/* Input Section */}
          <div className="flex-1 flex flex-col gap-4 min-w-0">
            <div 
              className={`flex-1 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center transition-colors relative min-h-[300px] bg-gray-900/50 overflow-hidden ${sourceImage && !isEditingToolActive ? 'border-blue-500/50' : 'border-gray-800 hover:border-gray-600 cursor-pointer'}`}
              onClick={() => !sourceImage && !isEditingToolActive && fileInputRef.current?.click()}
            >
               <input 
                 type="file" 
                 ref={fileInputRef} 
                 className="hidden" 
                 accept="image/*" 
                 onChange={handleFileUpload} 
               />
               
               {sourceImage ? (
                 isCropping ? (
                   <ImageCropper 
                      src={sourceImage} 
                      onCrop={handleCropSave} 
                      onCancel={() => setIsCropping(false)} 
                   />
                 ) : isAddingText ? (
                    <TextOverlayEditor
                      src={sourceImage}
                      onSave={handleTextSave}
                      onCancel={() => setIsAddingText(false)}
                    />
                 ) : (
                   <div className="w-full h-full relative">
                     <ZoomableImage src={sourceImage} alt="Source" locked={isZoomLocked} />
                     <div className="absolute top-4 left-4 flex gap-2 z-20">
                       <button 
                          onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                          className="px-3 py-1.5 bg-black/60 hover:bg-black/80 text-white text-xs font-medium rounded-lg backdrop-blur-md border border-white/10 transition-all flex items-center gap-2"
                       >
                         <Upload size={12} /> Replace
                       </button>
                       <div className="px-3 py-1.5 bg-blue-500/80 text-white text-xs font-bold rounded-lg backdrop-blur-md border border-white/10 shadow-lg">
                         SOURCE
                       </div>
                     </div>
                   </div>
                 )
               ) : (
                 <div className="text-center p-6">
                   <Upload className="mx-auto text-gray-500 mb-2" size={32} />
                   <p className="text-gray-400 font-medium">Click to upload source image</p>
                 </div>
               )}
            </div>

            <div className="bg-gray-900 p-4 rounded-xl border border-gray-800 shrink-0 shadow-lg">
              <label className="text-sm text-gray-400 font-medium mb-2 block">Editing Instruction</label>
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder='e.g., "Add a retro filter", "Remove the person"'
                  className="flex-1 bg-gray-800 text-white px-4 py-3 rounded-lg border border-gray-700 focus:border-blue-500 focus:outline-none placeholder-gray-500 disabled:opacity-50"
                  disabled={isEditingToolActive}
                />
                <button
                  onClick={() => handleEdit()}
                  disabled={!sourceImage || !prompt || isLoading || isEditingToolActive}
                  className="bg-blue-600 hover:bg-blue-500 text-white px-6 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-lg shadow-blue-900/20"
                >
                  {isLoading ? <Loader2 className="animate-spin" /> : 'Edit'}
                </button>
                <div className="w-px bg-gray-700 mx-1"></div>
                <button
                  onClick={handleRemoveBackground}
                  disabled={!sourceImage || isLoading || isEditingToolActive}
                  className="bg-gray-800 hover:bg-gray-700 text-gray-200 px-3 rounded-lg border border-gray-700 transition-colors disabled:opacity-50 flex items-center justify-center"
                  title="Remove Background"
                >
                  <Eraser size={20} />
                </button>
                <button
                  onClick={() => setIsCropping(true)}
                  disabled={!sourceImage || isLoading || isEditingToolActive}
                  className={`bg-gray-800 hover:bg-gray-700 text-gray-200 px-3 rounded-lg border border-gray-700 transition-colors disabled:opacity-50 flex items-center justify-center ${isCropping ? 'bg-blue-900/50 border-blue-500' : ''}`}
                  title="Crop Image"
                >
                  <Crop size={20} />
                </button>
                <button
                  onClick={() => setIsAddingText(true)}
                  disabled={!sourceImage || isLoading || isEditingToolActive}
                  className={`bg-gray-800 hover:bg-gray-700 text-gray-200 px-3 rounded-lg border border-gray-700 transition-colors disabled:opacity-50 flex items-center justify-center ${isAddingText ? 'bg-blue-900/50 border-blue-500' : ''}`}
                  title="Add Text"
                >
                  <Type size={20} />
                </button>
              </div>

              {/* Style Presets */}
              <div className="flex flex-wrap gap-2">
                <div className="w-full flex items-center gap-2 mb-1">
                   <Wand2 size={12} className="text-blue-400" />
                   <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Quick Styles</span>
                </div>
                {EDIT_STYLE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    onClick={() => applyPreset(preset.value)}
                    disabled={isEditingToolActive}
                    className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-gray-700 bg-gray-800/50 text-gray-400 hover:bg-blue-900/30 hover:text-blue-300 hover:border-blue-500/50 transition-all disabled:opacity-50"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Divider (Desktop) */}
          <div className="hidden xl:flex items-center justify-center">
             <ArrowRight className="text-gray-700" size={32} />
          </div>

          {/* Output Section */}
          <div className="flex-1 bg-gray-900/30 rounded-2xl border border-gray-800 flex items-center justify-center relative min-h-[300px] overflow-hidden min-w-0">
            {resultImage ? (
              <div className="w-full h-full relative">
                <ZoomableImage src={resultImage} alt="Edited Result" locked={isZoomLocked} />
                <div className="absolute top-4 right-4 flex gap-2 z-20">
                  <div className="px-3 py-1.5 bg-green-500/80 text-white text-xs font-bold rounded-lg backdrop-blur-md border border-white/10 shadow-lg">
                       RESULT
                  </div>
                  <a 
                    href={resultImage} 
                    download="edited-gemini.png"
                    className="bg-black/60 text-white p-2 rounded-lg hover:bg-black/80 transition-opacity backdrop-blur-md border border-white/10"
                    title="Download"
                  >
                    <Download size={16} />
                  </a>
                </div>
              </div>
            ) : (
              <div className="text-gray-600 text-center p-6">
                 <Wand2 className="mx-auto mb-3 opacity-20" size={48} />
                 <p>Edited result will appear here</p>
                 <p className="text-xs text-gray-700 mt-2">Enter a prompt and click Edit to see magic</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* History Sidebar */}
      <div className="w-72 bg-gray-900 border-l border-gray-800 flex flex-col shrink-0">
        <div className="p-4 border-b border-gray-800 flex items-center gap-2 text-white font-medium">
          <History size={18} className="text-blue-400" />
          Edit History
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {history.length === 0 ? (
            <div className="text-center text-gray-600 py-8 text-sm">
              <Clock size={24} className="mx-auto mb-2 opacity-50" />
              No history yet. Upload an image to start.
            </div>
          ) : (
            history.map((item, idx) => (
              <div 
                key={item.id} 
                onClick={() => requestRestore(item)}
                className={`group relative p-2 rounded-xl border transition-all cursor-pointer hover:border-blue-500/50 hover:bg-gray-800 ${
                  sourceImage === item.image ? 'border-blue-500 bg-blue-500/10' : 'border-gray-800 bg-gray-900'
                }`}
              >
                <div className="flex gap-3">
                  <div className="w-16 h-16 shrink-0 bg-gray-950 rounded-lg overflow-hidden border border-gray-800">
                    <img src={item.image} alt="History thumbnail" className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-center">
                    <p className="text-xs font-medium text-white truncate mb-1">
                      {item.prompt === 'Original' ? 'Original Image' : item.prompt}
                    </p>
                    <p className="text-[10px] text-gray-500 font-mono">
                      {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
                
                {/* Hover Action Indicator */}
                <div className="absolute inset-0 bg-blue-500/5 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl flex items-center justify-center pointer-events-none">
                  <div className="bg-blue-600 text-white text-[10px] px-2 py-1 rounded-full shadow-lg font-bold flex items-center gap-1 transform translate-x-2 group-hover:translate-x-0 transition-transform">
                    Use as Source <ChevronRight size={10} />
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Confirmation Modal */}
      {pendingRestore && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
           <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 max-w-md w-full shadow-2xl scale-100 animate-in zoom-in-95 duration-200">
             <div className="flex items-start gap-4">
               <div className="p-3 bg-amber-500/10 rounded-full shrink-0">
                 <AlertTriangle className="text-amber-500" size={24} />
               </div>
               <div className="flex-1">
                 <h3 className="text-lg font-bold text-white mb-2">Use this version as source?</h3>
                 <p className="text-gray-400 text-sm leading-relaxed mb-4">
                   This will replace your current source image with this version from history. 
                   <br/><br/>
                   <span className="text-xs bg-gray-800 px-2 py-1 rounded text-gray-300 border border-gray-700 block w-fit max-w-full truncate">
                     Prompt: {pendingRestore.prompt === 'Original' ? 'Original Upload' : pendingRestore.prompt}
                   </span>
                 </p>
                 
                 <div className="flex justify-end gap-3 mt-6">
                   <button 
                     onClick={() => setPendingRestore(null)}
                     className="px-4 py-2 rounded-lg text-sm font-medium text-gray-300 hover:text-white hover:bg-gray-800 transition-colors"
                   >
                     Cancel
                   </button>
                   <button 
                     onClick={confirmRestore}
                     className="px-4 py-2 rounded-lg text-sm font-medium bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-900/20 transition-all"
                   >
                     Confirm Change
                   </button>
                 </div>
               </div>
             </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default ImageEditView;
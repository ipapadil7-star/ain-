import React, { useEffect, useRef, useState } from 'react';
import { createLiveSession } from '../services/geminiService';
import { createPcmBlob, decodeAudioData, base64ToUint8Array } from '../utils/audioUtils';
import { Mic, MicOff, Radio, Activity } from 'lucide-react';

const LiveView: React.FC = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [status, setStatus] = useState('Disconnected');
  
  // Refs for audio processing
  const audioContextRef = useRef<AudioContext | null>(null);
  const inputContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  
  // Audio Playback Queue
  const nextStartTimeRef = useRef<number>(0);
  
  // Session handling
  // We need to store the resolver for the session promise so we can use it inside the audio callback
  // without re-creating the callback function constantly
  const sessionResolveRef = useRef<((value: any) => void) | null>(null);
  const sessionPromiseRef = useRef<Promise<any> | null>(null);

  useEffect(() => {
    // Initialize session promise
    sessionPromiseRef.current = new Promise((resolve) => {
      sessionResolveRef.current = resolve;
    });

    return () => {
      stopSession();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startSession = async () => {
    try {
      setStatus('Initializing Audio...');
      
      // 1. Setup Input Audio
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      
      inputContextRef.current = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
      const inputCtx = inputContextRef.current;
      
      sourceRef.current = inputCtx.createMediaStreamSource(stream);
      processorRef.current = inputCtx.createScriptProcessor(4096, 1, 1);
      
      // 2. Setup Output Audio
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 24000 });
      nextStartTimeRef.current = 0;

      // 3. Connect to Gemini Live
      setStatus('Connecting to Gemini...');
      
      const session = await createLiveSession(
        // onOpen
        () => {
          setStatus('Live');
          setIsConnected(true);
          
          // Start streaming audio
          if (!sourceRef.current || !processorRef.current || !inputContextRef.current) return;
          
          processorRef.current.onaudioprocess = (e) => {
            if (isMuted) return; // Simple mute implementation
            
            const inputData = e.inputBuffer.getChannelData(0);
            const pcmBlob = createPcmBlob(inputData);
            
            sessionPromiseRef.current?.then(sess => {
              sess.sendRealtimeInput({ media: pcmBlob });
            });
          };
          
          sourceRef.current.connect(processorRef.current);
          processorRef.current.connect(inputContextRef.current.destination);
        },
        // onMessage
        async (message: any) => {
          const audioCtx = audioContextRef.current;
          if (!audioCtx) return;

          // Handle Audio
          const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
          if (base64Audio) {
            try {
              const audioData = base64ToUint8Array(base64Audio);
              const audioBuffer = await decodeAudioData(audioData, audioCtx, 24000, 1);
              
              const source = audioCtx.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(audioCtx.destination);
              
              const now = audioCtx.currentTime;
              // Ensure we schedule after the previous chunk, or now if queue is empty/lagged
              const startTime = Math.max(nextStartTimeRef.current, now);
              
              source.start(startTime);
              nextStartTimeRef.current = startTime + audioBuffer.duration;
            } catch (err) {
              console.error("Audio decode error", err);
            }
          }

          // Handle Interruption
          if (message.serverContent?.interrupted) {
            // In a real app, track sources and stop them. 
            // For simplicity, we just reset the time cursor, 
            // though strictly we should cancel playing nodes.
            nextStartTimeRef.current = audioCtx.currentTime;
          }
        },
        // onError
        (e) => {
            console.error(e);
            setStatus('Error');
            setIsConnected(false);
        },
        // onClose
        () => {
            setStatus('Disconnected');
            setIsConnected(false);
        }
      );

      // Resolve the session promise so the audio processor can use it
      if (sessionResolveRef.current) {
        sessionResolveRef.current(session);
      }

    } catch (err) {
      console.error(err);
      setStatus('Failed to Start');
    }
  };

  const stopSession = () => {
    // Clean up audio nodes
    streamRef.current?.getTracks().forEach(track => track.stop());
    processorRef.current?.disconnect();
    sourceRef.current?.disconnect();
    inputContextRef.current?.close();
    audioContextRef.current?.close();
    
    // Reset state
    setIsConnected(false);
    setStatus('Disconnected');
    
    // Reset Promise for next time (Create a new unresolved one)
    sessionPromiseRef.current = new Promise((resolve) => {
      sessionResolveRef.current = resolve;
    });
  };

  const toggleMute = () => {
    setIsMuted(!isMuted);
  };

  return (
    <div className="h-full flex items-center justify-center bg-gray-950 relative overflow-hidden">
      {/* Background Ambience */}
      <div className={`absolute inset-0 transition-opacity duration-1000 ${isConnected ? 'opacity-100' : 'opacity-0'}`}>
         <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-blue-500/20 rounded-full blur-[100px] animate-pulse"></div>
         <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-purple-500/20 rounded-full blur-[80px] animate-pulse delay-75"></div>
      </div>

      <div className="relative z-10 flex flex-col items-center gap-8">
        {/* Status Indicator */}
        <div className={`flex items-center gap-2 px-4 py-2 rounded-full border ${
          isConnected ? 'bg-green-500/10 border-green-500 text-green-500' : 'bg-gray-800 border-gray-700 text-gray-400'
        }`}>
          <Radio size={16} className={isConnected ? "animate-pulse" : ""} />
          <span className="text-sm font-medium uppercase tracking-wide">{status}</span>
        </div>

        {/* Main Visualizer / Button */}
        <button
          onClick={isConnected ? stopSession : startSession}
          className={`w-32 h-32 rounded-full flex items-center justify-center transition-all duration-300 shadow-2xl ${
            isConnected 
              ? 'bg-red-500 hover:bg-red-600 shadow-red-900/50 scale-100' 
              : 'bg-blue-600 hover:bg-blue-500 shadow-blue-900/50 hover:scale-105'
          }`}
        >
          {isConnected ? (
             <div className="w-12 h-12 bg-white rounded-sm" /> // Stop Icon look
          ) : (
             <Mic size={48} className="text-white" />
          )}
        </button>

        {/* Controls */}
        {isConnected && (
          <div className="flex gap-4">
             <button 
               onClick={toggleMute}
               className={`p-4 rounded-full bg-gray-900 border border-gray-700 transition-colors ${isMuted ? 'text-red-500 border-red-500/50' : 'text-gray-300 hover:text-white'}`}
             >
               {isMuted ? <MicOff /> : <Mic />}
             </button>
             <div className="flex items-center gap-2 text-gray-500 text-sm bg-gray-900/50 px-4 py-2 rounded-lg border border-gray-800">
               <Activity size={16} />
               <span>Gemini Live Audio</span>
             </div>
          </div>
        )}
        
        {!isConnected && (
          <p className="text-gray-500 max-w-xs text-center">
            Connect to have a real-time, natural conversation with Gemini 2.5.
          </p>
        )}
      </div>
    </div>
  );
};

export default LiveView;
'use client';
import { useState, useEffect } from 'react';

interface VoiceMCPProps {
  onExecuteCommand: (action: string, data?: any) => void;
}

export default function VoiceMCPController({ onExecuteCommand }: VoiceMCPProps) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [mcpProcessing, setMcpProcessing] = useState(false);

  // Web Speech API Initialization
  const startListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      alert('Speech Recognition is not supported in this browser. Please use Chrome.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US'; // Hindi / Hinglish ke liye 'hi-IN' bhi set kar sakte ho
    recognition.interimResults = false;

    recognition.onstart = () => {
      setIsListening(true);
      setTranscript('Listening...');
    };

    recognition.onresult = async (event: any) => {
      const voiceText = event.results[0][0].transcript;
      setTranscript(voiceText);
      setIsListening(false);
      
      // Process voice text through Universal MCP Engine
      await processVoiceWithMCP(voiceText);
    };

    recognition.onerror = () => {
      setIsListening(false);
      setTranscript('Speech recognition failed. Try again.');
    };

    recognition.start();
  };

  const processVoiceWithMCP = async (commandText: string) => {
    setMcpProcessing(true);
    try {
      const res = await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contextType: 'voice_command',
          payload: { query: commandText }
        })
      });
      const data = await res.json();

      // Simple Client-side Intent Fallback / Action Dispatcher
      const textLower = commandText.toLowerCase();
      if (textLower.includes('setting') || textLower.includes('settings')) {
        onExecuteCommand('navigate', 'settings');
      } else if (textLower.includes('skill') || textLower.includes('skills')) {
        onExecuteCommand('navigate', 'skills');
      } else if (textLower.includes('book') || textLower.includes('books')) {
        onExecuteCommand('navigate', 'books');
      } else if (textLower.includes('paper') || textLower.includes('question')) {
        onExecuteCommand('navigate', 'learn');
      } else if (textLower.includes('admin') || textLower.includes('principal')) {
        onExecuteCommand('navigate', 'admin');
      } else {
        onExecuteCommand('voice_custom', commandText);
      }
    } catch (err) {
      console.error('MCP Voice Sync Error:', err);
    } finally {
      setMcpProcessing(false);
    }
  };

  return (
    <div className="fixed bottom-24 right-6 z-50 flex items-center gap-3 font-mono">
      {transcript && (
        <div className="px-4 py-2 bg-slate-900/90 border border-cyan-500/40 rounded-2xl text-xs text-cyan-300 shadow-xl backdrop-blur-md animate-fadeIn">
          {mcpProcessing ? '🤖 Universal MCP Processing...' : `🎙️ "${transcript}"`}
        </div>
      )}

      <button
        onClick={startListening}
        className={`p-4 rounded-full border shadow-2xl transition-all cursor-pointer flex items-center justify-center ${
          isListening 
            ? 'bg-rose-500/20 border-rose-500 text-rose-400 animate-pulse scale-110 shadow-[0_0_25px_rgba(244,63,94,0.6)]' 
            : 'bg-cyan-500/20 border-cyan-500/50 text-cyan-400 hover:bg-cyan-500/30 shadow-[0_0_20px_rgba(34,211,238,0.4)]'
        }`}
        title="Voice MCP Assistant"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path>
        </svg>
      </button>
    </div>
  );
}
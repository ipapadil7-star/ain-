import React, { useState, useEffect, useRef } from 'react';
import { generateWebCode } from '../services/geminiService';
import { Code, Play, Layout as LayoutIcon, FileCode, Copy, Check, Loader2, Sparkles, Download, RefreshCw } from 'lucide-react';

// Custom Simple Code Editor Component
interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: 'html' | 'css' | 'javascript';
}

const CodeEditor: React.FC<CodeEditorProps> = ({ value, onChange, language }) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLPreElement>(null);

  // Sync scroll between textarea and pre
  const handleScroll = () => {
    if (textareaRef.current && preRef.current) {
      preRef.current.scrollTop = textareaRef.current.scrollTop;
      preRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  };

  // Basic Autocompletion and Indentation Logic
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const textarea = e.currentTarget;
    const { selectionStart, selectionEnd } = textarea;

    const pairs: Record<string, string> = {
      '(': ')',
      '{': '}',
      '[': ']',
      '"': '"',
      "'": "'",
      '<': '>'
    };

    // Pair completion
    if (pairs[e.key]) {
      e.preventDefault();
      const prefix = value.substring(0, selectionStart);
      const suffix = value.substring(selectionEnd);
      const newValue = prefix + e.key + pairs[e.key] + suffix;
      
      onChange(newValue);
      
      // Move cursor inside
      requestAnimationFrame(() => {
        textarea.selectionStart = selectionStart + 1;
        textarea.selectionEnd = selectionStart + 1;
      });
      return;
    }

    // Indent on Tab
    if (e.key === 'Tab') {
      e.preventDefault();
      const prefix = value.substring(0, selectionStart);
      const suffix = value.substring(selectionEnd);
      const newValue = prefix + '  ' + suffix; // 2 spaces
      onChange(newValue);
      requestAnimationFrame(() => {
        textarea.selectionStart = selectionStart + 2;
        textarea.selectionEnd = selectionStart + 2;
      });
      return;
    }

    // Smart Enter (Indent)
    if (e.key === 'Enter') {
      const currentLine = value.substring(0, selectionStart).split('\n').pop() || '';
      // Calculate current indentation
      const match = currentLine.match(/^\s*/);
      const currentIndent = match ? match[0] : '';
      
      // Check if we are inside braces
      const charBefore = value[selectionStart - 1];
      const charAfter = value[selectionEnd];
      
      if (charBefore === '{' && charAfter === '}') {
        e.preventDefault();
        const prefix = value.substring(0, selectionStart);
        const suffix = value.substring(selectionEnd);
        // Indent + Newline + Indent back
        const extraIndent = '  ';
        const newValue = prefix + '\n' + currentIndent + extraIndent + '\n' + currentIndent + suffix;
        
        onChange(newValue);
        requestAnimationFrame(() => {
          const cursorPosition = selectionStart + 1 + currentIndent.length + extraIndent.length;
          textarea.selectionStart = cursorPosition;
          textarea.selectionEnd = cursorPosition;
        });
        return;
      }

      // Normal Indent maintain
      e.preventDefault();
      const prefix = value.substring(0, selectionStart);
      const suffix = value.substring(selectionEnd);
      const newValue = prefix + '\n' + currentIndent + suffix;
      onChange(newValue);
      requestAnimationFrame(() => {
        textarea.selectionStart = selectionStart + 1 + currentIndent.length;
        textarea.selectionEnd = selectionStart + 1 + currentIndent.length;
      });
      return;
    }
  };

  // Syntax Highlighting
  const highlightedCode = React.useMemo(() => {
    if (window.Prism) {
      const grammar = window.Prism.languages[language === 'html' ? 'markup' : language] || window.Prism.languages.markup;
      return window.Prism.highlight(value || '', grammar, language === 'html' ? 'markup' : language);
    }
    return value
       .replace(/&/g, "&amp;")
       .replace(/</g, "&lt;")
       .replace(/>/g, "&gt;")
       .replace(/"/g, "&quot;")
       .replace(/'/g, "&#039;");
  }, [value, language]);

  return (
    <div className="relative w-full h-full bg-[#1d1f21] overflow-hidden code-editor-font group">
      {/* Highlighted Layer (Visual) */}
      <pre
        ref={preRef}
        className="absolute inset-0 m-0 p-4 pointer-events-none overflow-hidden whitespace-pre"
        aria-hidden="true"
      >
        <code
          className={`language-${language === 'html' ? 'markup' : language}`}
          dangerouslySetInnerHTML={{ __html: highlightedCode + '<br />' }} // Add br to ensure last empty line renders
        />
      </pre>

      {/* Editable Layer (Interaction) */}
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onScroll={handleScroll}
        onKeyDown={handleKeyDown}
        className="absolute inset-0 w-full h-full m-0 p-4 bg-transparent text-transparent caret-white resize-none border-0 outline-none whitespace-pre overflow-auto z-10"
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
      />
    </div>
  );
};

const CodeBuilderView: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  // Editable State
  const [html, setHtml] = useState('');
  const [css, setCss] = useState('');
  const [js, setJs] = useState('');

  const [activeTab, setActiveTab] = useState<'preview' | 'html' | 'css' | 'js'>('preview');
  const [copied, setCopied] = useState(false);
  const [key, setKey] = useState(0); // To force refresh iframe

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsLoading(true);
    // Reset view to preview for immediate gratification when ready
    setActiveTab('preview'); 
    try {
      const result = await generateWebCode(prompt);
      setHtml(result.html);
      setCss(result.css);
      setJs(result.javascript);
      setKey(prev => prev + 1);
    } catch (e) {
      console.error(e);
      alert('Failed to generate code.');
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!html && !css && !js) return;

    const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Gemini Web Studio Project</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css" rel="stylesheet">
    <style>
        /* Generated CSS */
        ${css}
    </style>
</head>
<body class="bg-gray-100 min-h-screen">
    ${html}

    <script>
        /* Generated JavaScript */
        ${js}
    </script>
</body>
</html>`;

    const blob = new Blob([fullHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `web-studio-${Date.now()}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Construct the full HTML document for the iframe
  const srcDoc = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <script src="https://cdn.tailwindcss.com"></script>
        <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css" rel="stylesheet">
        <style>
          /* User Generated CSS */
          ${css}
        </style>
      </head>
      <body class="bg-gray-100 min-h-screen">
        ${html}
        <script>
          /* User Generated JS */
          try {
            ${js}
          } catch(e) { console.error(e); }
        </script>
      </body>
    </html>
  `;

  const getCodeContent = () => {
    switch (activeTab) {
      case 'html': return html;
      case 'css': return css;
      case 'js': return js;
      default: return '';
    }
  };

  const hasContent = html || css || js;

  return (
    <div className="h-full flex flex-col lg:flex-row bg-gray-950">
      {/* Input / Control Panel */}
      <div className="w-full lg:w-[400px] p-6 border-b lg:border-b-0 lg:border-r border-gray-800 flex flex-col bg-gray-900/30">
        <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
          <Code className="text-blue-500" />
          Web Studio
        </h2>
        
        <div className="space-y-4 mb-6">
          <label className="block text-sm font-medium text-gray-400">Describe your web component</label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g., Create a responsive pricing table with 3 plans, using glassmorphism style."
            className="w-full h-40 bg-gray-800 text-white rounded-xl p-4 border border-gray-700 focus:border-blue-500 focus:outline-none resize-none"
          />
          <button
            onClick={handleGenerate}
            disabled={!prompt.trim() || isLoading}
            className="w-full py-3 rounded-xl text-white font-semibold shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 shadow-blue-900/20 hover:shadow-blue-900/40"
          >
            {isLoading ? <Loader2 className="animate-spin" /> : <Sparkles size={18} />}
            Generate Code
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
             <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl">
               <h3 className="text-sm font-semibold text-gray-300 mb-2">Capabilities</h3>
               <ul className="text-xs text-gray-500 space-y-2 list-disc pl-4">
                 <li>Generates HTML5, CSS3, and JavaScript.</li>
                 <li>Includes Tailwind CSS by default.</li>
                 <li>Syntax Highlighting & Autocomplete.</li>
                 <li>Live preview in a secure sandbox.</li>
               </ul>
             </div>
        </div>
      </div>

      {/* Main Preview/Code Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-gray-950">
        {/* Toolbar */}
        <div className="h-14 border-b border-gray-800 flex items-center px-4 justify-between bg-gray-900/50 backdrop-blur">
          <div className="flex bg-gray-800 rounded-lg p-1">
            <button
              onClick={() => setActiveTab('preview')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                activeTab === 'preview' ? 'bg-blue-600 text-white shadow-sm' : 'text-gray-400 hover:text-white'
              }`}
            >
              <LayoutIcon size={14} /> Preview
            </button>
            <div className="w-px bg-gray-700 mx-1 my-1"></div>
            <button
              onClick={() => setActiveTab('html')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                activeTab === 'html' ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              <FileCode size={14} /> HTML
            </button>
            <button
              onClick={() => setActiveTab('css')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                activeTab === 'css' ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              <FileCode size={14} /> CSS
            </button>
            <button
              onClick={() => setActiveTab('js')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                activeTab === 'js' ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              <FileCode size={14} /> JS
            </button>
          </div>

          <div className="flex items-center gap-3">
             {hasContent && activeTab === 'preview' && (
                <button
                  onClick={() => setKey(prev => prev + 1)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-md text-xs font-medium transition-colors border border-gray-700"
                  title="Reload Preview"
                >
                  <RefreshCw size={14} /> Refresh
                </button>
             )}

             {hasContent && (
               <button
                 onClick={handleDownload}
                 className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 hover:bg-green-500 text-white rounded-md text-xs font-medium transition-colors shadow-lg shadow-green-900/20"
                 title="Download as HTML file"
               >
                 <Download size={14} /> Download
               </button>
             )}

             {activeTab !== 'preview' && hasContent && (
               <button 
                 onClick={() => copyToClipboard(getCodeContent())}
                 className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition-colors"
               >
                 {copied ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
                 {copied ? 'Copied' : 'Copy'}
               </button>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 relative overflow-hidden bg-[#1e1e1e]">
          {hasContent || isLoading ? (
            activeTab === 'preview' ? (
              <iframe 
                key={key}
                srcDoc={srcDoc}
                title="Preview"
                className="w-full h-full bg-white border-none"
                sandbox="allow-scripts allow-modals"
              />
            ) : (
              <CodeEditor 
                value={activeTab === 'html' ? html : activeTab === 'css' ? css : js} 
                onChange={(val) => {
                    if (activeTab === 'html') setHtml(val);
                    else if (activeTab === 'css') setCss(val);
                    else if (activeTab === 'js') setJs(val);
                }}
                language={activeTab === 'js' ? 'javascript' : activeTab as any}
              />
            )
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-600">
               <div className="w-20 h-20 bg-gray-900 rounded-2xl flex items-center justify-center mb-4 border border-gray-800">
                 <Code size={40} className="text-gray-700" />
               </div>
               <p className="font-medium">Ready to build</p>
               <p className="text-sm mt-2 opacity-60 max-w-xs text-center">Enter a prompt to generate a functional website component.</p>
            </div>
          )}
          
          {isLoading && (
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
               <div className="bg-gray-900 border border-gray-700 p-6 rounded-2xl shadow-2xl flex flex-col items-center">
                 <Loader2 className="animate-spin text-blue-500 mb-3" size={32} />
                 <p className="text-white font-medium">Coding...</p>
               </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CodeBuilderView;
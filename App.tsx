import React, { useState } from 'react';
import Layout from './components/Layout';
import ChatView from './views/ChatView';
import ImageGenView from './views/ImageGenView';
import ImageEditView from './views/ImageEditView';
import LiveView from './views/LiveView';
import TTSView from './views/TTSView';
import CodeBuilderView from './views/CodeBuilderView';
import { AppMode } from './types';

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>(AppMode.CHAT);

  const renderView = () => {
    switch (mode) {
      case AppMode.CHAT: return <ChatView />;
      case AppMode.IMAGE_GEN: return <ImageGenView />;
      case AppMode.IMAGE_EDIT: return <ImageEditView />;
      case AppMode.LIVE: return <LiveView />;
      case AppMode.TTS: return <TTSView />;
      case AppMode.CODE_BUILDER: return <CodeBuilderView />;
      default: return <ChatView />;
    }
  };

  return (
    <Layout currentMode={mode} setMode={setMode}>
      {renderView()}
    </Layout>
  );
};

export default App;
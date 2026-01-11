import React from 'react';
import ReactDOM from 'react-dom/client';
import ChatWidget from './components/ChatWidget';
import './index.css';

// Create a mount point and render the widget
const init = (config = {}) => {
  const mountId = 'vet-chatbot-root';
  let mountPoint = document.getElementById(mountId);

  if (!mountPoint) {
    mountPoint = document.createElement('div');
    mountPoint.id = mountId;
    document.body.appendChild(mountPoint);
  }

  // Pass any config to the widget if needed
  const root = ReactDOM.createRoot(mountPoint);
  root.render(
    <React.StrictMode>
      <ChatWidget {...config} />
    </React.StrictMode>
  );
};

// Expose to window
window.VetChatbot = {
  init
};

// Auto-init if data-auto-init is present on the script tag (advanced usage)
// For now, user will call VetChatbot.init()

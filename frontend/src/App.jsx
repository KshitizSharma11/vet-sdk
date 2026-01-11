import { useState } from 'react'
import './App.css'
import ChatWidget from './components/ChatWidget'

function App() {
  return (
    <div className="app-container">
      <h1>Veterinary Clinic Demo Site</h1>
      <p>Welcome to our veterinary clinic. We are here to help your pets live their best lives.</p>
      <p>Click the chat bubble in the bottom right to talk to our AI assistant.</p>

      {/* The Chat Widget */}
      <ChatWidget />
    </div>
  )
}

export default App

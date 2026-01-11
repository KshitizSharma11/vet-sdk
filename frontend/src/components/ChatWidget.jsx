import React, { useState, useEffect, useRef } from 'react';
import './ChatWidget.css';
import { FaCommentDots, FaTimes, FaPaperPlane, FaPaw } from 'react-icons/fa';
import axios from 'axios';
import { getSessionId } from '../utils';

const ChatWidget = ({
    apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/chat',
    greeting
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const defaultGreeting = greeting || 'Hello! I am your AI Veterinary Assistant. How can I help you today?';
    const [messages, setMessages] = useState([
        { sender: 'bot', text: defaultGreeting }
    ]);
    const [inputText, setInputText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef(null);
    const sessionId = useRef(getSessionId());

    const toggleChat = () => setIsOpen(!isOpen);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isOpen]);

    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!inputText.trim()) return;

        const userMsg = { sender: 'user', text: inputText };
        setMessages((prev) => [...prev, userMsg]);
        setInputText('');
        setIsLoading(true);

        try {
            const response = await axios.post(apiUrl, {
                sessionId: sessionId.current,
                message: userMsg.text,
                context: {
                    pageUrl: window.location.href,
                    title: document.title
                }
            });

            const botMsg = { sender: 'bot', text: response.data.response };
            setMessages((prev) => [...prev, botMsg]);

        } catch (error) {
            console.error('Error sending message:', error);
            const errorMsg = {
                sender: 'bot',
                text: error.response?.status === 500
                    ? 'Sorry, I encountered an error. Please try again.'
                    : 'Sorry, I am having trouble connecting to the server. Please check your connection.'
            };
            setMessages((prev) => [...prev, errorMsg]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="vet-chat-widget-container">
            {isOpen && (
                <div className="vet-chat-window">
                    <div className="vet-chat-header">
                        <div>
                            <h3 className="vet-chat-title"><FaPaw style={{ marginRight: '8px' }} /> Vet Assist AI</h3>
                            <p className="vet-chat-subtitle">Ask me anything about your pet</p>
                        </div>
                        <button className="vet-chat-close" onClick={toggleChat}>
                            <FaTimes />
                        </button>
                    </div>
                    <div className="vet-chat-messages">
                        {messages.map((msg, index) => (
                            <div key={index} className={`vet-chat-message ${msg.sender}`}>
                                {msg.text}
                            </div>
                        ))}
                        {isLoading && (
                            <div className="vet-chat-typing">
                                <span className="vet-typing-dot"></span>
                                <span className="vet-typing-dot"></span>
                                <span className="vet-typing-dot"></span>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>
                    <form className="vet-chat-input-area" onSubmit={handleSendMessage}>
                        <input
                            type="text"
                            className="vet-chat-input"
                            placeholder="Type your question..."
                            value={inputText}
                            onChange={(e) => setInputText(e.target.value)}
                            disabled={isLoading}
                        />
                        <button type="submit" className="vet-chat-send" disabled={isLoading || !inputText.trim()}>
                            <FaPaperPlane size={14} />
                        </button>
                    </form>
                </div>
            )}
            <button className="vet-chat-launcher" onClick={toggleChat}>
                {isOpen ? <FaTimes /> : <FaCommentDots />}
            </button>
        </div>
    );
};

export default ChatWidget;

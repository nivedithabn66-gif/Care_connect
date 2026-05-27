import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, Send, X, Bot, User, Minimize2, Maximize2 } from "lucide-react";
import { api } from "@/services/api";

const Chatbot = ({ user }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([
    { id: 1, text: `Hello ${user?.name || 'there'}! I'm your MedTrack assistant. How can I help you today?`, sender: 'bot', timestamp: new Date() }
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg = { id: Date.now(), text: input, sender: 'user', timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    try {
      const response = await api.chatbot.send({
        user_id: user?.user_id || 0,
        role: user?.role || 'Patient',
        message: input
      });

      setTimeout(() => {
        setMessages(prev => [...prev, {
          id: Date.now() + 1,
          text: response.response,
          sender: 'bot',
          timestamp: new Date()
        }]);
        setIsTyping(false);
      }, 600);
    } catch (err) {
      console.error("Chatbot error:", err);
      setIsTyping(false);
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        text: "Sorry, I'm having trouble connecting right now. Please try again later.",
        sender: 'bot',
        timestamp: new Date()
      }]);
    }
  };

  if (!isOpen) {
    return (
      <button 
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-50 size-14 rounded-full bg-primary text-primary-foreground shadow-glow flex items-center justify-center hover:scale-110 transition-all group"
      >
        <MessageSquare className="size-6 group-hover:rotate-12 transition-transform" />
        <span className="absolute -top-1 -right-1 size-4 bg-critical rounded-full border-2 border-background animate-pulse" />
      </button>
    );
  }

  return (
    <div className={`fixed bottom-6 right-6 z-50 flex flex-col bg-card border border-border shadow-glow transition-all duration-300 rounded-2xl overflow-hidden ${isMinimized ? 'w-64 h-14' : 'w-80 sm:w-96 h-[500px]'}`}>
      {/* Header */}
      <div className="p-4 bg-primary text-primary-foreground flex items-center justify-between cursor-pointer" onClick={() => isMinimized && setIsMinimized(false)}>
        <div className="flex items-center gap-2">
          <div className="size-8 rounded-lg bg-white/20 flex items-center justify-center">
            <Bot className="size-5" />
          </div>
          <div>
            <div className="text-sm font-bold leading-tight">MedTrack AI</div>
            <div className="text-[10px] opacity-80 uppercase tracking-wider">Online Assistant</div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={(e) => { e.stopPropagation(); setIsMinimized(!isMinimized); }} className="p-1.5 hover:bg-white/10 rounded-md transition-colors">
            {isMinimized ? <Maximize2 className="size-3.5" /> : <Minimize2 className="size-3.5" />}
          </button>
          <button onClick={() => setIsOpen(false)} className="p-1.5 hover:bg-white/10 rounded-md transition-colors">
            <X className="size-3.5" />
          </button>
        </div>
      </div>

      {!isMinimized && (
        <>
          {/* Messages area */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 bg-muted/10 scrollbar-thin">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] p-3 rounded-2xl text-sm shadow-sm ${
                  msg.sender === 'user' 
                  ? 'bg-primary text-primary-foreground rounded-tr-none' 
                  : 'bg-card border border-border text-foreground rounded-tl-none'
                }`}>
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                  <div className={`text-[9px] mt-1 opacity-60 ${msg.sender === 'user' ? 'text-right' : 'text-left'}`}>
                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-card border border-border p-3 rounded-2xl rounded-tl-none shadow-sm flex gap-1">
                  <span className="size-1.5 bg-muted-foreground/40 rounded-full animate-bounce [animation-delay:-0.3s]" />
                  <span className="size-1.5 bg-muted-foreground/40 rounded-full animate-bounce [animation-delay:-0.15s]" />
                  <span className="size-1.5 bg-muted-foreground/40 rounded-full animate-bounce" />
                </div>
              </div>
            )}
          </div>

          {/* Input area */}
          <form onSubmit={handleSend} className="p-4 border-t border-border flex items-center gap-2 bg-card">
            <input 
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask me anything..."
              className="flex-1 bg-secondary border border-transparent focus:border-primary/30 focus:outline-none rounded-xl px-4 py-2 text-sm transition-all"
            />
            <button 
              type="submit"
              disabled={!input.trim()}
              className="size-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:scale-100"
            >
              <Send className="size-4" />
            </button>
          </form>
        </>
      )}
    </div>
  );
};

export default Chatbot;
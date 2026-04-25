import React, { useState, useRef, useEffect } from 'react';
import API from '../api';
import { FaRobot, FaTimes, FaPaperPlane, FaUser } from 'react-icons/fa';
import ReactMarkdown from 'react-markdown'; // Best way to render AI markdown output

const ChatWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { sender: 'ai', text: "Hi! I'm the PlusCare AI Triage Assistant. Need help finding the right specialist? Tell me your symptoms." }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { sender: 'user', text: userMessage }]);
    setIsLoading(true);

    try {
      const { data } = await API.post('/ai/chat', { message: userMessage });
      setMessages(prev => [...prev, { sender: 'ai', text: data.reply }]);
    } catch (err) {
      const errorMsg = err.response?.data?.message || "Sorry, I'm having trouble connecting right now.";
      setMessages(prev => [...prev, { sender: 'error', text: errorMsg }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* FLOAT BUTTON */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full text-white shadow-xl flex items-center justify-center text-2xl hover:scale-110 hover:shadow-2xl transition-all duration-300 z-50 animate-bounce"
        >
          <FaRobot />
        </button>
      )}

      {/* CHAT WINDOW */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 w-80 md:w-96 h-[500px] bg-white rounded-2xl shadow-2xl flex flex-col z-50 overflow-hidden border border-gray-100 animate-slideUp">
          
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-4 flex justify-between items-center text-white">
            <div className="flex items-center space-x-3">
              <div className="bg-white/20 p-2 rounded-full"><FaRobot /></div>
              <div>
                <h3 className="font-bold text-sm">Symptom Checker</h3>
                <p className="text-xs text-blue-100 flex items-center"><span className="w-2 h-2 bg-green-400 rounded-full mr-1 animate-pulse"></span> Online</p>
              </div>
            </div>
            <button 
              onClick={() => setIsOpen(false)}
              className="text-white hover:bg-white/20 p-2 rounded-full transition"
            >
              <FaTimes />
            </button>
          </div>

          {/* Messages Area */}
          <div className="flex-1 p-4 overflow-y-auto bg-gray-50 flex flex-col space-y-4">
            {messages.map((msg, index) => (
              <div 
                key={index} 
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.sender !== 'user' && (
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center mr-2 flex-shrink-0 ${msg.sender === 'error' ? 'bg-red-100 text-red-500' : 'bg-indigo-100 text-indigo-600'}`}>
                    <FaRobot size={12}/>
                  </div>
                )}
                
                <div 
                  className={`max-w-[80%] p-3 rounded-2xl text-sm shadow-sm ${
                    msg.sender === 'user' 
                      ? 'bg-blue-600 text-white rounded-br-none' 
                      : msg.sender === 'error'
                        ? 'bg-red-50 text-red-700 border border-red-100 rounded-bl-none'
                        : 'bg-white text-gray-800 border border-gray-100 rounded-bl-none'
                  }`}
                >
                  {msg.sender === 'user' || msg.sender === 'error' ? (
                     <p>{msg.text}</p>
                  ) : (
                    <div className="prose prose-sm prose-blue max-w-none">
                       <ReactMarkdown>{msg.text}</ReactMarkdown>
                    </div>
                  )}
                </div>
                
                {msg.sender === 'user' && (
                  <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center ml-2 flex-shrink-0">
                    <FaUser size={12}/>
                  </div>
                )}
              </div>
            ))}
            
            {isLoading && (
              <div className="flex justify-start">
                <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center mr-2">
                    <FaRobot size={12}/>
                </div>
                <div className="bg-white p-4 rounded-2xl rounded-bl-none shadow-sm flex space-x-1 items-center">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <form onSubmit={handleSend} className="p-3 bg-white border-t border-gray-100 flex items-center space-x-2">
             <input 
               type="text" 
               placeholder="Disclaimer: Not medical advice..." 
               className="flex-1 bg-gray-100 rounded-full px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500 transition"
               value={input}
               onChange={(e) => setInput(e.target.value)}
               disabled={isLoading}
             />
             <button 
               type="submit" 
               disabled={!input.trim() || isLoading}
               className={`p-3 rounded-full flex items-center justify-center transition ${!input.trim() || isLoading ? 'bg-gray-200 text-gray-400' : 'bg-blue-600 text-white hover:bg-blue-700 hover:shadow-md'}`}
             >
               <FaPaperPlane className={input.trim() && !isLoading ? 'transform translate-x-[-1px] translate-y-[1px]' : ''} />
             </button>
          </form>
          
        </div>
      )}
    </>
  );
};

export default ChatWidget;

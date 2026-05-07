import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';
import axios from 'axios';
import './App.css';

function App() {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [selectedModel, setSelectedModel] = useState('');
  const [models, setModels] = useState([]);
  const [apiKeys, setApiKeys] = useState([]);
  const [showSettings, setShowSettings] = useState(false);
  const [settings, setSettings] = useState({});

  // Initialize
  useEffect(() => {
    fetchModels();
    fetchApiKeys();
    fetchSettings();
  }, []);

  const fetchModels = async () => {
    try {
      const response = await axios.get('/api/models');
      setModels(response.data);
      if (response.data.length > 0 && !selectedModel) {
        setSelectedModel(response.data[0].id);
      }
    } catch (error) {
      console.error('Error fetching models:', error);
    }
  };

  const fetchApiKeys = async () => {
    try {
      const response = await axios.get('/api/keys');
      setApiKeys(response.data);
    } catch (error) {
      console.error('Error fetching API keys:', error);
    }
  };

  const fetchSettings = async () => {
    try {
      const response = await axios.get('/api/settings');
      setSettings(response.data);
    } catch (error) {
      console.error('Error fetching settings:', error);
    }
  };

  const sendMessage = async () => {
    if (!inputMessage.trim()) return;

    const userMessage = { role: 'user', content: inputMessage };
    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');

    try {
      const response = await axios.post('/api/chat', {
        message: inputMessage,
        model: selectedModel,
        conversation: messages
      });

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: response.data.response
      }]);
    } catch (error) {
      setMessages(prev => [...prev, {
        role: 'error',
        content: 'عذراً، حدث خطأ في الاتصال'
      }]);
    }
  };

  // Drag and drop reorder
  const onDragEnd = (result) => {
    if (!result.destination) return;
    
    const items = Array.from(messages);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);
    
    setMessages(items);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
      {/* Header */}
      <header className="bg-black bg-opacity-30 backdrop-blur-lg border-b border-purple-500 border-opacity-30">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-gold-400 to-yellow-300">
            Royal Chat
          </h1>
          
          <div className="flex gap-3">
            <select 
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="bg-purple-800 bg-opacity-50 text-white border border-purple-400 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-yellow-400"
            >
              {models.map(model => (
                <option key={model.id} value={model.id}>
                  {model.name || model.id}
                </option>
              ))}
            </select>
            
            <button
              onClick={() => setShowSettings(true)}
              className="bg-gradient-to-r from-yellow-500 to-gold-600 text-black font-bold py-2 px-6 rounded-lg hover:from-yellow-400 hover:to-gold-500 transition-all transform hover:scale-105"
            >
              الإعدادات
            </button>
          </div>
        </div>
      </header>

      {/* Chat Area */}
      <main className="container mx-auto px-4 py-6">
        <DragDropContext onDragEnd={onDragEnd}>
          <Droppable droppableId="messages">
            {(provided) => (
              <div
                {...provided.droppableProps}
                ref={provided.innerRef}
                className="space-y-4 mb-24"
              >
                <AnimatePresence>
                  {messages.map((msg, index) => (
                    <Draggable key={index} draggableId={index.toString()} index={index}>
                      {(provided) => (
                        <motion.div
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          {...provided.dragHandleProps}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -20 }}
                          className={`p-4 rounded-lg max-w-3xl ${
                            msg.role === 'user' 
                              ? 'bg-blue-600 ml-auto' 
                              : msg.role === 'error'
                              ? 'bg-red-600'
                              : 'bg-purple-800 bg-opacity-50'
                          }`}
                        >
                          <p className="text-white whitespace-pre-wrap">{msg.content}</p>
                        </motion.div>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </AnimatePresence>
              </div>
            )}
          </Droppable>
        </DragDropContext>
      </main>

      {/* Input Area */}
      <div className="fixed bottom-0 left-0 right-0 bg-black bg-opacity-50 backdrop-blur-lg border-t border-purple-500 border-opacity-30 p-4">
        <div className="container mx-auto max-w-4xl">
          <div className="flex gap-3">
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
              placeholder="اكتب رسالتك هنا..."
              className="flex-1 bg-purple-800 bg-opacity-50 text-white rounded-lg px-6 py-4 focus:outline-none focus:ring-2 focus:ring-yellow-400 placeholder-purple-300"
            />
            <button
              onClick={sendMessage}
              disabled={!inputMessage.trim()}
              className="bg-gradient-to-r from-yellow-500 to-gold-600 text-black font-bold py-4 px-8 rounded-lg hover:from-yellow-400 hover:to-gold-500 transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              إرسال
            </button>
          </div>
        </div>
      </div>

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettings && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="bg-gradient-to-br from-purple-900 to-indigo-900 rounded-2xl p-8 max-w-2xl w-full max-h-[80vh] overflow-y-auto border border-yellow-500 border-opacity-30"
            >
              <h2 className="text-2xl font-bold text-yellow-400 mb-6">الإعدادات</h2>
              
              {/* API Keys Section */}
              <div className="mb-6">
                <h3 className="text-xl text-white mb-4">مفاتيح API</h3>
                <div className="space-y-3">
                  {apiKeys.map((key) => (
                    <div key={key.id} className="flex items-center justify-between bg-purple-800 bg-opacity-30 p-3 rounded-lg">
                      <span className="text-white">{key.name}</span>
                      <span className={`px-2 py-1 rounded text-xs ${key.is_active ? 'bg-green-500' : 'bg-gray-500'}`}>
                        {key.is_active ? 'نشط' : 'غير نشط'}
                      </span>
                    </div>
                  ))}
                </div>
                <button className="mt-3 bg-yellow-500 text-black px-4 py-2 rounded-lg font-bold hover:bg-yellow-400 transition">
                  إضافة مفتاح جديد
                </button>
              </div>

              {/* General Settings */}
              <div>
                <h3 className="text-xl text-white mb-4">الإعدادات العامة</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-purple-300 mb-2">درجة الحرارة</label>
                    <input
                      type="range"
                      min="0"
                      max="2"
                      step="0.1"
                      defaultValue={settings.temperature || 0.7}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-purple-300 mb-2">الحد الأقصى للكلمات</label>
                    <input
                      type="number"
                      defaultValue={settings.max_tokens || 1000}
                      className="w-full bg-purple-800 bg-opacity-50 text-white rounded-lg px-4 py-2"
                    />
                  </div>
                </div>
              </div>

              <button
                onClick={() => setShowSettings(false)}
                className="mt-6 bg-gradient-to-r from-yellow-500 to-gold-600 text-black font-bold py-2 px-6 rounded-lg"
              >
                إغلاق
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;

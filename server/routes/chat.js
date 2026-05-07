const express = require('express');
const { OpenAI } = require('openai');
const router = express.Router();

// Get active API keys
async function getActiveApiKeys(db) {
  return new Promise((resolve, reject) => {
    db.all("SELECT * FROM api_keys WHERE is_active = 1", (err, rows) => {
      if (err) reject(err);
      resolve(rows);
    });
  });
}

// Get settings
async function getSettings(db) {
  return new Promise((resolve, reject) => {
    db.all("SELECT * FROM settings", (err, rows) => {
      if (err) reject(err);
      const settings = {};
      rows.forEach(row => settings[row.key] = row.value);
      resolve(settings);
    });
  });
}

// Main chat endpoint
router.post('/', async (req, res) => {
  try {
    const { message, model, conversation } = req.body;
    const db = req.app.get('db');
    
    // Get API keys and settings
    const [apiKeys, settings] = await Promise.all([
      getActiveApiKeys(db),
      getSettings(db)
    ]);
    
    if (apiKeys.length === 0) {
      return res.status(400).json({ error: 'لا توجد مفاتيح API مفعلة' });
    }
    
    // Use first active API key (rotation could be enhanced)
    const apiKey = apiKeys[0];
    
    const openai = new OpenAI({
      baseURL: 'https://openrouter.ai/api/v1',
      apiKey: apiKey.key,
      defaultHeaders: {
        'HTTP-Referer': settings.site_url || 'http://localhost:3000',
        'X-Title': settings.site_name || 'Royal Chat'
      }
    });
    
    const completion = await openai.chat.completions.create({
      model: model || 'anthropic/claude-3-opus',
      messages: conversation || [{ role: 'user', content: message }],
      temperature: parseFloat(settings.temperature) || 0.7,
      max_tokens: parseInt(settings.max_tokens) || 1000
    });
    
    res.json({
      response: completion.choices[0].message.content,
      usage: completion.usage
    });
    
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ error: error.message || 'خطأ في الاتصال بالذكاء الاصطناعي' });
  }
});

module.exports = router;

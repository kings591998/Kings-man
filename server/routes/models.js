const express = require('express');
const { OpenAI } = require('openai');
const router = express.Router();

// Cache for models (refresh every hour)
let modelsCache = null;
let lastFetch = 0;

router.get('/', async (req, res) => {
  try {
    const db = req.app.get('db');
    
    // Check cache
    const now = Date.now();
    if (modelsCache && (now - lastFetch) < 3600000) {
      return res.json(modelsCache);
    }
    
    // Get API key
    const apiKey = await new Promise((resolve, reject) => {
      db.get("SELECT key FROM api_keys WHERE is_active = 1 LIMIT 1", (err, row) => {
        if (err) reject(err);
        resolve(row ? row.key : null);
      });
    });
    
    if (!apiKey) {
      return res.status(400).json({ error: 'لا توجد مفاتيح API' });
    }
    
    const openai = new OpenAI({
      baseURL: 'https://openrouter.ai/api/v1',
      apiKey: apiKey
    });
    
    const response = await openai.models.list();
    modelsCache = response.data;
    lastFetch = now;
    
    res.json(modelsCache);
  } catch (error) {
    res.status(500).json({ error: 'فشل في جلب النماذج' });
  }
});

module.exports = router;

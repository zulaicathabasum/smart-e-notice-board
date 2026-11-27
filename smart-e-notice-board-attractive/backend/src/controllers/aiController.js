const ai = require('../config/ai');
const db = require('../config/db');

// 1. Generate Notice from short prompt
exports.generate = async (req, res) => {
  const { prompt } = req.body;
  if (!prompt) {
    return res.status(400).json({ message: 'Prompt is required' });
  }

  try {
    const result = await ai.generateNotice(prompt);
    res.json(result);
  } catch (err) {
    console.error('Error generating notice:', err.message);
    res.status(500).json({ message: 'Error generating notice' });
  }
};

// 2. Analyze notice draft (Title improvement, tags, priority recommendations)
exports.analyzeDraft = async (req, res) => {
  const { title, content } = req.body;
  if (!title || !content) {
    return res.status(400).json({ message: 'Title and content are required' });
  }

  try {
    const result = await ai.analyzeDraftNotice(title, content);
    res.json(result);
  } catch (err) {
    console.error('Error analyzing draft notice:', err.message);
    res.status(500).json({ message: 'Error analyzing notice draft' });
  }
};

// 3. Enhance text (Grammar check & Professional writing enhancer)
exports.enhance = async (req, res) => {
  const { content, mode } = req.body; // mode: 'grammar' or 'professional'
  if (!content) {
    return res.status(400).json({ message: 'Content is required' });
  }

  try {
    const enhanced = await ai.enhanceNotice(content, mode || 'professional');
    res.json({ enhanced });
  } catch (err) {
    console.error('Error enhancing notice text:', err.message);
    res.status(500).json({ message: 'Error enhancing notice text' });
  }
};

// 4. Translate notice content
exports.translate = async (req, res) => {
  const { content, language } = req.body; // language: 'Tamil', 'English'
  if (!content || !language) {
    return res.status(400).json({ message: 'Content and language are required' });
  }

  if (language !== 'English' && language !== 'Tamil') {
    return res.status(400).json({ message: 'Supported languages are English and Tamil only' });
  }

  try {
    const translated = await ai.translateNotice(content, language);
    res.json({ translated });
  } catch (err) {
    console.error('Error translating notice:', err.message);
    res.status(500).json({ message: 'Error translating notice' });
  }
};

// 5. Smart Search: Parses natural language, runs query
exports.smartSearch = async (req, res) => {
  const { query: searchQuery } = req.query;
  if (!searchQuery) {
    return res.status(400).json({ message: 'Search query is required' });
  }

  const now = new Date().toISOString().slice(0, 19).replace('T', ' ');

  try {
    let parsedParams = {
      searchTerms: searchQuery,
      categoryName: null,
      priority: null
    };

    // If real Gemini is active, let's ask it to extract search criteria
    if (ai.isAIActive()) {
      try {
        const systemInstruction = `Analyze the user's natural language search query for a college notice board. 
        Extract search keywords, category name (matching: Academics, Placement, Events, Circulars, Exams, Scholarships), and priority (Low, Medium, High) if mentioned.
        Return ONLY a JSON object (no wrappers):
        {
          "searchTerms": "search keywords or clean terms, or empty string",
          "categoryName": "matching category name or null",
          "priority": "matching priority or null"
        }`;
        const responseText = await ai.enhanceNotice(`Query: ${searchQuery}`, 'professional'); // reusing calling mechanism
        // wait, let's parse
        const cleaned = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
        const parsed = JSON.parse(cleaned);
        if (parsed.searchTerms !== undefined) {
          parsedParams = parsed;
        }
      } catch (err) {
        console.log('Gemini smart search parsing failed, using regex extraction.');
      }
    }

    // Regex fallback/supplement
    const qLower = searchQuery.toLowerCase();
    
    // Detect categories
    const categories = ['academics', 'placement', 'events', 'circulars', 'exams', 'scholarships'];
    for (let cat of categories) {
      if (qLower.includes(cat) || qLower.includes(cat.slice(0, -1))) { // handles plural
        parsedParams.categoryName = cat.charAt(0).toUpperCase() + cat.slice(1);
        break;
      }
    }

    // Detect priorities
    if (qLower.includes('urgent') || qLower.includes('immediate') || qLower.includes('high priority') || qLower.includes('important')) {
      parsedParams.priority = 'High';
    } else if (qLower.includes('low priority') || qLower.includes('minor')) {
      parsedParams.priority = 'Low';
    } else if (qLower.includes('medium priority') || qLower.includes('moderate')) {
      parsedParams.priority = 'Medium';
    }

    // Build database query based on extracted filters
    let sql = `
      SELECT n.*, c.name as category_name 
      FROM notices n
      LEFT JOIN categories c ON n.category_id = c.id
      WHERE n.status = 'Published' AND (n.expires_at IS NULL OR n.expires_at > ?)
    `;
    const params = [now];

    if (parsedParams.categoryName) {
      sql += ` AND c.name = ?`;
      params.push(parsedParams.categoryName);
    }

    if (parsedParams.priority) {
      sql += ` AND n.priority = ?`;
      params.push(parsedParams.priority);
    }

    // Search keywords
    if (parsedParams.searchTerms && parsedParams.searchTerms.trim() !== '') {
      sql += ` AND (n.title LIKE ? OR n.content LIKE ? OR n.tags LIKE ?)`;
      const term = `%${parsedParams.searchTerms.trim()}%`;
      params.push(term, term, term);
    }

    sql += ` ORDER BY n.is_pinned DESC, n.created_at DESC`;

    const notices = await db.query(sql, params);
    
    // Fetch attachments
    for (let notice of notices) {
      const attachments = await db.query('SELECT * FROM attachments WHERE notice_id = ?', [notice.id]);
      notice.attachments = attachments || [];
      notice.is_pinned = !!notice.is_pinned;
    }

    res.json({
      extractedFilters: parsedParams,
      notices
    });
  } catch (err) {
    console.error('Smart search error:', err.message);
    res.status(500).json({ message: 'Error processing smart search' });
  }
};

// 6. Duplicate notice detector
exports.detectDuplicates = async (req, res) => {
  const { title, content } = req.body;
  if (!title || !content) {
    return res.status(400).json({ message: 'Title and content are required' });
  }

  const now = new Date().toISOString().slice(0, 19).replace('T', ' ');

  try {
    // Get all active notices
    const activeNotices = await db.query(
      "SELECT id, title, content FROM notices WHERE status = 'Published' AND (expires_at IS NULL OR expires_at > ?)",
      [now]
    );

    let highestSimilarity = 0;
    let matchingNotice = null;
    let duplicateReason = "";

    // Simple case-insensitive Jaccard word overlap algorithm
    const cleanWords = (text) => {
      return text
        .toLowerCase()
        .replace(/[^\w\s]/g, '')
        .split(/\s+/)
        .filter(w => w.length > 3); // filter short stop words
    };

    const draftWords = cleanWords(`${title} ${content}`);
    const draftSet = new Set(draftWords);

    if (draftSet.size > 0) {
      for (let notice of activeNotices) {
        const noticeWords = cleanWords(`${notice.title} ${notice.content}`);
        const noticeSet = new Set(noticeWords);
        
        if (noticeSet.size === 0) continue;

        // Intersection
        let intersection = 0;
        for (let word of draftSet) {
          if (noticeSet.has(word)) intersection++;
        }

        // Jaccard similarity index
        const union = new Set([...draftSet, ...noticeSet]).size;
        const similarity = intersection / union;

        if (similarity > highestSimilarity) {
          highestSimilarity = similarity;
          matchingNotice = notice;
        }
      }
    }

    // Determine thresholds
    const isDuplicate = highestSimilarity > 0.45; // 45% Jaccard word overlap is extremely high
    if (isDuplicate && matchingNotice) {
      duplicateReason = `Highly similar to active notice "${matchingNotice.title}" (Word overlap similarity: ${(highestSimilarity * 100).toFixed(0)}%).`;
    }

    res.json({
      isDuplicate,
      similarityScore: parseFloat(highestSimilarity.toFixed(2)),
      duplicateReason,
      matchedNotice: matchingNotice ? { id: matchingNotice.id, title: matchingNotice.title } : null
    });
  } catch (err) {
    console.error('Duplicate detection error:', err.message);
    res.status(500).json({ message: 'Error running duplicate detection' });
  }
};

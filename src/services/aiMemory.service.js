import crypto from 'crypto';

class AiMemoryService {
  constructor() {
    this.sessions = new Map();
    this.MAX_MESSAGES = 20;
    this.SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

    // Cleanup sessions older than 24 hours every hour
    setInterval(() => {
      const cutoff = Date.now() - this.SESSION_TTL_MS;
      for (const [id, session] of this.sessions.entries()) {
        if (session.updatedAt < cutoff) {
          this.sessions.delete(id);
        }
      }
    }, 60 * 60 * 1000).unref();
  }

  getOrCreate(conversationId, userId, explicitLanguage) {
    let id = conversationId?.trim();
    if (!id || !this.sessions.has(id)) {
      id = id || crypto.randomUUID();
      const newSession = {
        id,
        userId,
        language: explicitLanguage || 'en',
        entities: {}, // e.g. { crop: 'wheat', soil: 'black', acreage: 5 }
        messages: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      this.sessions.set(id, newSession);
      return newSession;
    }

    const session = this.sessions.get(id);
    if (userId && !session.userId) {
      session.userId = userId;
    }
    // Explicit language switch updates and locks the session language
    if (explicitLanguage && ['en', 'te', 'hi'].includes(explicitLanguage)) {
      session.language = explicitLanguage;
    }
    session.updatedAt = Date.now();
    return session;
  }

  getLanguage(conversationId, fallback = 'en') {
    if (!conversationId) return fallback;
    const session = this.sessions.get(conversationId);
    return session?.language || fallback;
  }

  setLanguage(conversationId, language) {
    if (!conversationId || !language) return;
    const session = this.getOrCreate(conversationId, undefined, language);
    session.language = language;
  }

  extractAndStoreEntities(session, userMessage) {
    if (!session || !userMessage) return;
    const msg = userMessage.toLowerCase();

    // Extract acreage (e.g. "5 acres", "2.5 acre", "10 ఎకరాలు", "5 एकड़")
    const acreMatch = msg.match(/(\d+(\.\d+)?)\s*(acres?|acre|hectares?|ఎకరాలు|एकड़)/i);
    if (acreMatch) {
      session.entities.acreage = parseFloat(acreMatch[1]);
    }

    // Extract soil types
    if (msg.includes('black') || msg.includes('నల్ల') || msg.includes('काली')) {
      session.entities.soil = 'Black Soil';
    } else if (msg.includes('red') || msg.includes('ఎర్ర') || msg.includes('लाल')) {
      session.entities.soil = 'Red Soil';
    } else if (msg.includes('alluvial') || msg.includes('ఒండ్రు') || msg.includes('दोमट')) {
      session.entities.soil = 'Alluvial / Loamy Soil';
    } else if (msg.includes('sandy') || msg.includes('ఇసుక') || msg.includes('बलुई')) {
      session.entities.soil = 'Sandy Soil';
    }

    // Extract crops
    const crops = [
      'wheat', 'rice', 'paddy', 'cotton', 'soybean', 'groundnut', 'maize', 'mustard',
      'chickpea', 'tomato', 'potato', 'chilli', 'వరి', 'గోధుమ', 'ప్రత్తి', 'మొక్కజొన్న',
      'गेहूं', 'चावल', 'धान', 'कपास', 'सोयाबीन', 'मक्का', 'सरसों'
    ];
    for (const c of crops) {
      if (msg.includes(c)) {
        session.entities.crop = c;
        break;
      }
    }
  }

  append(conversationId, userMessage, assistantReply, category, language) {
    const session = this.getOrCreate(conversationId, undefined, language);
    const now = Date.now();

    this.extractAndStoreEntities(session, userMessage);

    session.messages.push({
      id: crypto.randomUUID(),
      role: 'user',
      content: userMessage,
      timestamp: now,
    });

    session.messages.push({
      id: crypto.randomUUID(),
      role: 'assistant',
      content: assistantReply,
      category,
      language: language || session.language,
      timestamp: now + 1,
    });

    // Keep bounded history
    if (session.messages.length > this.MAX_MESSAGES) {
      session.messages = session.messages.slice(session.messages.length - this.MAX_MESSAGES);
    }
    session.updatedAt = now;
  }

  getEntities(conversationId) {
    const session = this.sessions.get(conversationId);
    return session?.entities || {};
  }

  getHistory(conversationId) {
    const session = this.sessions.get(conversationId);
    return session ? [...session.messages] : [];
  }

  clear(conversationId) {
    return this.sessions.delete(conversationId);
  }

  getRecentContext(conversationId, turns = 4) {
    if (!conversationId) return '';
    const session = this.sessions.get(conversationId);
    if (!session || session.messages.length === 0) return '';

    const recent = session.messages.slice(-turns);
    return recent
      .map((m) => `${m.role === 'user' ? 'Farmer' : 'AgriVerse AI'}: ${m.content}`)
      .join('\n');
  }
}

export const aiMemoryService = new AiMemoryService();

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

  getOrCreate(conversationId, userId, language = 'en') {
    let id = conversationId?.trim();
    if (!id || !this.sessions.has(id)) {
      id = id || crypto.randomUUID();
      const newSession = {
        id,
        userId,
        language,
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
    if (language) {
      session.language = language;
    }
    session.updatedAt = Date.now();
    return session;
  }

  append(conversationId, userMessage, assistantReply, category, language) {
    const session = this.getOrCreate(conversationId, undefined, language);
    const now = Date.now();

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

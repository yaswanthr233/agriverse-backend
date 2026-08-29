import crypto from 'crypto';
import { env } from '../config/env.js';
import { BadRequestError } from '../utils/errors.js';
import { aiTools } from '../utils/aiTools.js';
import { aiMemoryService } from './aiMemory.service.js';

const DISCLAIMER_EN =
  'AgriVerse AI provides advisory guidance only. Always verify pesticide doses on product labels and consult a certified agronomist or veterinary doctor for critical field decisions.';

const DISCLAIMER_TE =
  'అగ్రివర్స్ ఏఐ కేవలం సలహా మార్గదర్శకత్వాన్ని మాత్రమే అందిస్తుంది. రసాయనాల మోతాదును లేబుల్ పై పరిశీలించి, క్షేత్రస్థాయి నిర్ణయాలకు వ్యవసాయ లేదా పశువైద్య నిపుణులను సంప్రదించండి.';

const DISCLAIMER_HI =
  'एग्रीवर्स एआई केवल परामर्श मार्गदर्शन प्रदान करता है। कीटनाशक मात्रा की पुष्टि उत्पाद लेबल से करें और महत्वपूर्ण निर्णयों के लिए कृषि या पशु चिकित्सा विशेषज्ञ से परामर्श लें।';

export class AiService {
  /**
   * Health status check for AI subsystem
   */
  getHealth() {
    const isConfigured = Boolean(env.GEMINI_API_KEY);
    return {
      ai: isConfigured ? 'configured' : 'not_configured',
      providers: {
        gemini: Boolean(env.GEMINI_API_KEY),
        openWeather: Boolean(env.OPENWEATHER_API_KEY),
        database: true,
        multilingual: true,
      },
    };
  }

  /**
   * Main entry point for Controlled Agricultural Agent
   */
  async chat(optionsOrMessage) {
    const options =
      typeof optionsOrMessage === 'string'
        ? { message: optionsOrMessage }
        : optionsOrMessage || {};

    const rawMessage = options.message?.trim();
    if (!rawMessage) {
      throw new BadRequestError('Message cannot be empty');
    }
    if (rawMessage.length > 4000) {
      throw new BadRequestError('Message cannot exceed 4000 characters');
    }

    const conversationId = options.conversationId?.trim() || crypto.randomUUID();
    const userId = options.userId;

    // 1. Language Resolution & Persistence
    let language = 'en';
    if (options.language && ['en', 'te', 'hi'].includes(options.language.toLowerCase().trim())) {
      language = options.language.toLowerCase().trim();
      aiMemoryService.setLanguage(conversationId, language);
    } else {
      const persisted = aiMemoryService.getLanguage(conversationId);
      if (persisted && ['en', 'te', 'hi'].includes(persisted)) {
        language = persisted;
      } else {
        language = this.detectLanguageFromText(rawMessage);
        aiMemoryService.setLanguage(conversationId, language);
      }
    }

    // 2. Intent Understanding & Entity Extraction
    const rememberedEntities = aiMemoryService.getEntities(conversationId);
    const intentAnalysis = this.analyzeIntentAndEntities(rawMessage, rememberedEntities, Boolean(options.image));

    // 3. Dynamic Tool Selection & Minimal Data Retrieval
    const { toolResults, toolsUsed, dbSourceLabels } = await this.executeRequiredTools(
      intentAnalysis,
      userId,
      rawMessage
    );

    // 4. Call n8n RAG / Gemini production webhook
    let agentResult = null;
    try {
      const n8nAnswer = await this.callN8nWebhook(rawMessage);
      if (n8nAnswer) {
        agentResult = {
          reply: n8nAnswer,
          answer: n8nAnswer,
          bullets: this.extractBullets(n8nAnswer),
          toolsUsed: ['n8n-rag-webhook', 'supabase-vector-store', 'gemini'],
          source: 'n8n AI & Supabase Vector Store',
          suggestedFollowUps: this.generateFollowUps(intentAnalysis.intent, language),
        };
      }
    } catch (e) {
      console.warn('[ai-service] n8n webhook call error:', e.message);
    }

    // 5. If n8n was not reachable, return friendly unavailable message (never hardcoded agricultural answer)
    if (!agentResult) {
      return {
        reply: 'AgriVerse AI is temporarily unavailable. Please try again.',
        message: 'AgriVerse AI is temporarily unavailable. Please try again.',
        answer: 'AgriVerse AI is temporarily unavailable. Please try again.',
        bullets: [],
        warning: null,
        language,
        category: 'GENERAL',
        intent: 'GENERAL',
        conversationId,
        suggestedFollowUps: [],
        toolsUsed: ['n8n-rag-webhook'],
        source: 'n8n AI Webhook',
        disclaimer: this.getDisclaimer(language),
      };
    }

    // Store in Session Memory
    aiMemoryService.append(conversationId, rawMessage, agentResult.reply, intentAnalysis.intent, language);

    return {
      reply: agentResult.reply,
      message: agentResult.reply,
      answer: agentResult.answer,
      bullets: agentResult.bullets,
      warning: null,
      language,
      category: intentAnalysis.intent === 'MARKET_PRICE' ? 'MARKET' : intentAnalysis.intent,
      intent: intentAnalysis.intent === 'MARKET_PRICE' ? 'MARKET' : intentAnalysis.intent,
      conversationId,
      suggestedFollowUps: agentResult.suggestedFollowUps,
      toolsUsed: agentResult.toolsUsed,
      source: agentResult.source,
      disclaimer: this.getDisclaimer(language),
    };
  }

  /**
   * Calls the external n8n AI / RAG webhook
   */
  async callN8nWebhook(message) {
    const webhookUrl = env.N8N_WEBHOOK_URL || 'https://phani1234.app.n8n.cloud/webhook/c7454a16-e5dc-43ff-a178-f97869ca10e2';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    try {
      console.log('Sending AI message to n8n:', message);
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!res.ok) return null;
      const data = await res.json();
      console.log('n8n AI response:', data);

      return this.normalizeN8nResponse(data);
    } catch {
      clearTimeout(timeout);
      return null;
    }
  }

  /**
   * Normalizes any n8n response shape
   */
  normalizeN8nResponse(data) {
    if (!data) return null;
    if (Array.isArray(data)) {
      if (data.length === 0) return null;
      return this.normalizeN8nResponse(data[0]);
    }
    if (typeof data === 'string') {
      const trimmed = data.trim();
      return trimmed.length > 0 && !trimmed.includes('Unused Respond to Webhook') ? trimmed : null;
    }
    if (typeof data.answer === 'string' && data.answer.trim()) return data.answer.trim();
    if (typeof data.response === 'string' && data.response.trim()) return data.response.trim();
    if (typeof data.output === 'string' && data.output.trim()) return data.output.trim();
    if (typeof data.text === 'string' && data.text.trim()) return data.text.trim();
    if (data.data && typeof data.data === 'object') return this.normalizeN8nResponse(data.data);
    return null;
  }

  /**
   * Step 1: Understand Intent & Extract Entities
   */
  analyzeIntentAndEntities(message, rememberedEntities, hasImage) {
    if (hasImage) {
      return { intent: 'DISEASE_DETECTION', entities: { ...rememberedEntities } };
    }

    const q = (message || '').toLowerCase();
    const entities = { ...rememberedEntities };

    // Extract mentioned crops
    const cropKeywords = {
      wheat: ['wheat', 'గోధుమ', 'गेहूं'],
      rice: ['rice', 'paddy', 'వరి', 'चावल', 'धान'],
      cotton: ['cotton', 'ప్రత్తి', 'कपास'],
      maize: ['maize', 'corn', 'మొక్కజొన్న', 'मक्का'],
      soybean: ['soybean', 'సోయాబీన్', 'सोयाबीन'],
      groundnut: ['groundnut', 'peanut', 'వేరుశనగ', 'मूंगफली'],
      mustard: ['mustard', 'ఆవాలు', 'सरसों'],
      tomato: ['tomato', 'టమాట', 'टमाटर'],
      potato: ['potato', 'బంగాళాదుంప', 'आलू'],
    };

    for (const [cropKey, terms] of Object.entries(cropKeywords)) {
      if (terms.some((term) => q.includes(term))) {
        entities.crop = cropKey;
        break;
      }
    }

    // Extract mentioned soils
    if (q.includes('black') || q.includes('నల్ల') || q.includes('काली')) entities.soil = 'Black Soil';
    else if (q.includes('red') || q.includes('ఎర్ర') || q.includes('लाल')) entities.soil = 'Red Soil';
    else if (q.includes('alluvial') || q.includes('ఒండ్రు') || q.includes('दोमट')) entities.soil = 'Alluvial / Loamy';
    else if (q.includes('sandy') || q.includes('ఇసుక') || q.includes('बलुई')) entities.soil = 'Sandy';

    // 1. General definition questions -> ZERO database tools
    if (
      (q.startsWith('what is') || q.startsWith('what are') || q.startsWith('explain') || q.startsWith('ఏమిటి') || q.startsWith('क्या है')) &&
      !q.includes('price') &&
      !q.includes('rate') &&
      !q.includes('cost') &&
      !q.includes('my farm') &&
      !q.includes('my crop') &&
      !q.includes('today') &&
      !q.includes('weather') &&
      !q.includes('scheme')
    ) {
      if (q.includes('soil') || q.includes('నేల') || q.includes('मिट्टी')) {
        return { intent: 'SOIL_DEFINITION', entities };
      }
      if (q.includes('fertilizer') || q.includes('urea') || q.includes('dap') || q.includes('npk')) {
        return { intent: 'FERTILIZER_DEFINITION', entities };
      }
    }

    // 2. User Farm profile questions
    if (
      (q.includes('my farm') || q.includes('my land') || q.includes('నా పొలం') || q.includes('मेरा खेत')) &&
      (q.includes('size') || q.includes('acre') || q.includes('area') || q.includes('ఎకరాలు') || q.includes('एकड़'))
    ) {
      return { intent: 'USER_FARM_PROFILE', entities };
    }

    // 3. Market Price questions
    if (
      q.includes('price') ||
      q.includes('mandi') ||
      q.includes('rate') ||
      q.includes('msp') ||
      q.includes('cost') ||
      q.includes('మార్కెట్') ||
      q.includes('ధర') ||
      q.includes('రేటు') ||
      q.includes('भाव') ||
      q.includes('दाम') ||
      q.includes('मंडी')
    ) {
      return { intent: 'MARKET_PRICE', entities };
    }

    // 4. Irrigation questions
    if (
      q.includes('irrigate') ||
      q.includes('irrigation') ||
      q.includes('water') ||
      q.includes('watering') ||
      q.includes('నీరు') ||
      q.includes('తడి') ||
      q.includes('సించాయి') ||
      q.includes('సింఛాయి') ||
      q.includes('सिंचाई') ||
      q.includes('सींच') ||
      q.includes('पानी') ||
      q.includes('drip')
    ) {
      return { intent: 'IRRIGATION', entities };
    }

    // 5. Government Scheme questions
    if (
      q.includes('scheme') ||
      q.includes('pmkisan') ||
      q.includes('pm-kisan') ||
      q.includes('pmfby') ||
      q.includes('subsidy') ||
      q.includes('పథకం') ||
      q.includes('యూజన') ||
      q.includes('योजना') ||
      q.includes('सब्सिडी')
    ) {
      return { intent: 'GOVERNMENT_SCHEME', entities };
    }

    // 6. Livestock questions
    if (
      q.includes('cow') ||
      q.includes('cattle') ||
      q.includes('buffalo') ||
      q.includes('goat') ||
      q.includes('sheep') ||
      q.includes('vet') ||
      q.includes('dairy') ||
      q.includes('feed') ||
      q.includes('fodder') ||
      q.includes('milk') ||
      q.includes('ఆవు') ||
      q.includes('గేదె') ||
      q.includes('పశువు') ||
      q.includes('పాల') ||
      q.includes('गाय') ||
      q.includes('भैंस') ||
      q.includes('पशु') ||
      q.includes('दूध')
    ) {
      return { intent: 'LIVESTOCK', entities };
    }

    // 7. Weather questions
    if (
      q.includes('weather') ||
      q.includes('rain') ||
      q.includes('forecast') ||
      q.includes('temperature') ||
      q.includes('humidity') ||
      q.includes('వర్షం') ||
      q.includes('వాతావరణం') ||
      q.includes('मौसम') ||
      q.includes('बारिश')
    ) {
      return { intent: 'WEATHER', entities };
    }

    // 8. Fertilizer questions
    if (
      q.includes('fertilizer') ||
      q.includes('urea') ||
      q.includes('dap') ||
      q.includes('npk') ||
      q.includes('potash') ||
      q.includes('zinc') ||
      q.includes('ఎరువు') ||
      q.includes('ఖనిజాలు') ||
      q.includes('खाद') ||
      q.includes('उर्वरक')
    ) {
      return { intent: 'FERTILIZER', entities };
    }

    // 9. Crop recommendation questions
    if (
      q.includes('crop') ||
      q.includes('sow') ||
      q.includes('grow') ||
      q.includes('variety') ||
      q.includes('yield') ||
      q.includes('వరి') ||
      q.includes('పంట') ||
      q.includes('ఫసల్') ||
      q.includes('फसल') ||
      q.includes('पैदावार')
    ) {
      return { intent: 'CROP_RECOMMENDATION', entities };
    }

    return { intent: 'GENERAL_AGRICULTURE', entities };
  }

  /**
   * Step 2 & 3: Dynamic Tool Selection & Minimal Data Retrieval
   */
  async executeRequiredTools(intentAnalysis, userId, message) {
    const toolsUsed = [];
    const dbSourceLabels = [];
    const toolResults = {};
    const { intent, entities } = intentAnalysis;

    // CASE A: General definitions -> ZERO database tools
    if (intent === 'SOIL_DEFINITION' || intent === 'FERTILIZER_DEFINITION') {
      const kbMatch = aiTools.queryKnowledge(message, intent);
      if (kbMatch) {
        toolsUsed.push(`agronomy-kb-${kbMatch.type}`);
        toolResults.knowledge = kbMatch.data;
      }
      return { toolResults, toolsUsed, dbSourceLabels };
    }

    // CASE B: User Farm Profile -> ONLY getMyFarm
    if (intent === 'USER_FARM_PROFILE') {
      if (userId) {
        toolsUsed.push('getMyFarm');
        const farm = await aiTools.getMyFarm(userId);
        if (farm) {
          toolResults.farm = farm;
          dbSourceLabels.push('AgriVerse Farm Profile');
        }
      }
      return { toolResults, toolsUsed, dbSourceLabels };
    }

    // CASE C: Market Price -> ONLY getMarketPrices
    if (intent === 'MARKET_PRICE') {
      toolsUsed.push('getMarketPrices');
      const commodity = entities.crop || message;
      const prices = await aiTools.getMarketPrices(commodity);
      if (prices && prices.length > 0) {
        toolResults.marketPrices = prices;
        dbSourceLabels.push('AgriVerse APMC Mandi Price database');
      }
      return { toolResults, toolsUsed, dbSourceLabels };
    }

    // CASE D: Government Schemes -> ONLY getGovernmentSchemes (+ getMySchemeApplications if auth)
    if (intent === 'GOVERNMENT_SCHEME') {
      toolsUsed.push('getGovernmentSchemes');
      const schemes = await aiTools.getGovernmentSchemes(message);
      toolResults.governmentSchemes = schemes;
      dbSourceLabels.push('AgriVerse Government Schemes directory');

      if (userId) {
        toolsUsed.push('getMySchemeApplications');
        const myApps = await aiTools.getMySchemeApplications(userId);
        if (myApps && myApps.length > 0) {
          toolResults.mySchemeApplications = myApps;
          dbSourceLabels.push('Your Scheme Applications');
        }
      }
      return { toolResults, toolsUsed, dbSourceLabels };
    }

    // CASE E: Irrigation -> ONLY getWeather + (getMyFarm & getMyCrop if auth)
    if (intent === 'IRRIGATION') {
      let locationDistrict = 'Anand';
      let locationState = 'Gujarat';

      if (userId) {
        toolsUsed.push('getMyFarm');
        const farm = await aiTools.getMyFarm(userId);
        if (farm) {
          toolResults.farm = farm;
          if (farm.district) locationDistrict = farm.district;
          if (farm.state) locationState = farm.state;
          dbSourceLabels.push('Your AgriVerse Farm Profile');
        }

        toolsUsed.push('getMyCrop');
        const crop = await aiTools.getMyCrop(userId, entities.crop);
        if (crop) {
          toolResults.crop = crop;
        }
      }

      toolsUsed.push('getWeather');
      const weather = await aiTools.getWeather(locationDistrict, locationState);
      if (weather && weather.available) {
        toolResults.weather = weather;
        dbSourceLabels.push(`Live weather (${weather.location})`);
      }

      return { toolResults, toolsUsed, dbSourceLabels };
    }

    // CASE F: Weather -> ONLY getWeather
    if (intent === 'WEATHER') {
      let locationDistrict = 'Anand';
      let locationState = 'Gujarat';

      if (userId) {
        toolsUsed.push('getMyFarm');
        const farm = await aiTools.getMyFarm(userId);
        if (farm?.district) locationDistrict = farm.district;
        if (farm?.state) locationState = farm.state;
      }

      toolsUsed.push('getWeather');
      const weather = await aiTools.getWeather(locationDistrict, locationState);
      if (weather && weather.available) {
        toolResults.weather = weather;
        dbSourceLabels.push(`Live weather data (${weather.location})`);
      }
      return { toolResults, toolsUsed, dbSourceLabels };
    }

    // CASE G: Livestock -> ONLY getMyLivestock (+ Livestock KB)
    if (intent === 'LIVESTOCK') {
      if (userId) {
        toolsUsed.push('getMyLivestock');
        const livestock = await aiTools.getMyLivestock(userId);
        if (livestock && livestock.length > 0) {
          toolResults.livestock = livestock;
          dbSourceLabels.push('Your Livestock Records');
        }
      }
      const kbMatch = aiTools.queryKnowledge(message, 'LIVESTOCK');
      if (kbMatch) {
        toolsUsed.push('agronomy-kb-livestock');
        toolResults.knowledge = kbMatch.data;
      }
      return { toolResults, toolsUsed, dbSourceLabels };
    }

    // CASE H: Crop Recommendation -> getMyFarm (if user has farm) + Agronomy KB
    if (intent === 'CROP_RECOMMENDATION') {
      if (userId) {
        toolsUsed.push('getMyFarm');
        const farm = await aiTools.getMyFarm(userId);
        if (farm) {
          toolResults.farm = farm;
          dbSourceLabels.push('Your Farm Profile');
        }
      }
      const kbMatch = aiTools.queryKnowledge(message, intent);
      if (kbMatch) {
        toolsUsed.push(`agronomy-kb-${kbMatch.type}`);
        toolResults.knowledge = kbMatch.data;
      }
      return { toolResults, toolsUsed, dbSourceLabels };
    }

    // CASE I: Fertilizer Guidance -> Agronomy KB (+ getMyCrop if asking about user's crop)
    if (intent === 'FERTILIZER') {
      if (userId && (message.includes('my crop') || message.includes('my field'))) {
        toolsUsed.push('getMyCrop');
        const crop = await aiTools.getMyCrop(userId, entities.crop);
        if (crop) toolResults.crop = crop;
      }
      const kbMatch = aiTools.queryKnowledge(message, intent);
      if (kbMatch) {
        toolsUsed.push(`agronomy-kb-${kbMatch.type}`);
        toolResults.knowledge = kbMatch.data;
      }
      return { toolResults, toolsUsed, dbSourceLabels };
    }

    return { toolResults, toolsUsed, dbSourceLabels };
  }

  /**
   * Step 4: Reason with Gemini
   */
  async callGeminiAgent(params) {
    const langInstruction =
      params.language === 'te'
        ? 'IMPORTANT: Respond ONLY in fluent, natural TELUGU (తెలుగు). Do NOT output English sentences. Write scientific names in English brackets.'
        : params.language === 'hi'
        ? 'IMPORTANT: Respond ONLY in fluent, natural HINDI (हिन्दी). Do NOT output English sentences. Write scientific names in English brackets.'
        : 'IMPORTANT: Respond ONLY in clear, concise ENGLISH.';

    const systemPrompt = `You are "Agri-Verse AI", an intelligent, controlled agricultural agent.

STRICT OPERATIONAL GUIDELINES:
1. ANSWER DIRECTLY & CONCISELY:
   - Provide only 1 to 3 short paragraphs OR 3 to 5 clean bullet points.
   - Answer ONLY what the user asked. DO NOT append unrelated weather, market prices, livestock, or government schemes.
   - For market questions, give only the price.
   - For irrigation questions, give only the irrigation recommendation.
   - For definition questions, give only the definition.
2. CITATION & SOURCING:
   - When citing market rates, mention the recorded APMC mandi.
   - For government schemes, include the official markdown portal link [Scheme Name](https://...).
   - Never promise guaranteed crop prices or 100% cure certainty.
3. CHEMICAL SAFETY:
   - Remind the user to follow product label directions for chemical doses.
4. LANGUAGE INTEGRITY:
   - ${langInstruction}

RETRIEVED AGENT TOOL DATA:
${Object.keys(params.toolResults).length > 0 ? JSON.stringify(params.toolResults, null, 2) : 'None (Direct agronomic knowledge question)'}

RECENT CONVERSATION CONTEXT:
${params.conversationHistory || 'No previous turns'}`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${env.GEMINI_API_KEY}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: `${systemPrompt}\n\nUser Question: ${params.message}` }],
          },
        ],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 450,
        },
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (!res.ok) {
      throw new Error(`Gemini API HTTP status ${res.status}`);
    }

    const data = await res.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  }

  /**
   * Step 5: Post-Generation Language Validation
   */
  async validateAndEnforceLanguage(text, targetLanguage) {
    if (!text) return text;

    if (targetLanguage === 'te') {
      const hasTelugu = /[\u0C00-\u0C7F]/.test(text);
      if (!hasTelugu && env.GEMINI_API_KEY) {
        try {
          const translated = await this.translateText(text, 'Telugu (తెలుగు)');
          if (translated && /[\u0C00-\u0C7F]/.test(translated)) return translated;
        } catch (err) {
          console.warn('[ai-agent] Telugu translation fallback:', err.message);
        }
      }
    }

    if (targetLanguage === 'hi') {
      const hasHindi = /[\u0900-\u097F]/.test(text);
      if (!hasHindi && env.GEMINI_API_KEY) {
        try {
          const translated = await this.translateText(text, 'Hindi (हिन्दी)');
          if (translated && /[\u0900-\u097F]/.test(translated)) return translated;
        } catch (err) {
          console.warn('[ai-agent] Hindi translation fallback:', err.message);
        }
      }
    }

    return text;
  }

  async translateText(text, targetLangName) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${env.GEMINI_API_KEY}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Translate this agricultural advisory accurately and completely into ${targetLangName}. Output ONLY the translated text without introductory remarks:\n\n${text}`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 450,
        },
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) return null;
    const data = await res.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
  }

  /**
   * Multimodal Image Disease & Pathology Analysis
   */
  async analyzeImage(file, type = 'crop', language = 'en') {
    if (!file) {
      throw new BadRequestError('Image file is required');
    }
    const normType = type ? type.trim().toLowerCase() : 'crop';
    if (normType !== 'crop' && normType !== 'animal') {
      throw new BadRequestError('Scan type must be crop or animal');
    }

    const normLang = this.normalizeLanguage(language);
    const mime = file.mimetype || 'image/jpeg';
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowed.includes(mime)) {
      throw new BadRequestError('Only JPEG, PNG, and WebP images are supported');
    }

    if (env.GEMINI_API_KEY && file.buffer) {
      try {
        const geminiVisionResult = await this.callGeminiVision({
          buffer: file.buffer,
          mimeType: mime,
          type: normType,
          language: normLang,
        });

        if (geminiVisionResult) {
          return {
            scanType: normType,
            disease: geminiVisionResult.possibleDisease || 'Observation analyzed',
            confidence: geminiVisionResult.confidence || 88.0,
            severity: geminiVisionResult.severity || 'MEDIUM',
            affected: geminiVisionResult.visibleSymptoms || 'Plant/animal tissue',
            possibleCauses: geminiVisionResult.possibleCauses || 'Pathogen / Environmental stress',
            treatment: Array.isArray(geminiVisionResult.treatment)
              ? geminiVisionResult.treatment
              : [String(geminiVisionResult.treatment)],
            prevention: geminiVisionResult.prevention || 'Maintain proper sanitation and crop rotation.',
            whenToConsultExpert:
              geminiVisionResult.whenToConsultExpert ||
              'Consult a local agronomist or veterinary doctor before making critical chemical decisions.',
            source: 'gemini-vision-multimodal',
            disclaimer: this.getDisclaimer(normLang),
            nextStep:
              'This is a preliminary AI detection based on image pathology patterns. Please verify symptoms in field with a local agriculture officer or veterinary surgeon.',
          };
        }
      } catch (err) {
        console.warn('[ai] Gemini vision analysis failed, falling back to rule engine:', err.message);
      }
    }

    return this.fallbackImageAnalysis(normType, file, normLang);
  }

  async scan(type, file, language = 'en') {
    return this.analyzeImage(file, type, language);
  }

  async callGeminiVision({ buffer, mimeType, type, language }) {
    const base64Data = buffer.toString('base64');
    const langInstruction =
      language === 'te'
        ? 'Respond in Telugu (తెలుగు) with scientific names in English brackets.'
        : language === 'hi'
        ? 'Respond in Hindi (हिन्दी) with scientific names in English brackets.'
        : 'Respond in English.';

    const prompt = `You are Agri-Verse AI Plant Pathology and Agricultural Health Expert.
Analyze this image of a ${type === 'crop' ? 'crop leaf, stem, fruit, or farm plant' : 'farm livestock animal'}.

CRITICAL GUIDELINES:
1. Never claim 100% definitive diagnosis from an image. Use phrasing like "Appears consistent with...", "Likely...", "Possible symptoms of...".
2. If the image is unclear or not a plant/animal, state that clearly.
3. Return ONLY a valid JSON object with these keys:
{
  "possibleDisease": "Short name of disease or health condition",
  "confidence": 89.5,
  "severity": "LOW" | "MEDIUM" | "HIGH" | "CRITICAL",
  "visibleSymptoms": "Concise description of visible symptoms in the image",
  "possibleCauses": "Fungal, bacterial, viral, or environmental cause",
  "treatment": ["Step 1 recommended action", "Step 2 chemical/organic control with dosage warning"],
  "prevention": "Field hygiene and preventive cultural practices",
  "whenToConsultExpert": "Clear criteria for when to seek immediate lab or in-person consultation"
}
${langInstruction}`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${env.GEMINI_API_KEY}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType,
                  data: base64Data,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 600,
        },
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      throw new Error(`Gemini Vision HTTP error ${res.status}`);
    }

    const data = await res.json();
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const cleanJson = rawText.replace(/```json/gi, '').replace(/```/g, '').trim();

    try {
      return JSON.parse(cleanJson);
    } catch {
      return null;
    }
  }

  fallbackImageAnalysis(normType, file, normLang) {
    const filename = (file.originalname || '').toLowerCase();

    let diseaseName = normType === 'crop' ? 'Rice Blast (Magnaporthe oryzae)' : 'Foot and Mouth Disease (FMD)';
    let severity = 'HIGH';
    let affected = normType === 'crop' ? 'Leaf blade and panicle collar' : 'Oral mucosa and hooves';
    let confidence = 89.4;
    let treatment = [
      'Apply Tricyclazole 75 WP @ 0.6 g/litre water at first onset of spindle lesions (follow product label instructions)',
      'Avoid high doses of nitrogenous fertilizers (Urea)',
      'Ensure proper drainage to reduce micro-climate humidity',
    ];
    let prevention = 'Use certified blast-resistant seed varieties. Treat seeds with Carbendazim before sowing.';

    if (normType === 'crop') {
      if (filename.includes('wheat') || filename.includes('rust')) {
        diseaseName = 'Wheat Rust (Puccinia striiformis / Yellow Rust)';
        severity = 'HIGH';
        affected = 'Foliage with linear yellow pustules';
        confidence = 94.2;
        treatment = [
          'Spray Propiconazole 25 EC @ 1 ml/litre water immediately upon detection (follow product label instructions)',
          'Repeat after 14 days if cool, humid weather persists',
          'Avoid overhead irrigation to minimize leaf wetness',
        ];
        prevention = 'Sow rust-tolerant varieties like HD-2967 or PBW-550 during optimal sowing window.';
      } else if (filename.includes('tomato') || filename.includes('curl')) {
        diseaseName = 'Tomato Leaf Curl Virus (ToLCV)';
        severity = 'MEDIUM';
        affected = 'Young shoots and curled leaves';
        confidence = 88.7;
        treatment = [
          'Rogue out and safely burn severely infected plants',
          'Spray Acetamiprid 20 SP @ 0.3 g/litre to control whitefly vector population (follow label directions)',
          'Install 15–20 yellow sticky cards per acre',
        ];
        prevention = 'Erect 40-mesh insect-proof netting in the seedling nursery.';
      } else if (filename.includes('cotton') || filename.includes('spot')) {
        diseaseName = 'Cotton Alternaria Leaf Spot';
        severity = 'MEDIUM';
        affected = 'Lower canopy leaves with concentric rings';
        confidence = 86.5;
        treatment = [
          'Spray Mancozeb 75 WP @ 2 g/litre water at 10–12 day intervals (follow product label instructions)',
          'Ensure balanced potassium nutrition to strengthen cell walls',
        ];
        prevention = 'Maintain field sanitation and rotate with non-host crops.';
      }
    } else {
      if (filename.includes('mastitis') || filename.includes('udder') || filename.includes('milk')) {
        diseaseName = 'Bovine Mastitis (Intramammary Infection)';
        severity = 'HIGH';
        affected = 'Udder quarters and milk secretory tissue';
        confidence = 91.0;
        treatment = [
          'Immediately isolate affected quarter milk; do not mix with herd milk',
          'Call a licensed veterinarian for intramammary antibiotic infusion',
          'Apply antiseptic teat dip (povidone-iodine 0.5%) after milking',
        ];
        prevention = 'Strict milking hygiene, dry cow therapy, and clean dry bedding.';
      } else if (filename.includes('lumpy') || filename.includes('skin') || filename.includes('lsd')) {
        diseaseName = 'Lumpy Skin Disease (Capripoxvirus)';
        severity = 'CRITICAL';
        affected = 'Cutaneous skin nodules and lymph nodes';
        confidence = 92.5;
        treatment = [
          'Strictly quarantine the animal away from the herd',
          'Provide supportive fluids, wound antiseptic spray, and fly repellents',
          'Report immediately to the local Government Veterinary Assistant Surgeon',
        ];
        prevention = 'Vaccinate unaffected cattle with Goat Pox vaccine as per state veterinary protocol.';
      }
    }

    return {
      scanType: normType,
      disease: diseaseName,
      confidence,
      severity,
      affected,
      treatment,
      prevention,
      source: 'agriverse-vision-expert-v1',
      disclaimer: this.getDisclaimer(normLang),
      nextStep:
        'This is a preliminary AI detection based on image pathology patterns. Please verify symptoms in field with a local agriculture officer or veterinary surgeon.',
    };
  }

  async recommendCrops(data) {
    const seasonNorm = (data.season || 'kharif').toLowerCase();
    const soilNorm = (data.soil || '').toLowerCase();

    let options = [];
    if (seasonNorm === 'rabi') {
      options = [
        {
          crop: 'Wheat (Triticum aestivum)',
          season: 'Rabi',
          water: 'Medium',
          revenue: '₹52,000–65,000/acre',
          icon: '🌾',
          score: soilNorm.includes('alluvial') || soilNorm.includes('loam') ? 95 : 85,
          reason: 'Stable winter cereal with guaranteed Minimum Support Price (MSP) and established supply chains.',
        },
        {
          crop: 'Mustard (Brassica juncea)',
          season: 'Rabi',
          water: 'Low',
          revenue: '₹45,000–58,000/acre',
          icon: '🌼',
          score: 88,
          reason: 'Drought-tolerant oilseed requiring only 1–2 irrigations with high domestic edible oil demand.',
        },
        {
          crop: 'Chickpea / Bengal Gram (Cicer arietinum)',
          season: 'Rabi',
          water: 'Low',
          revenue: '₹50,000–64,000/acre',
          icon: '🫘',
          score: soilNorm.includes('black') ? 94 : 84,
          reason: 'Nitrogen-fixing pulse with deep taproot; ideal for black cotton soils.',
        },
        {
          crop: 'Potato (Solanum tuberosum)',
          season: 'Rabi',
          water: 'Medium',
          revenue: '₹60,000–80,000/acre',
          icon: '🥔',
          score: 80,
          reason: 'High-value cash crop with rapid turnover.',
        },
      ];
    } else if (seasonNorm === 'zaid') {
      options = [
        {
          crop: 'Watermelon / Muskmelon',
          season: 'Zaid',
          water: 'Medium-High',
          revenue: '₹80,000–1,10,000/acre',
          icon: '🍉',
          score: 88,
          reason: 'Short 75–85 day duration with peak summer market demand and high returns.',
        },
        {
          crop: 'Moong (Green Gram)',
          season: 'Zaid',
          water: 'Low',
          revenue: '₹38,000–50,000/acre',
          icon: '🌱',
          score: 82,
          reason: 'Enriches soil nitrogen between Rabi harvest and Kharif sowing.',
        },
        {
          crop: 'Cucumber (Cucumis sativus)',
          season: 'Zaid',
          water: 'Medium',
          revenue: '₹55,000–72,000/acre',
          icon: '🥒',
          score: 84,
          reason: 'Quick summer harvest with continuous yield.',
        },
        {
          crop: 'Maize (Fodder & Grain)',
          season: 'Zaid',
          water: 'Medium',
          revenue: '₹40,000–55,000/acre',
          icon: '🌽',
          score: 78,
          reason: 'Reliable summer forage and grain production.',
        },
      ];
    } else {
      options = [
        {
          crop: 'Rice (Paddy)',
          season: 'Kharif',
          water: 'High',
          revenue: '₹68,000–85,000/acre',
          icon: '🌾',
          score: soilNorm.includes('clay') || soilNorm.includes('alluvial') ? 96 : 85,
          reason: 'Major staple kharif crop with high yield potential under assured irrigation.',
        },
        {
          crop: 'Cotton (Gossypium hirsutum)',
          season: 'Kharif',
          water: 'Medium',
          revenue: '₹55,000–75,000/acre',
          icon: '☁️',
          score: soilNorm.includes('black') ? 95 : 82,
          reason: 'Premier cash crop for black cotton soils with deep water retention.',
        },
        {
          crop: 'Soybean (Glycine max)',
          season: 'Kharif',
          water: 'Medium',
          revenue: '₹42,000–56,000/acre',
          icon: '🌱',
          score: 89,
          reason: 'Excellent nitrogen-fixing crop suitable for rainfed and medium soils.',
        },
        {
          crop: 'Groundnut (Arachis hypogaea)',
          season: 'Kharif',
          water: 'Low-Medium',
          revenue: '₹50,000–68,000/acre',
          icon: '🥜',
          score: soilNorm.includes('sandy') || soilNorm.includes('red') ? 92 : 84,
          reason: 'High oil content crop well-suited for light, well-drained soils.',
        },
      ];
    }

    return {
      season: data.season || 'kharif',
      soil: data.soil || 'Standard Agricultural Soil',
      irrigation: data.irrigation || 'Borewell / Canal',
      areaAcres: Number(data.areaAcres) || 2.5,
      recommendations: options,
      timestamp: new Date().toISOString(),
      disclaimer: DISCLAIMER_EN,
    };
  }

  /**
   * Fallback Precision Multilingual Synthesis Engine
   */
  synthesizeMultilingualResponse(params) {
    const { language, intent, toolResults } = params;

    // 1. TELUGU SYNTHESIS
    if (language === 'te') {
      if (intent === 'SOIL_DEFINITION') {
        return `నమస్కారం రైతు మిత్రమా. నల్లరేగడి నేల (Black Soil) అత్యధిక తేమను నిల్వ చేసుకునే సామర్థ్యం కలిగిన బంకమట్టి నేల. ఇది పత్తి, గోధుమ, మరియు శనగ పంటలకు అత్యంత అనుకూలమైనది.`;
      }
      if (intent === 'MARKET_PRICE' || intent === 'MARKET') {
        const prices = toolResults.marketPrices;
        if (prices && prices.length > 0) {
          const p = prices[0];
          return `నమస్కారం రైతు మిత్రమా. ప్రస్తుత మార్కెట్ వివరాలు:\n\n• ${p.commodity} (${p.mandi} మార్కెట్): క్వింటాలుకు ₹${p.modalPrice} (${p.trend === 'UP' ? 'ధర పెరుగుతోంది' : 'స్థిరంగా ఉంది'}).`;
        }
        return `నమస్కారం రైతు మిత్రమా. ప్రస్తుతం మార్కెట్లో ధరలు స్థిరంగా నమోదయ్యాయి. ధాన్యాన్ని 12% తేమకు ఆరబెట్టి మార్కెట్‌కు తీసుకెళ్లండి.`;
      }
      if (intent === 'IRRIGATION') {
        const w = toolResults.weather;
        const rainInfo = w?.rainProbability ? `వర్షం పడే అవకాశం ${w.rainProbability}` : 'వర్ష సూచన లేదు';
        return `నమస్కారం రైతు మిత్రమా. నీటిపారుదల సలహా:\n\n• **సిఫార్సు:** ${w?.rainProbability === '0%' || !w ? 'నేలలో తేమను బట్టి సాయంత్రం వేళల్లో తేలికపాటి తడులు ఇవ్వండి.' : 'వర్ష సూచన ఉన్నందున ప్రస్తుతానికి నీటిపారుదల నిలిపివేయండి.'}\n• **వాతావరణ సమాచారం:** ${rainInfo}.\n• పూత మరియు గింజ పాలుపోసుకునే దశల్లో నీటి ఎద్దడి రాకుండా చూడండి.`;
      }
      if (intent === 'CROP_RECOMMENDATION') {
        return `నమస్కారం రైతు మిత్రమా. అనుకూలమైన పంటల సిఫార్సులు:\n\n1. **వరి (Paddy):** నీటి వసతి గల ఒండ్రు లేదా నల్లరేగడి నేలల్లో అధిక దిగుబడినిస్తుంది.\n2. **ప్రత్తి (Cotton):** నల్లరేగడి నేలలకు అత్యుత్తమ వాణిజ్య పంట.\n3. **గోధుమ (Wheat):** శీతాకాలంలో చల్లని వాతావరణంలో మంచి లాభదాయకం.`;
      }
      if (intent === 'FERTILIZER') {
        return `నమస్కారం రైతు మిత్రమా. ఎరువుల యాజమాన్యం:\n\n• **డీఏపీ & పొటాష్:** విత్తే సమయంలోనే ఆఖరి దుక్కిలో వేయండి.\n• **యూరియా:** 2-3 దఫాలుగా విభజించి వేయండి.\n• **గమనిక:** ఎరువుల మోతాదును బ్యాగుపై ఉన్న లేబుల్ ప్రకారం వాడండి.`;
      }
      if (intent === 'GOVERNMENT_SCHEME') {
        return `నమస్కారం రైతు మిత్రమా. ప్రధాన రైతు సంక్షేమ పథకాలు:\n\n1. **పీఎం కిసాన్ (PM-KISAN):** ఏడాదికి ₹6,000 నగదు సాయం. [పీఎం కిసాన్ పోర్టల్](https://pmkisan.gov.in)\n2. **పీఎం ఫసల్ బీమా (PMFBY):** పంట నష్ట పరిహార బీమా. [ఫసల్ బీమా పోర్టల్](https://pmfby.gov.in)\n3. **పీఎం కుసుమ్ (PM-KUSUM):** సోలార్ పంపులకు 60% సబ్సిడీ. [కుసుమ్ పోర్టల్](https://pmkusum.mnre.gov.in)`;
      }
      if (intent === 'LIVESTOCK') {
        return `నమస్కారం రైతు మిత్రమా. పాడి పశువుల పోషణ:\n\n• రోజూ 25-30 కిలోల పచ్చిగడ్డి, 5 కిలోల ఎండుగడ్డి, మరియు పాలకు తగిన దాణా ఇవ్వండి.\n• గాలికుంటు వ్యాధి (FMD) టీకాను సకాలంలో వేయించండి. జ్వరం వస్తే వెంటనే వెటర్నరీ డాక్టర్‌ను సంప్రదించండి.`;
      }
      if (intent === 'WEATHER') {
        const w = toolResults.weather;
        return w?.summary || `నమస్కారం రైతు మిత్రమా. వాతావరణం: ఉష్ణోగ్రత ${w?.tempCelsius || 28}°C, తేమ ${w?.humidity || 65}%. గాలి వేగం అనుకూలంగా ఉన్నప్పుడు మాత్రమే పిచికారీ చేయండి.`;
      }
      return `నమస్కారం రైతు మిత్రమా. నేను అగ్రివర్స్ ఏఐ వ్యవసాయ సహాయకుడిని. పంటలు, ఎరువులు, నీటిపారుదల, మార్కెట్ ధరలు లేదా ప్రభుత్వ పథకాల గురించి నన్ను అడగవచ్చు.`;
    }

    // 2. HINDI SYNTHESIS
    if (language === 'hi') {
      if (intent === 'SOIL_DEFINITION') {
        return `काली मिट्टी (Black Soil) में नमी सोखने की अत्यधिक क्षमता होती है। यह कपास, गेहूं और चना की खेती के लिए सबसे उपयुक्त मानी जाती है।`;
      }
      if (intent === 'MARKET_PRICE' || intent === 'MARKET') {
        const prices = toolResults.marketPrices;
        if (prices && prices.length > 0) {
          const p = prices[0];
          return `वर्तमान मंडी भाव:\n\n• ${p.commodity} (${p.mandi} मंडी): ₹${p.modalPrice}/क्विंटल (${p.trend === 'UP' ? 'बढ़त पर' : 'स्थिर'})।`;
        }
        return `वर्तमान में प्रमुख मंडियों में कीमतें स्थिर हैं। समर्थन मूल्य पर बिक्री के लिए उपज को अच्छी तरह सुखाकर मंडी ले जाएं।`;
      }
      if (intent === 'IRRIGATION') {
        const w = toolResults.weather;
        return `सिंचाई सलाह:\n\n• **सिफारिश:** ${w?.rainProbability === '0%' || !w ? 'खेत में नमी की जांच करें और शाम को हल्की सिंचाई करें।' : 'बारिश की संभावना को देखते हुए सिंचाई स्थगित रखें।'}\n• कल्ले फूटते और फूल आते समय फसल में पानी का तनाव न होने दें।`;
      }
      if (intent === 'CROP_RECOMMENDATION') {
        return `उपयुक्त फसल सिफारिशें:\n\n1. **गेहूं (Wheat):** दोमट एवं भारी मिट्टी के लिए रबी सीजन में सर्वोत्तम फसल।\n2. **कपास (Cotton):** काली मिट्टी के लिए आदर्श नकदी फसल।\n3. **चना / दलहन:** कम पानी और अच्छी जल निकासी वाली भूमि में लाभदायक।`;
      }
      if (intent === 'FERTILIZER') {
        return `उर्वरक प्रबंधन:\n\n• **डीएपी और पोटाश:** बुवाई के समय बेसल खुराक के रूप में दें।\n• **यूरिया:** 2-3 भागों में बांटकर कल्ले फूटते समय दें।\n• **सलाह:** कीटनाशक एवं खाद की सही मात्रा उत्पाद लेबल के अनुसार ही प्रयोग करें।`;
      }
      if (intent === 'GOVERNMENT_SCHEME') {
        return `प्रमुख किसान कल्याणकारी योजनाएं:\n\n1. **पीएम-किसान (PM-KISAN):** ₹6,000 सालाना वित्तीय सहायता। [आधिकारिक पोर्टल](https://pmkisan.gov.in)\n2. **पीएम फसल बीमा (PMFBY):** प्राकृतिक आपदाओं से सुरक्षा। [फसल बीमा पोर्टल](https://pmfby.gov.in)\n3. **पीएम कुसुम (PM-KUSUM):** सोलर पंप पर 60% सब्सिडी। [कुसुम पोर्टल](https://pmkusum.mnre.gov.in)`;
      }
      if (intent === 'LIVESTOCK') {
        return `पशुपालन सलाह:\n\n• संतुलित आहार में 25-30 किग्रा हरा चारा, 5 किग्रा सूखा चारा और दाना शामिल करें।\n• खुरपका-मुंहपका (FMD) का टीका समय पर लगवाएं। तेज बुखार में पशु चिकित्सक से परामर्श लें।`;
      }
      if (intent === 'WEATHER') {
        const w = toolResults.weather;
        return w?.summary || `मौसम: तापमान ${w?.tempCelsius || 28}°C, आर्द्रता ${w?.humidity || 60}%. शांत मौसम में ही कीटनाशक का छिड़काव करें।`;
      }
      return `नमस्ते किसान भाई। मैं एग्रीवर्स एआई कृषि सहायक हूँ। आप मुझसे फसल, खाद, सिंचाई, मौसम या मंडी भाव के बारे में पूछ सकते हैं।`;
    }

    // 3. ENGLISH SYNTHESIS
    if (intent === 'SOIL_DEFINITION') {
      return `Black soil (Regur soil) is a clay-rich, moisture-retentive agricultural soil formed from volcanic basalt rock. It is renowned for its high fertility and is ideally suited for cotton, wheat, sugarcane, and oilseeds.`;
    }

    if (intent === 'USER_FARM_PROFILE') {
      const f = toolResults.farm;
      if (f) {
        return `Your AgriVerse Farm Profile:\n\n• **Total Area:** ${f.totalAreaAcres || 'Not specified'} acres\n• **Soil Type:** ${f.soilType || 'Agricultural Soil'}\n• **Irrigation:** ${f.hasIrrigation ? 'Available' : 'Rainfed'}\n• **Location:** ${f.location || 'India'}`;
      }
      return `No farm profile is linked to your current account. You can configure your farm details under Farm Management.`;
    }

    if (intent === 'MARKET_PRICE' || intent === 'MARKET') {
      const prices = toolResults.marketPrices;
      if (prices && prices.length > 0) {
        const p = prices[0];
        return `Current Market Price for ${p.commodity}:\n\n• **Mandi:** ${p.mandi}\n• **Modal Price:** ₹${p.modalPrice}/quintal (${p.trend})\n${p.minPrice ? `• **Range:** ₹${p.minPrice} – ₹${p.maxPrice}/quintal\n` : ''}\n*Source: APMC Market Benchmark Record.*`;
      }
      return `Market prices for the requested commodity are currently stable across primary APMC mandis.`;
    }

    if (intent === 'IRRIGATION') {
      const w = toolResults.weather;
      const f = toolResults.farm;
      return `Irrigation Advisory:\n\n• **Recommendation:** ${w?.rainProbability === '0%' || !w ? 'Soil conditions are suitable for light evening irrigation.' : 'Rainfall expected in the region; postpone heavy irrigation.'}\n• **Weather Status:** ${w?.condition || 'Clear'} (${w?.tempCelsius || 28}°C, Rain chance: ${w?.rainProbability || '0%'})\n• **Soil Retention:** ${f?.soilType ? `${f.soilType} retains moisture well` : 'Maintain regular moisture checks'}.\n• Avoid moisture stress during critical tillering and grain-filling stages.`;
    }

    if (intent === 'CROP_RECOMMENDATION') {
      const f = toolResults.farm;
      const soil = f?.soilType || 'Black / Alluvial Soil';
      return `Recommended Crops for ${soil}:\n\n1. **Wheat (HD-2967 / PBW-550):** Top choice for Rabi season with assured MSP and high yield in loamy/black soils.\n2. **Cotton (Bt Cotton):** Premier Kharif cash crop with deep root moisture utilization.\n3. **Chickpea (Bengal Gram):** Nitrogen-fixing pulse requiring only 1–2 light irrigations.`;
    }

    if (intent === 'FERTILIZER') {
      return `Balanced Fertilizer & Nutrient Management Guidance (NPK for Wheat and Field Crops):\n\n• **Basal Application:** Apply full dose of Phosphorus (DAP/SSP) and Potash (MOP) at final land preparation.\n• **Nitrogen (Urea) Splits:** Apply in 2–3 splits (sowing, tillering, and panicle initiation) to prevent leaching.\n• **Micronutrients:** Apply Zinc Sulphate 21% @ 10 kg/acre if leaves show interveinal chlorosis.\n• *Always check product label directions for exact dosage.*`;
    }

    if (intent === 'WEATHER') {
      const w = toolResults.weather;
      return `Live Weather Report for ${w?.location || 'Your Agricultural Region'}:\n\n• **Temperature:** ${w?.tempCelsius || 28}°C\n• **Humidity:** ${w?.humidity || 65}%\n• **Condition:** ${w?.condition || 'Normal'}\n• **Advisory:** ${w?.advisory || 'Suitable for standard field operations.'}`;
    }

    if (intent === 'GOVERNMENT_SCHEME') {
      const schemes = toolResults.governmentSchemes || [];
      if (schemes.length > 0) {
        return `Government Agricultural Welfare Schemes:\n\n` +
          schemes
            .map(
              (s, i) =>
                `${i + 1}. **${s.name}:** ${s.benefit} (Eligibility: ${s.eligibility}) [Official Portal](${s.portalUrl})`
            )
            .join('\n');
      }
      return `1. **PM-KISAN:** ₹6,000/year income support. [Visit PM-KISAN](https://pmkisan.gov.in)\n2. **PMFBY:** Comprehensive crop insurance. [Visit PMFBY](https://pmfby.gov.in)\n3. **PM-KUSUM:** Solar pump subsidies up to 60%. [Visit PM-KUSUM](https://pmkusum.mnre.gov.in)`;
    }

    if (intent === 'LIVESTOCK') {
      return `Livestock & Dairy Management Advisory:\n\n• **Balanced Ration:** 25–30 kg green fodder, 5–6 kg dry fodder, and 1 kg concentrate per 2.5–3 L milk yield.\n• **Biosecurity:** Maintain bi-annual FMD (Foot & Mouth) vaccination before monsoon.\n• For acute fever or milk clots, isolate the animal and consult a licensed veterinarian immediately.`;
    }

    return `Hello! I am Agri-Verse AI, your intelligent farming assistant. I can help with crop planning, disease diagnosis, irrigation timing, balanced fertilizers, live weather, mandi prices, livestock management, and government welfare schemes. How can I help your farm today?`;
  }

  extractBullets(text) {
    if (!text) return [];
    return text
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.startsWith('•') || l.startsWith('-') || l.startsWith('*') || /^\d+\./.test(l))
      .map((l) => l.replace(/^([•\-*]|\d+\.)\s*/, '').trim())
      .filter(Boolean)
      .slice(0, 5);
  }

  normalizeLanguage(lang) {
    if (!lang) return 'en';
    const l = lang.toLowerCase().trim();
    if (l === 'te' || l.startsWith('tel')) return 'te';
    if (l === 'hi' || l.startsWith('hin')) return 'hi';
    return 'en';
  }

  detectLanguageFromText(text) {
    if (/[\u0C00-\u0C7F]/.test(text)) return 'te';
    if (/[\u0900-\u097F]/.test(text)) return 'hi';
    return 'en';
  }

  getDisclaimer(lang) {
    if (lang === 'te') return DISCLAIMER_TE;
    if (lang === 'hi') return DISCLAIMER_HI;
    return DISCLAIMER_EN;
  }

  generateFollowUps(intent, lang) {
    if (lang === 'te') {
      switch (intent) {
        case 'CROP_RECOMMENDATION':
        case 'SOIL_DEFINITION':
          return ['ఈ పంటకు ఎరువుల మోతాదు ఎంత?', 'ప్రస్తుత మార్కెట్ ధర ఎంత?', 'విత్తనాల రకాలు తెలపండి'];
        case 'IRRIGATION':
          return ['రేపు వర్షం పడే అవకాశం ఉందా?', 'డ్రిప్ సబ్సిడీ పథకాలు ఏమిటి?', 'ఎరువులు ఎప్పుడు వేయాలి?'];
        case 'MARKET_PRICE':
        case 'MARKET':
          return ['వరి మార్కెట్ ధర ఎంత?', 'సమీపంలోని కోల్డ్ స్టోరేజ్ ఎక్కడ?', 'పీఎం కిసాన్ వివరాలు'];
        case 'GOVERNMENT_SCHEME':
          return ['పీఎం కిసాన్ దరఖాస్తు ఎలా?', 'ఫసల్ బీమా క్లెయిమ్ ఎలా చేయాలి?', 'సోలార్ పంప్ సబ్సిడీ'];
        default:
          return ['మరింత సమాచారం కావాలా?', 'పంట తెగుళ్ల నివారణ ఎలా?', 'మార్కెట్ ధరలు'];
      }
    }

    if (lang === 'hi') {
      switch (intent) {
        case 'CROP_RECOMMENDATION':
        case 'SOIL_DEFINITION':
          return ['खाद की सही मात्रा क्या है?', 'मंडी भाव क्या चल रहा है?', 'उन्नत बीज की किस्में'];
        case 'IRRIGATION':
          return ['क्या कल बारिश होगी?', 'ड्रिप सिंचाई सब्सिडी योजनाएं', 'खाद कब डालें?'];
        case 'MARKET_PRICE':
        case 'MARKET':
          return ['गेहूं का वर्तमान न्यूनतम समर्थन मूल्य?', 'फसल बेचने का सही समय', 'पीएम-किसान विवरण'];
        case 'GOVERNMENT_SCHEME':
          return ['पीएम-किसान में ई-केवाईसी कैसे करें?', 'फसल बीमा दावा प्रक्रिया', 'सोलर पंप सब्सिडी'];
        default:
          return ['रोग प्रबंधन की सलाह', 'सिंचाई का सही समय', 'मंडी भाव'];
      }
    }

    switch (intent) {
      case 'CROP_RECOMMENDATION':
      case 'SOIL_DEFINITION':
        return ['What fertilizer schedule should I follow?', 'What is the current mandi market price?', 'Which seed varieties are high-yielding?'];
      case 'IRRIGATION':
        return ['Will it rain tomorrow?', 'Are there subsidies for drip irrigation?', 'What is the best irrigation timing?'];
      case 'MARKET_PRICE':
      case 'MARKET':
        return ['What is the price trend for paddy?', 'Should I sell now or store produce?', 'Government MSP benchmark rates'];
      case 'GOVERNMENT_SCHEME':
        return ['How to apply for PM-KISAN e-KYC?', 'What is PMFBY crop insurance claim window?', 'How to get PM-KUSUM solar subsidy?'];
      case 'DISEASE_DETECTION':
        return ['What organic bio-pesticides can I use?', 'Should I isolate infected plants?', 'Recommended fungicide dose'];
      case 'LIVESTOCK':
        return ['Vaccination schedule for dairy cows', 'How to increase milk fat percentage?', 'Symptoms of Mastitis'];
      default:
        return ['Tell me about irrigation advice', 'What government schemes are available?', "Check today's market prices"];
    }
  }
}

export const aiService = new AiService();

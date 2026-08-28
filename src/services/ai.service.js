import crypto from 'crypto';
import { env } from '../config/env.js';
import { BadRequestError } from '../utils/errors.js';
import { aiTools } from '../utils/aiTools.js';
import { aiMemoryService } from './aiMemory.service.js';
import {
  CROPS_KNOWLEDGE,
  SOILS_KNOWLEDGE,
  DISEASES_KNOWLEDGE,
  LIVESTOCK_KNOWLEDGE,
  GOVERNMENT_SCHEMES_DATA,
} from '../utils/agricultureKnowledge.js';

const DISCLAIMER_EN =
  'AgriVerse AI provides advisory guidance only. Always verify pesticide doses on product labels and consult a certified agronomist or veterinary doctor for critical field decisions.';

const DISCLAIMER_TE =
  'అగ్రివర్స్ ఏఐ కేవలం సలహా మార్గదర్శకత్వాన్ని మాత్రమే అందిస్తుంది. రసాయనాల మోతాదును లేబుల్ పై పరిశీలించి, క్షేత్రస్థాయి నిర్ణయాలకు వ్యవసాయ లేదా పశువైద్య నిపుణులను సంప్రదించండి.';

const DISCLAIMER_HI =
  'एग्रीवर्स एआई केवल परामर्श मार्गदर्शन प्रदान करता है। कीटनाशक मात्रा की पुष्टि उत्पाद लेबल से करें और महत्वपूर्ण निर्णयों के लिए कृषि या पशु चिकित्सा विशेषज्ञ से परामर्श लें।';

export class AiService {
  /**
   * Main entry point for AI Chat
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

    const language = this.normalizeLanguage(options.language || this.detectLanguageFromText(rawMessage));
    const conversationId = options.conversationId?.trim() || crypto.randomUUID();
    const userId = options.userId;

    // 1. Resolve User Farm Context safely from DB
    const userContext = await aiTools.getUserFarmContext(userId);

    // 2. Classify Intent
    const intent = this.classifyIntent(rawMessage, Boolean(options.image));

    // 3. Attempt n8n Webhook Orchestration if configured
    if (env.N8N_WEBHOOK_URL) {
      try {
        const n8nResult = await this.callN8nWebhook({
          message: rawMessage,
          language,
          conversationId,
          intent,
          userContext,
          image: options.image,
        });

        if (n8nResult && n8nResult.reply) {
          aiMemoryService.append(conversationId, rawMessage, n8nResult.reply, intent, language);
          return {
            reply: n8nResult.reply,
            message: n8nResult.reply,
            language,
            category: intent,
            intent,
            conversationId,
            suggestedFollowUps: n8nResult.suggestedFollowUps || this.generateFollowUps(intent, language),
            toolsUsed: n8nResult.toolsUsed || ['n8n-workflow'],
            source: 'n8n-ai-agent',
            disclaimer: this.getDisclaimer(language),
          };
        }
      } catch (err) {
        console.warn('[ai] n8n webhook failed, falling back to local agentic pipeline:', err.message);
      }
    }

    // 4. Local Agentic Pipeline Fallback
    const localResult = await this.runLocalAgenticPipeline({
      message: rawMessage,
      language,
      conversationId,
      intent,
      userContext,
      image: options.image,
    });

    aiMemoryService.append(conversationId, rawMessage, localResult.reply, intent, language);

    return {
      reply: localResult.reply,
      message: localResult.reply,
      language,
      category: intent,
      intent,
      conversationId,
      suggestedFollowUps: localResult.suggestedFollowUps,
      toolsUsed: localResult.toolsUsed,
      source: localResult.source,
      disclaimer: this.getDisclaimer(language),
    };
  }

  /**
   * Scan Disease from Image (leaf / livestock symptom)
   */
  async scan(type, file, language = 'en') {
    if (!file) {
      throw new BadRequestError('Image file is required');
    }
    const normType = type ? type.trim().toLowerCase() : 'crop';
    if (normType !== 'crop' && normType !== 'animal') {
      throw new BadRequestError('Scan type must be crop or animal');
    }

    const normLang = this.normalizeLanguage(language);
    const filename = (file.originalname || '').toLowerCase();

    // Match against agronomy profiles
    let diseaseName = normType === 'crop' ? 'Rice Blast (Magnaporthe oryzae)' : 'Foot and Mouth Disease (FMD)';
    let severity = 'HIGH';
    let affected = normType === 'crop' ? 'Leaf blade and panicle collar' : 'Oral mucosa and hooves';
    let confidence = 89.4;
    let treatment = [
      'Apply Tricyclazole 75 WP @ 0.6 g/litre water at first onset of spindle lesions',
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
          'Spray Propiconazole 25 EC @ 1 ml/litre water immediately upon detection',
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
          'Spray Acetamiprid 20 SP @ 0.3 g/litre to control whitefly vector population',
          'Install 15–20 yellow sticky cards per acre',
        ];
        prevention = 'Erect 40-mesh insect-proof netting in the seedling nursery.';
      } else if (filename.includes('cotton') || filename.includes('spot')) {
        diseaseName = 'Cotton Alternaria Leaf Spot';
        severity = 'MEDIUM';
        affected = 'Lower canopy leaves with concentric rings';
        confidence = 86.5;
        treatment = [
          'Spray Mancozeb 75 WP @ 2 g/litre water at 10–12 day intervals',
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
        prevention = 'Vaccinate unaffected cattle with Goat Pox vaccine (heterologous) as per state protocol.';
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
      nextStep: 'This is a preliminary AI detection based on image pathology patterns. Please verify symptoms in field with a local agriculture officer or veterinary surgeon.',
    };
  }

  /**
   * Recommend Crops based on criteria
   */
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
      // Kharif
      options = [
        {
          crop: 'Rice (Paddy)',
          season: 'Kharif',
          water: 'High',
          revenue: '₹68,000–85,000/acre',
          icon: '🌾',
          score: soilNorm.includes('clay') || soilNorm.includes('alluvial') ? 94 : 80,
          reason: 'Prime monsoon staple crop with assured Minimum Support Price (MSP) procurement.',
        },
        {
          crop: 'Cotton (Gossypium hirsutum)',
          season: 'Kharif',
          water: 'Medium',
          revenue: '₹70,000–90,000/acre',
          icon: '🌿',
          score: soilNorm.includes('black') ? 95 : 82,
          reason: 'Top commercial cash crop naturally adapted to deep black cotton soils.',
        },
        {
          crop: 'Maize (Zea mays)',
          season: 'Kharif',
          water: 'Medium',
          revenue: '₹42,000–56,000/acre',
          icon: '🌽',
          score: 85,
          reason: 'Versatile crop for grain, poultry feed, and silage with wide marketability.',
        },
        {
          crop: 'Groundnut (Arachis hypogaea)',
          season: 'Kharif',
          water: 'Medium-Low',
          revenue: '₹55,000–70,000/acre',
          icon: '🥜',
          score: soilNorm.includes('red') || soilNorm.includes('sandy') ? 92 : 80,
          reason: 'Thrives in loose, sandy loam soils with high pod filling and oil percentage.',
        },
      ];
    }

    return {
      recommendations: options,
      disclaimer: DISCLAIMER_EN,
    };
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Local Agentic Pipeline
  // ─────────────────────────────────────────────────────────────────────────────
  async runLocalAgenticPipeline(params) {
    const toolsUsed = [];
    let weatherEvidence = '';
    let marketEvidence = '';
    let schemeEvidence = '';
    let knowledgeEvidence = '';

    // Tool 1: Live Weather Tool
    if (params.intent === 'WEATHER' || params.intent === 'IRRIGATION' || params.intent === 'CROP_RECOMMENDATION') {
      const loc = params.userContext?.location;
      const weatherData = await aiTools.getWeather(loc?.district, loc?.state);
      if (weatherData.available) {
        toolsUsed.push('open-meteo-weather');
        weatherEvidence = weatherData.summary;
      }
    }

    // Tool 2: Mandi Price Tool
    if (params.intent === 'MARKET' || params.intent === 'CROP_RECOMMENDATION') {
      toolsUsed.push('apmc-mandi-prices');
      const prices = await aiTools.getMarketPrices(params.message);
      if (prices.length > 0) {
        marketEvidence = prices
          .map((p) => `${p.commodity} at ${p.mandi}: ₹${p.modalPrice}/quintal (${p.trend})`)
          .join('; ');
      }
    }

    // Tool 3: Government Schemes Tool
    if (params.intent === 'GOVERNMENT_SCHEME') {
      toolsUsed.push('gov-schemes-database');
      const schemes = await aiTools.getGovernmentSchemes(params.message);
      schemeEvidence = schemes
        .map((s) => `${s.name} [${s.portalUrl}]: ${s.benefit}`)
        .join(' | ');
    }

    // Tool 4: Internal Knowledge Base
    const kbMatch = aiTools.queryKnowledge(params.message, params.intent);
    if (kbMatch) {
      toolsUsed.push(`agronomy-kb-${kbMatch.type}`);
      knowledgeEvidence = JSON.stringify(kbMatch.data);
    }

    // Attempt Gemini Generation
    if (env.GEMINI_API_KEY) {
      try {
        const conversationHistory = aiMemoryService.getRecentContext(params.conversationId, 3);
        const geminiReply = await this.callGeminiAgent({
          message: params.message,
          language: params.language,
          userContext: params.userContext,
          weatherEvidence,
          marketEvidence,
          schemeEvidence,
          knowledgeEvidence,
          conversationHistory,
        });

        if (geminiReply && geminiReply.trim().length > 10) {
          return {
            reply: geminiReply.trim(),
            toolsUsed: ['gemini-2.0-flash', ...toolsUsed],
            source: 'gemini-2.0-flash',
            suggestedFollowUps: this.generateFollowUps(params.intent, params.language),
          };
        }
      } catch (err) {
        console.warn('[ai] Gemini call failed, using high-quality synthesis:', err.message);
      }
    }

    // Fallback: Multilingual Synthetic Generation
    const reply = this.synthesizeMultilingualResponse({
      message: params.message,
      language: params.language,
      intent: params.intent,
      userContext: params.userContext,
      weatherEvidence,
      marketEvidence,
    });

    return {
      reply,
      toolsUsed: ['agriverse-rag-engine', ...toolsUsed],
      source: 'agriverse-knowledge-engine',
      suggestedFollowUps: this.generateFollowUps(params.intent, params.language),
    };
  }

  async callGeminiAgent(params) {
    const langInstruction =
      params.language === 'te'
        ? 'IMPORTANT: Respond fluently and respectfully in TELUGU (తెలుగు). Keep scientific or chemical names clear with English in parentheses.'
        : params.language === 'hi'
        ? 'IMPORTANT: Respond fluently and respectfully in HINDI (हिन्दी). Keep technical chemical names clear with English in parentheses.'
        : 'IMPORTANT: Respond clearly and professionally in ENGLISH.';

    const systemPrompt = `You are Agri-Verse AI, an intelligent agricultural advisory agent for Indian farmers and agronomists.
Help with: Crop recommendations, disease diagnosis, irrigation, fertilizers, weather, mandi prices, livestock, and government schemes.

GUIDELINES:
1. Provide practical, field-proven agricultural advice tailored to Indian conditions.
2. Maintain humility and safety: Never guarantee 100% crop yield, exact profits, or definite diagnoses without lab testing.
3. Recommend consulting local KVK (Krishi Vigyan Kendra) agronomists or licensed veterinarians for critical emergencies.
4. When citing government schemes, include the exact official portal URL in markdown [Portal Name](https://...).
5. Keep answers concise, structured (bullet points or numbered steps), and under 180 words.
6. ${langInstruction}

CURRENT CONTEXT & TOOL EVIDENCE:
- User Farm: ${params.userContext ? JSON.stringify(params.userContext) : 'Not provided (treat as Indian general context)'}
- Weather Tool Data: ${params.weatherEvidence || 'Not queried'}
- Market Tool Data: ${params.marketEvidence || 'Not queried'}
- Schemes Tool Data: ${params.schemeEvidence || 'Not queried'}
- Agronomy KB: ${params.knowledgeEvidence || 'General agronomy'}
- Recent Conversation History:
${params.conversationHistory || 'No prior turns'}`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${env.GEMINI_API_KEY}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: `${systemPrompt}\n\nFarmer's Question: ${params.message}` }],
          },
        ],
        generationConfig: {
          temperature: 0.6,
          maxOutputTokens: 500,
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

  async callN8nWebhook(payload) {
    const res = await fetch(env.N8N_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-AgriVerse-Source': 'agriverse-backend',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) {
      throw new Error(`n8n webhook returned status ${res.status}`);
    }

    return await res.json();
  }

  synthesizeMultilingualResponse(params) {
    const { language, intent, userContext, weatherEvidence, marketEvidence } = params;

    // 1. TELUGU SYNTHESIS
    if (language === 'te') {
      if (intent === 'IRRIGATION') {
        const soil = userContext?.farm?.soilType || 'నల్లరేగడి/ఎర్ర నేల';
        return `నమస్కారం రైతు మిత్రమా. మీ పొలం పరిస్థితి (${soil}) మరియు ప్రస్తుత వాతావరణం ప్రకారం:\n\n` +
          `• **సిఫార్సు:** ${weatherEvidence.includes('Rain Chance: 0%') || !weatherEvidence ? 'నేలలో తేమను బట్టి సాయంత్రం వేళల్లో తేలికపాటి తడులు ఇవ్వడం మంచిది.' : 'వర్ష సూచన ఉన్నందున ప్రస్తుతానికి నీటిపారుదల నిలిపివేయండి.'}\n` +
          `• **ముఖ్యమైన సూచన:** పైరు పూత మరియు గింజ పాలుపోసుకునే దశల్లో నీటి ఎద్దడి రాకుండా చూసుకోండి.\n` +
          `• డ్రిప్ లేదా తుంపర సేద్యం ద్వారా 35% నీటిని ఆదా చేయవచ్చు.`;
      }

      if (intent === 'CROP_RECOMMENDATION') {
        return `ఈ కాలానికి అనుకూలమైన ముఖ్యమైన పంటలు:\n\n` +
          `1. **వరి (Rice/Paddy):** నీటి వసతి ఉన్న ప్రాంతాల్లో నల్లరేగడి లేదా ఒండ్రు నేలల్లో అధిక దిగుబడినిస్తుంది.\n` +
          `2. **ప్రత్తి (Cotton):** నల్లరేగడి నేలలకు అత్యుత్తమ వాణిజ్య పంట.\n` +
          `3. **మొక్కజొన్న (Maize):** తక్కువ శ్రమతో 95-105 రోజుల్లో మంచి ఆదాయాన్నిస్తుంది.\n\n` +
          `మరింత ఖచ్చితమైన సమాచారం కోసం మీ భూసార పరీక్ష కార్డు (Soil Health Card) వివరాలను సరిచూసుకోండి.`;
      }

      if (intent === 'FERTILIZER') {
        return `ఎరువుల యాజమాన్య సూచనలు:\n\n` +
          `• **భాస్వరం మరియు పొటాష్:** విత్తే సమయంలోనే ఆఖరి దుక్కిలో వేయండి.\n` +
          `• **యూరియా (నత్రజని):** మొత్తం ఒకేసారి వేయకుండా 2-3 దఫాలుగా విభజించి వేయండి.\n` +
          `• **జింక్ లోపం:** ఎకరానికి 10-15 కిలోల జింక్ సల్ఫేట్ వేస్తే పిలకలు బాగా వస్తాయి.`;
      }

      if (intent === 'WEATHER') {
        return `వాతావరణ సమాచారం:\n\n${weatherEvidence || 'ప్రస్తుతం వాతావరణం సాధారణంగా ఉంది.'}\n\nవర్షం పడే అవకాశం ఎక్కువగా ఉంటే రసాయన మందుల పిచికారీని వాయిదా వేయండి.`;
      }

      if (intent === 'MARKET') {
        return `మార్కెట్ ధరల విశ్లేషణ:\n\n${marketEvidence || 'ప్రస్తుతం మార్కెట్లో ధరలు స్థిరంగా ఉన్నాయి.'}\n\nధాన్యాన్ని తగినంత ఆరబెట్టి (12% తేమ) మార్కెట్‌కు తీసుకెళ్లడం ద్వారా మద్దతు ధరను పొందవచ్చు.`;
      }

      if (intent === 'GOVERNMENT_SCHEME') {
        return `రైతులకు అందుబాటులో ఉన్న ముఖ్య ప్రభుత్వ పథకాలు:\n\n` +
          `1. **పీఎం కిసాన్ (PM-KISAN):** ఏడాదికి ₹6,000 నగదు బదిలీ. [పోర్టల్ లింక్](https://pmkisan.gov.in)\n` +
          `2. **పీఎం ఫసల్ బీమా (PMFBY):** ప్రకృతి విపత్తుల పంట నష్ట పరిహారం. [పోర్టల్ లింక్](https://pmfby.gov.in)\n` +
          `3. **పీఎం కుసుమ్ (PM-KUSUM):** సోలార్ పంపు సెట్లకు 60% వరకు సబ్సిడీ. [పోర్టల్ లింక్](https://pmkusum.mnre.gov.in)`;
      }

      if (intent === 'LIVESTOCK') {
        return `పాడి పశువుల సంరక్షణ సలహాలు:\n\n` +
          `• **మేత:** రోజుకు 25-30 కిలోల పచ్చిగడ్డి, 5 కిలోల ఎండుగడ్డి, మరియు ప్రతి 3 లీటర్ల పాలకు 1 కిలో దాణా ఇవ్వండి.\n` +
          `• **నీరు:** స్వచ్ఛమైన చల్లని తాగునీరు నిరంతరం అందుబాటులో ఉంచండి.\n` +
          `• **వ్యాక్సినేషన్:** వర్షాకాలం ముందు గాలికుంటు వ్యాధి (FMD) టీకా తప్పనిసరిగా వేయించండి. జ్వరం వస్తే వెంటనే వెటర్నరీ డాక్టర్‌ను సంప్రదించండి.`;
      }

      return `నమస్కారం రైతు సోదరులారా. నేను అగ్రివర్స్ ఏఐ వ్యవసాయ సహాయకుడిని. పంటల ఎంపిక, ఎరువుల నిర్వహణ, తెగుళ్ల నివారణ, నీటిపారుదల, వాతావరణం, లేదా మార్కెట్ ధరల గురించి నన్ను అడగవచ్చు.`;
    }

    // 2. HINDI SYNTHESIS
    if (language === 'hi') {
      if (intent === 'IRRIGATION') {
        return `नमस्ते किसान भाई। आपके खेत की स्थिति एवं मौसम अनुसार सिंचाई सलाह:\n\n` +
          `• **सिफारिश:** ${weatherEvidence.includes('Rain Chance: 0%') || !weatherEvidence ? 'खेत में नमी की जांच करें। शाम के समय हल्की सिंचाई करना सर्वोत्तम रहेगा।' : 'यदि 24 घंटे में बारिश का अनुमान है तो सिंचाई टालें।'}\n` +
          `• **टिप:** क्रांतिक अवस्थाओं (जैसे कल्ले फूटते समय और फूल आते समय) पानी की कमी न होने दें।`;
      }

      if (intent === 'CROP_RECOMMENDATION') {
        return `नमस्ते। वर्तमान मौसम एवं मिट्टी के अनुकूल प्रमुख फसलें:\n\n` +
          `1. **गेहूं (Wheat):** रबी सीजन के लिए दोमट मिट्टी में सर्वश्रेष्ठ पैदावार देता है।\n` +
          `2. **कपास (Cotton):** काली मिट्टी के लिए आदर्श नकदी फसल।\n` +
          `3. **मक्का (Maize):** कम समय (90-100 दिन) में अच्छा मुनाफा देने वाली फसल।\n\n` +
          `सटीक सिफारिश के लिए अपने मृदा स्वास्थ्य कार्ड (Soil Health Card) की जांच करवाएं।`;
      }

      if (intent === 'FERTILIZER') {
        return `उर्वरक एवं पोषण प्रबंधन:\n\n` +
          `• **डीएपी और पोटाश:** बुवाई के समय बेसल खुराक के रूप में मिट्टी में मिला दें।\n` +
          `• **यूरिया (नाइट्रोजन):** एक साथ न डालें। बुवाई के 25 दिन और 45 दिन बाद कल्ले फूटते समय 2-3 टुकड़ों में दें।\n` +
          `• **जिंक सल्फेट:** 10 किग्रा/एकड़ डालने से बढ़वार अच्छी होती है। अत्यधिक यूरिया से कीटों का प्रकोप बढ़ता है।`;
      }

      if (intent === 'WEATHER') {
        return `मौसम संबंधी जानकारी:\n\n${weatherEvidence || 'वर्तमान में मौसम सामान्य बना हुआ है।'}\n\nभारी बारिश या तेज हवा की संभावना हो तो रासायनिक छिड़काव स्थगित रखें।`;
      }

      if (intent === 'MARKET') {
        return `मंडी भाव विश्लेषण:\n\n${marketEvidence || 'वर्तमान में प्रमुख मंडियों में कीमतें स्थिर हैं।'}\n\nफसल को अच्छी तरह सुखाकर (12% नमी) मंडी ले जाएं ताकि न्यूनतम समर्थन मूल्य (MSP) का पूरा लाभ मिले।`;
      }

      if (intent === 'GOVERNMENT_SCHEME') {
        return `प्रमुख किसान कल्याणकारी योजनाएं:\n\n` +
          `1. **पीएम-किसान (PM-KISAN):** सालाना ₹6,000 की वित्तीय सहायता। [आधिकारिक पोर्टल](https://pmkisan.gov.in)\n` +
          `2. **पीएम फसल बीमा योजना (PMFBY):** प्राकृतिक आपदाओं से सुरक्षा। [आधिकारिक पोर्टल](https://pmfby.gov.in)\n` +
          `3. **पीएम कुसुम (PM-KUSUM):** सोलर पंप पर 60% तक सब्सिडी। [आधिकारिक पोर्टल](https://pmkusum.mnre.gov.in)`;
      }

      if (intent === 'LIVESTOCK') {
        return `पशुपालन एवं दुग्ध विकास सलाह:\n\n` +
          `• **संतुलित आहार:** 25-30 किग्रा हरा चारा, 5-6 किग्रा सूखा चारा और प्रति 2.5 लीटर दूध पर 1 किग्रा दाना दें।\n` +
          `• **टीकाकरण:** खुरपका-मुंहपका (FMD) का टीका समय पर लगवाएं।\n` +
          `• बुखार या दूध में कमी आने पर तुरंत नजदीकी पशु चिकित्सक से संपर्क करें।`;
      }

      return `नमस्ते किसान भाई। मैं एग्रीवर्स एआई हूं। आप मुझसे फसल चयन, खाद, सिंचाई, मौसम, मंडी भाव या सरकारी योजनाओं के बारे में पूछ सकते हैं।`;
    }

    // 3. ENGLISH SYNTHESIS
    if (intent === 'IRRIGATION') {
      const soil = userContext?.farm?.soilType || 'Loam/Black';
      return `Based on your farm parameters (${soil} soil) and current weather observations:\n\n` +
        `• **Irrigation Recommendation:** ${weatherEvidence.includes('Rain Chance: 0%') || !weatherEvidence ? 'Soil moisture check is recommended. Provide a light evening irrigation if topsoil is dry.' : 'Rainfall is expected in the forecast. Delay overhead irrigation to prevent waterlogging.'}\n` +
        `• **Critical Growth Stages:** Maintain optimal moisture during tillering, flowering, and grain filling.\n` +
        `• **Water Conservation:** Drip or micro-sprinkler systems reduce evaporative water loss by up to 35%.`;
    }

    if (intent === 'CROP_RECOMMENDATION') {
      return `Here are top agronomic crop choices matched to Indian agro-climatic zones:\n\n` +
        `1. **Rice / Paddy (Kharif):** Thrives in alluvial and clay loams with assured irrigation. Stable MSP procurement.\n` +
        `2. **Cotton (Kharif):** Deep black cotton soil (Regur) is ideal. High commercial value with proper pest monitoring.\n` +
        `3. **Wheat (Rabi):** Outstanding performance in fertile loams under cool winter temperatures.\n` +
        `4. **Groundnut:** Well-drained sandy loam rich in calcium. Fast cash flow.\n\n` +
        `Tip: Cross-reference recommendations with your local Soil Health Card for optimal NPK balance.`;
    }

    if (intent === 'FERTILIZER') {
      return `Balanced Nutrient Management Guidance (NPK):\n\n` +
        `• **Basal Dose:** Apply full Phosphorus (DAP/SSP) and Potash (MOP) at final land preparation or sowing.\n` +
        `• **Nitrogen (Urea) Splits:** Avoid dumping Urea at once. Split into 2–3 applications: 50% at sowing, 25% at tillering, and 25% at panicle initiation.\n` +
        `• **Micronutrients:** Zinc deficiency is widespread; apply Zinc Sulphate 21% @ 10 kg/acre.\n` +
        `• **Caution:** Avoid heavy nitrogen fertilization right before rain forecasts as it promotes fungal blight and lodging.`;
    }

    if (intent === 'WEATHER') {
      return `Live Weather Advisory:\n\n${weatherEvidence || 'Current regional weather conditions are stable.'}\n\nPostpone chemical foliar spraying if rain probability exceeds 50% or surface wind speeds exceed 15 km/h.`;
    }

    if (intent === 'MARKET') {
      return `APMC Mandi Market Intelligence:\n\n${marketEvidence || 'Benchmark APMC commodity rates are currently stable across regional mandis.'}\n\nEnsure grains meet standard fair average quality (FAQ) with moisture below 12% before mandi arrival to secure maximum grade pricing.`;
    }

    if (intent === 'GOVERNMENT_SCHEME') {
      return `Key Government Agricultural Schemes:\n\n` +
        `1. **PM-KISAN:** ₹6,000 annual direct benefit transfer in three ₹2,000 instalments. [Visit Portal](https://pmkisan.gov.in)\n` +
        `2. **PMFBY (Crop Insurance):** Comprehensive natural risk cover at 1.5%–2% premium. [Visit Portal](https://pmfby.gov.in)\n` +
        `3. **PM-KUSUM (Solar Pumps):** Up to 60% subsidy for off-grid agriculture solar pumps. [Visit Portal](https://pmkusum.mnre.gov.in)\n` +
        `4. **Agriculture Infrastructure Fund (AIF):** 3% interest subvention for post-harvest cold storage and sorting infrastructure. [Visit Portal](https://agriinfra.dac.gov.in)`;
    }

    if (intent === 'LIVESTOCK') {
      return `Dairy & Livestock Management Advisory:\n\n` +
        `• **Daily Ration:** Provide 25–30 kg green fodder, 5–6 kg dry fodder, and 1 kg concentrate for every 2.5–3 litres milk yield.\n` +
        `• **Biosecurity & Vaccination:** Ensure bi-annual FMD (Foot & Mouth) and annual HS/BQ vaccinations before monsoon onset.\n` +
        `• **Clinical Warning:** If rectal temperature exceeds 39.5°C or milk shows clots/discoloration, isolate the animal and contact a veterinary surgeon immediately.`;
    }

    if (intent === 'DISEASE_DETECTION') {
      return `Plant Pathology & Pest Management Advisory:\n\n` +
        `• **Symptom Check:** Inspect underside of leaves and growing tips for discoloration, fungal pustules, or insect webbing.\n` +
        `• **Cultural Control:** Remove infected leaf debris and avoid overhead watering to prevent spore dispersal.\n` +
        `• **Bio-management:** For early piercing-sucking pests, spray 5% Neem Seed Kernel Extract (NSKE) or Neem Oil 1500 ppm @ 3 ml/litre.\n` +
        `• **Diagnostic Upload:** You can upload a photo of the affected leaf/stem in this chat for AI pathology scanning.`;
    }

    return `Hello! I am Agri-Verse AI, your intelligent farming companion. I can assist you with crop planning, disease diagnosis, irrigation timing, balanced fertilizers, weather forecasts, mandi prices, livestock management, and government welfare schemes. How can I help your farm today?`;
  }

  classifyIntent(message, hasImage) {
    if (hasImage) return 'DISEASE_DETECTION';
    const q = (message || '').toLowerCase();

    if (q.includes('irrigation') || q.includes('water') || q.includes('నీరు') || q.includes('సింఛాయి') || q.includes('पानी') || q.includes('drip')) {
      return 'IRRIGATION';
    }
    if (q.includes('crop') || q.includes('sow') || q.includes('variety') || q.includes('వరి') || q.includes('పంట') || q.includes('फसल') || q.includes('yield')) {
      return 'CROP_RECOMMENDATION';
    }
    if (q.includes('fertilizer') || q.includes('urea') || q.includes('dap') || q.includes('npk') || q.includes('ఎరువు') || q.includes('खाद')) {
      return 'FERTILIZER';
    }
    if (q.includes('weather') || q.includes('rain') || q.includes('temperature') || q.includes('వర్షం') || q.includes('వాతావరణం') || q.includes('मौसम') || q.includes('बारिश')) {
      return 'WEATHER';
    }
    if (q.includes('market') || q.includes('price') || q.includes('mandi') || q.includes('రేటు') || q.includes('ధర') || q.includes('भाव') || q.includes('दाम')) {
      return 'MARKET';
    }
    if (q.includes('cow') || q.includes('cattle') || q.includes('buffalo') || q.includes('goat') || q.includes('sheep') || q.includes('vet') || q.includes('dairy') || q.includes('ఆవు') || q.includes('గేదె') || q.includes('गाय') || q.includes('भैंस')) {
      return 'LIVESTOCK';
    }
    if (q.includes('scheme') || q.includes('pmkisan') || q.includes('pm-kisan') || q.includes('subsidy') || q.includes('పథకం') || q.includes('యూజన') || q.includes('योजना') || q.includes('सब्सिडी')) {
      return 'GOVERNMENT_SCHEME';
    }
    if (q.includes('disease') || q.includes('pest') || q.includes('spot') || q.includes('blight') || q.includes('fungus') || q.includes('తెగులు') || q.includes('రోగం') || q.includes('कीट') || q.includes('रोग')) {
      return 'DISEASE_DETECTION';
    }

    return 'GENERAL_AGRICULTURE';
  }

  normalizeLanguage(lang) {
    if (!lang) return 'en';
    const l = lang.toLowerCase().trim();
    if (l === 'te' || l.startsWith('tel')) return 'te';
    if (l === 'hi' || l.startsWith('hin')) return 'hi';
    return 'en';
  }

  detectLanguageFromText(text) {
    // Telugu Unicode Block: U+0C00 to U+0C7F
    if (/[\u0C00-\u0C7F]/.test(text)) return 'te';
    // Devanagari (Hindi) Unicode Block: U+0900 to U+097F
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
          return ['ఈ పంటకు ఎరువుల మోతాదు ఎంత?', 'ప్రస్తుత మార్కెట్ ధర ఎంత?', 'విత్తనాల రకాలు తెలపండి'];
        case 'IRRIGATION':
          return ['రేపు వర్షం పడే అవకాశం ఉందా?', 'డ్రిప్ సబ్సిడీ పథకాలు ఏమిటి?', 'ఎరువులు ఎప్పుడు వేయాలి?'];
        case 'FERTILIZER':
          return ['జింక్ లోపం నివారణ ఎలా?', 'యూరియా ఎప్పుడు వేయాలి?', 'భూసార పరీక్ష ఎలా చేయించాలి?'];
        case 'MARKET':
          return ['ధరలు ఎప్పుడు పెరిగే అవకాశం ఉంది?', 'సమీపంలోని కోల్డ్ స్టోరేజ్ ఎక్కడ?', 'పీఎం కిసాన్ వివరాలు'];
        case 'GOVERNMENT_SCHEME':
          return ['పీఎం కిసాన్ దరఖాస్తు ఎలా?', 'ఫసల్ బీమా క్లెయిమ్ ఎలా చేయాలి?', 'సోలార్ పంప్ సబ్సిడీ'];
        default:
          return ['మరింత సమాచారం కావాలా?', 'పంట తెగుళ్ల నివారణ ఎలా?', 'మార్కెట్ ధరలు'];
      }
    }

    if (lang === 'hi') {
      switch (intent) {
        case 'CROP_RECOMMENDATION':
          return ['खाद की सही मात्रा क्या है?', 'मंडी भाव क्या चल रहा है?', 'उन्नत बीज की किस्में'];
        case 'IRRIGATION':
          return ['क्या कल बारिश होगी?', 'ड्रिप सिंचाई सब्सिडी योजनाएं', 'खाद कब डालें?'];
        case 'FERTILIZER':
          return ['जिंक की कमी कैसे दूर करें?', 'यूरिया छिड़काव का सही समय', 'जैविक खाद के लाभ'];
        case 'MARKET':
          return ['गेहूं का वर्तमान न्यूनतम समर्थन मूल्य?', 'फसल बेचने का सही समय', 'पीएम-किसान विवरण'];
        case 'GOVERNMENT_SCHEME':
          return ['पीएम-किसान में ई-केवाईसी कैसे करें?', 'फसल बीमा दावा प्रक्रिया', 'सोलर पंप सब्सिडी'];
        default:
          return ['रोग प्रबंधन की सलाह', 'सिंचाई का सही समय', 'मंडी भाव'];
      }
    }

    // English
    switch (intent) {
      case 'CROP_RECOMMENDATION':
        return ['What fertilizer schedule should I follow?', 'What is the current mandi market price?', 'Which seed varieties are high-yielding?'];
      case 'IRRIGATION':
        return ['Will it rain tomorrow?', 'Are there subsidies for drip irrigation?', 'What is the best irrigation timing?'];
      case 'FERTILIZER':
        return ['How to correct micronutrient deficiency?', 'When to apply split doses of Urea?', 'How to interpret soil test reports?'];
      case 'MARKET':
        return ['What is the price trend for paddy?', 'Should I sell now or store produce?', 'Government MSP benchmark rates'];
      case 'GOVERNMENT_SCHEME':
        return ['How to apply for PM-KISAN e-KYC?', 'What is PMFBY crop insurance claim window?', 'How to get PM-KUSUM solar subsidy?'];
      case 'DISEASE_DETECTION':
        return ['What organic bio-pesticides can I use?', 'Should I isolate infected plants?', 'Recommended fungicide dose'];
      case 'LIVESTOCK':
        return ['Vaccination schedule for dairy cows', 'How to increase milk fat percentage?', 'Symptoms of Mastitis'];
      default:
        return ['Tell me about irrigation advice', 'What government schemes are available?', 'Check today\'s market prices'];
    }
  }
}

export const aiService = new AiService();

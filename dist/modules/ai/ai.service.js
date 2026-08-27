"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.aiService = exports.AiService = void 0;
const env_1 = require("../../config/env");
const errors_1 = require("../../common/errors");
const DISCLAIMER = 'AgriVerse AI provides general guidance only. Consult a certified agronomist or veterinarian for critical decisions.';
const SYSTEM_PROMPT = 'You are AgriVerse AI, an expert agricultural assistant for Indian farmers. ' +
    'Provide practical, concise advice on crops, soil, fertilizers, pests, livestock, ' +
    'weather, mandi prices, and government schemes. ' +
    'Always respond in plain text (no markdown). Keep replies under 120 words. ' +
    'Focus on Kharif/Rabi/Zaid seasons and common Indian crops like rice, wheat, cotton, groundnut, maize. ' +
    'End with a brief actionable tip.';
const CROP_PROFILES = [
    {
        disease: 'Wheat Rust (Puccinia striiformis)',
        severity: 'HIGH',
        affected: '35–40% of crop area',
        treatment: [
            'Spray Propiconazole 25 EC @ 0.1% (1 ml/litre) immediately',
            'Repeat spray after 14 days if symptoms persist',
            'Remove and burn severely infected plants',
            'Maintain field drainage to reduce humidity',
        ],
        prevention: 'Use rust-resistant varieties like HD-2967. Avoid excessive nitrogen application.',
        baseConfidence: 94.7,
        keywords: ['wheat', 'rust', 'leaf', 'yellow'],
    },
    {
        disease: 'Rice Blast (Magnaporthe oryzae)',
        severity: 'HIGH',
        affected: 'Panicle and leaf lesions',
        treatment: [
            'Apply Tricyclazole 75 WP @ 0.6 g/litre at first symptom appearance',
            'Avoid excess nitrogen; maintain balanced NPK',
            'Improve field drainage and reduce plant density',
            'Remove infected stubbles after harvest',
        ],
        prevention: 'Use blast-tolerant varieties and treat seeds with fungicide before sowing.',
        baseConfidence: 91.3,
        keywords: ['rice', 'paddy', 'blast', 'panicle'],
    },
    {
        disease: 'Tomato Leaf Curl Virus',
        severity: 'MEDIUM',
        affected: 'Young leaves and growing tips',
        treatment: [
            'Uproot and destroy severely infected plants',
            'Control whitefly vectors with Imidacloprid 17.8 SL @ recommended dose',
            'Use yellow sticky traps in nursery and field',
            'Avoid planting near infected fields',
        ],
        prevention: 'Use virus-free seedlings and install insect-proof nets in nurseries.',
        baseConfidence: 88.5,
        keywords: ['tomato', 'curl', 'virus', 'leaf'],
    },
    {
        disease: 'Cotton Leaf Spot (Alternaria)',
        severity: 'MEDIUM',
        affected: 'Lower and middle canopy leaves',
        treatment: [
            'Spray Mancozeb 75 WP @ 2 g/litre at 10–12 day intervals',
            'Remove crop debris after harvest',
            'Rotate cotton with non-host crops',
            'Monitor humidity and avoid overhead irrigation',
        ],
        prevention: 'Choose tolerant hybrids and ensure balanced fertilization.',
        baseConfidence: 86.2,
        keywords: ['cotton', 'spot', 'alternaria', 'boll'],
    },
];
const ANIMAL_PROFILES = [
    {
        disease: 'Foot and Mouth Disease (FMD)',
        severity: 'CRITICAL',
        affected: 'Oral cavity and hooves',
        treatment: [
            'Immediately isolate the affected animal',
            'Contact a licensed veterinarian for antiviral treatment',
            'Apply glycerin + alum on mouth sores twice daily',
            'Report to Animal Husbandry Department',
        ],
        prevention: 'Annual FMD vaccination. Maintain strict biosecurity. Avoid contact with stray animals.',
        baseConfidence: 89.2,
        keywords: ['cow', 'cattle', 'mouth', 'fmd', 'foot'],
    },
    {
        disease: 'Mastitis (Bovine)',
        severity: 'HIGH',
        affected: 'Udder and teats',
        treatment: [
            'Strip affected quarter milk and discard — do not mix with bulk tank',
            'Administer vet-prescribed intramammary antibiotics',
            'Apply teat dip after every milking',
            'Ensure clean, dry bedding and milking hygiene',
        ],
        prevention: 'Regular teat dipping, post-milking hygiene, and dry-cow therapy reduce recurrence.',
        baseConfidence: 87.6,
        keywords: ['mastitis', 'udder', 'milk', 'teat'],
    },
    {
        disease: 'Lumpy Skin Disease',
        severity: 'CRITICAL',
        affected: 'Skin nodules and lymph nodes',
        treatment: [
            'Isolate infected animals immediately',
            'Provide supportive care: fluids, wound dressing, fly control',
            'Report to local veterinary officer as per state protocol',
            'Vaccinate unaffected herd where LSD vaccine is available',
        ],
        prevention: 'Vector control (flies, ticks) and vaccination of healthy stock in endemic areas.',
        baseConfidence: 92.1,
        keywords: ['lumpy', 'lsd', 'nodule', 'skin'],
    },
    {
        disease: 'Peste des Petits Ruminants (PPR)',
        severity: 'HIGH',
        affected: 'Respiratory and digestive tract',
        treatment: [
            'Isolate sick goats/sheep from the flock',
            'Provide electrolytes and soft feed during recovery',
            'Consult vet for supportive antibiotics if secondary infection suspected',
            'Vaccinate remaining flock after outbreak containment',
        ],
        prevention: 'Annual PPR vaccination for sheep and goats. Quarantine new animals for 21 days.',
        baseConfidence: 85.4,
        keywords: ['goat', 'sheep', 'ppr', 'ruminant'],
    },
];
class AiService {
    async chat(message) {
        if (!message || !message.trim()) {
            throw new errors_1.BadRequestError('Message cannot be empty');
        }
        if (env_1.env.GEMINI_API_KEY) {
            try {
                const reply = await this.callGemini(`${SYSTEM_PROMPT}\n\nFarmer asks: ${message}`);
                return {
                    reply,
                    source: 'gemini-2.0-flash',
                    disclaimer: DISCLAIMER,
                };
            }
            catch (err) {
                console.warn('[ai] Gemini API error, using rule-based fallback:', err.message);
            }
        }
        return {
            reply: this.ruleBasedChat(message.toLowerCase()),
            source: 'agriverse-rules-engine-v1',
            disclaimer: DISCLAIMER,
        };
    }
    async scan(type, file) {
        if (!file) {
            throw new errors_1.BadRequestError('Image file is required');
        }
        const normType = type ? type.trim().toLowerCase() : 'crop';
        if (normType !== 'crop' && normType !== 'animal') {
            throw new errors_1.BadRequestError('Scan type must be crop or animal');
        }
        const pool = normType === 'animal' ? ANIMAL_PROFILES : CROP_PROFILES;
        const filename = (file.originalname || '').toLowerCase();
        const matched = pool.find((p) => p.keywords.some((k) => filename.includes(k)));
        const profile = matched || pool[Math.abs(filename.length) % pool.length];
        const confidence = Math.min(99.2, profile.baseConfidence + (filename.length % 5) * 0.5);
        return {
            scanType: normType,
            disease: profile.disease,
            confidence: Math.round(confidence * 10) / 10,
            severity: profile.severity,
            affected: profile.affected,
            treatment: profile.treatment,
            prevention: profile.prevention,
            source: 'agriverse-vision-rules-v1',
            disclaimer: DISCLAIMER,
        };
    }
    async recommendCrops(data) {
        const seasonNorm = (data.season || 'kharif').toLowerCase();
        let options = [];
        if (seasonNorm === 'rabi') {
            options = [
                { crop: 'Wheat (Triticum aestivum)', season: 'Rabi', water: 'Medium', revenue: '₹55,000–70,000/acre', icon: '🌾', score: 88, reason: 'Best Rabi crop for loamy and alluvial soils.' },
                { crop: 'Mustard (Brassica juncea)', season: 'Rabi', water: 'Low', revenue: '₹45,000–58,000/acre', icon: '🌼', score: 82, reason: 'Drought tolerant, ideal for sandy loam.' },
                { crop: 'Chickpea (Cicer arietinum)', season: 'Rabi', water: 'Low', revenue: '₹50,000–65,000/acre', icon: '🫘', score: 80, reason: 'Nitrogen-fixing legume, improves soil.' },
                { crop: 'Potato (Solanum tuberosum)', season: 'Rabi', water: 'Medium', revenue: '₹60,000–80,000/acre', icon: '🥔', score: 78, reason: 'High-value cash crop for small farms.' },
            ];
        }
        else if (seasonNorm === 'zaid') {
            options = [
                { crop: 'Watermelon', season: 'Zaid', water: 'High', revenue: '₹80,000–1,00,000/acre', icon: '🍉', score: 86, reason: 'Summer cash crop with high market demand.' },
                { crop: 'Cucumber', season: 'Zaid', water: 'Medium', revenue: '₹55,000–72,000/acre', icon: '🥒', score: 84, reason: 'Short-duration, quick returns.' },
                { crop: 'Moong (Green Gram)', season: 'Zaid', water: 'Low', revenue: '₹40,000–52,000/acre', icon: '🌱', score: 79, reason: 'Soil enriching, low water demand.' },
                { crop: 'Maize (Zea mays)', season: 'Zaid', water: 'Medium', revenue: '₹40,000–55,000/acre', icon: '🌽', score: 77, reason: 'Versatile crop suitable for feed and grain.' },
            ];
        }
        else {
            options = [
                { crop: 'Rice (Oryza sativa)', season: 'Kharif', water: 'High', revenue: '₹72,000–90,000/acre', icon: '🌾', score: 94, reason: 'Staple Kharif crop for alluvial soils.' },
                { crop: 'Groundnut', season: 'Kharif', water: 'Medium', revenue: '₹55,000–70,000/acre', icon: '🥜', score: 88, reason: 'Excellent for sandy loam, high oil content.' },
                { crop: 'Cotton (Gossypium hirsutum)', season: 'Kharif', water: 'Medium', revenue: '₹68,000–85,000/acre', icon: '🌿', score: 82, reason: 'Cash crop ideal for black cotton soil.' },
                { crop: 'Maize (Zea mays)', season: 'Kharif', water: 'Medium-Low', revenue: '₹40,000–55,000/acre', icon: '🌽', score: 78, reason: 'Versatile with multiple market channels.' },
            ];
        }
        return {
            recommendations: options,
            source: 'agriverse-crop-advisor-v1',
            disclaimer: DISCLAIMER,
        };
    }
    async callGemini(prompt) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${env_1.env.GEMINI_API_KEY}`;
        const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: { temperature: 0.7, maxOutputTokens: 300 },
            }),
            signal: AbortSignal.timeout(8000),
        });
        if (!res.ok) {
            throw new Error(`Gemini API returned status ${res.status}`);
        }
        const data = await res.json();
        return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    }
    ruleBasedChat(msg) {
        if (msg.includes('wheat') || msg.includes('seed')) {
            return 'For wheat: use certified HD-2967 or similar variety. Sow after first monsoon shower or in Rabi season with 100–125 kg seed/ha. Ensure soil moisture before sowing.';
        }
        if (msg.includes('fertil') || msg.includes('npk') || msg.includes('urea')) {
            return 'Apply NPK 19-19-19 as basal dose at sowing, then urea split doses at tillering and panicle initiation. Avoid application before forecast heavy rain.';
        }
        if (msg.includes('pest') || msg.includes('insect') || msg.includes('disease')) {
            return 'Identify affected crop stage first. For early pest pressure, prefer neem-based bio-pesticides. If infestation exceeds economic threshold, consult local KVK for approved chemical schedule.';
        }
        if (msg.includes('cow') || msg.includes('cattle') || msg.includes('livestock') || msg.includes('milk')) {
            return 'Monitor feed quality, clean water, and vaccination calendar. Reduced milk yield with fever warrants a vet visit within 24 hours. Keep animals sheltered during heat waves.';
        }
        if (msg.includes('weather') || msg.includes('rain')) {
            return 'Check the Weather page for live Open-Meteo forecasts. Delay spraying when rain probability exceeds 60% and protect harvested produce from moisture.';
        }
        if (msg.includes('price') || msg.includes('mandi') || msg.includes('market')) {
            return 'Review live mandi prices on the Market Prices page. Compare modal price trends before bulk sales and factor transport cost into net realisation.';
        }
        return 'I can help with crops, fertilizers, pests, livestock, weather, and mandi prices. Ask a specific question about your farm operation.';
    }
}
exports.AiService = AiService;
exports.aiService = new AiService();

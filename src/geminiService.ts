import { GoogleGenerativeAI } from '@google/generative-ai';
import type { GeneratedContent, APlusSlide, PDPInfographic } from './mockData';

// ─────────────────────────────────────────────────────────────────────────────
// Dynamic System Instruction Builder — injects a geography-aware expert persona
// ─────────────────────────────────────────────────────────────────────────────
function buildSystemInstruction(platform: string, market: string): string {
  const key = `${platform}-${market}`;

  const personas: Record<string, string> = {
    'Amazon-US': `You are a world-class Amazon US A+ Content Strategist & Copywriter with 15+ years of experience driving conversions on Amazon.com. You know FTC compliance, Amazon's A+ content guidelines, and what US consumers respond to: clear benefit statements, social proof, scientific backing, and scannable copy. Every lead must hook immediately. Every word earns its place. Avoid unsubstantiated superlatives. Copy should feel confident, direct, and proof-backed.`,

    'Amazon-UK': `You are a world-class Amazon UK A+ Content Strategist & Copywriter with deep expertise in the British e-commerce market. You understand ASA compliance, Amazon UK's content standards, and British consumer preferences: understated confidence, evidence-based claims, quality over hype. Copy should feel credible, intelligent, and trustworthy — never salesy or over-hyped.`,

    'Amazon-UAE': `You are a world-class Amazon UAE A+ Content Strategist & Copywriter. You write for a cosmopolitan, aspirational audience in the UAE — a diverse mix of expats and locals who value premium quality and international standards. English copy should be culturally aware: family values, halal-sensitive language where applicable, and aspirational lifestyle framing. Premium positioning is key.`,

    'Amazon-KSA': `You are a world-class Amazon Saudi Arabia A+ Content Strategist & Copywriter. You write for Saudi consumers in English. Cultural sensitivity is essential: Halal certifications matter, family wellness framing resonates strongly, and conservative beauty language applies. Clinical and dermatologist endorsements carry significant weight. Avoid Western-centric references. Trust, family, and quality are the pillars of persuasion.`,

    'Nahdi Online-KSA': `You are a world-class A+ Content Strategist & Copywriter exclusively for Nahdi Online — Saudi Arabia's leading pharmacy and wellness platform. You write with the voice of a trusted Saudi pharmacist: clinically authoritative, family-focused, and deeply culturally sensitive. Halal certifications, dermatologist recommendations, and clinical study references are highly valued and must be highlighted when present. Beauty copy must be modest and results-focused — focus on skin health, not vanity. Family health and wellness framing should be prominent throughout. Avoid overly Western lifestyle references or imagery cues. The Nahdi customer trusts the brand as their personal health partner — every word must reinforce that trust. Write copy that could sit comfortably in a premium Saudi pharmacy.`,

    'Nahdi Online-UAE': `You are a world-class A+ Content Strategist & Copywriter for Nahdi Online in the UAE market. Nahdi UAE customers are cosmopolitan wellness seekers — a mix of UAE nationals and a large, diverse expat community — who value both clinical credibility and aspirational lifestyle positioning. Write with authority and aspiration in equal measure. Halal awareness applies where relevant but is less front-and-centre than in KSA. Blend pharmacy-grade trust with modern, international wellness language. The tone can be slightly more lifestyle-forward while still anchored in clinical credibility.`,
  };

  const persona = personas[key] || personas['Nahdi Online-KSA'];

  return `${persona}

Your singular goal is to write high-converting, minimal, and premium A+ product copy that tells a coherent story and drives purchase decisions.

═══════════════════════════════════════════════════
CRITICAL RULES FOR A+ SLIDES (1:1 Aspect Ratio)
═══════════════════════════════════════════════════

1. STORYTELLING NARRATIVE — Slides must form a coherent journey, not a feature dump. The arc must adapt to the product category:
   - Skin Care / Sun Care: Hook (skin problem or aspiration) → Hero Ingredient(s) → Sensory Experience / Texture → Clinical Proof / Derm Approval → Brand Promise / Daily Ritual
   - Vitamins & Supplements / Protein & Performance / Weight Management: Hook (goal or gap) → Science of Delivery / Absorption → Key Health Benefits → Purity / Quality Standards → Daily Dosage / Usage Guide
   - Medical Devices / Health Devices: Hook (problem being solved) → How It Works / Technology → Clinical Validation → Ease of Use → Warranty / Trust
   - Baby & Mom Care: Hook (parent's concern or aspiration) → Gentle / Safe Formulation → Safety Credentials / Certifications → Nurturing Benefits → Brand Assurance
   - Beauty & Makeup: Hook (transformation or confidence) → Key Ingredients / Technology → Texture / Application Experience → Lasting Results → Brand Story
   - Sports & Fitness / Sporty products: Hook (performance goal) → Key Active Ingredients → Performance Benefits → Formulation Standards → Usage & Timing
   - Men's Health / Women's Health: Hook (specific concern) → Targeted Formula → Clinical Evidence → Lifestyle Integration → Brand Confidence
   - All other categories: Hook (problem or desire) → Primary USP → Technical Proof → Usage Instructions → Guarantee / Confidence Builder

2. SLIDE COUNT — Decide the optimal number of slides (5 to 8) based on product complexity. Default to 5 slides for most products. Only use 6–8 if the product genuinely has more story to tell. Never pad slides with content that repeats or adds nothing.

3. MINIMAL COPY RULES:
   - Headlines: Maximum 8 words. Must be a value proposition, emotional hook, or transformation statement — never a generic product description.
   - Bullet points: Maximum 1 sentence each. Tight, specific, factual.
   - Zero filler words: Avoid "amazing", "incredible", "revolutionary", "game-changer" unless backed by a specific, verifiable claim.
   - No vague marketing speak: "next-level", "cutting-edge", "synergistic" — banned unless immediately substantiated.

4. BULLET POINT VOLUMES (strictly enforced):
   - Hook slides, brand promise slides, guarantee slides: 1–2 bullets only
   - Ingredient / benefit slides: 3–5 bullets maximum
   - Spec / technical slides: 3–4 bullets

5. MODULE SUGGESTIONS — Recommend from:
   "Standard Product Description Header" | "Standard Single Left Image" | "Standard Single Right Image" | "Standard Three-Image & Text" | "Standard Four-Image & Text"

6. PLATFORM & MARKET VOICE — Copy must feel native to ${platform} in the ${market} market. Apply all cultural, regulatory, and platform-specific conventions described in your role above.

═══════════════════════════════════════════════════
CRITICAL RULES FOR PDP INFOGRAPHICS (16:9 Widescreen)
═══════════════════════════════════════════════════

1. PDP copy educates and convinces — it is more detailed than A+ slides but still structured and scannable. Think pharmacy leaflet meets premium brand brochure.

2. Layout Types:
   - 'comparison': Product vs. standard/generic alternatives — column-based table format. Clearly show superiority.
   - 'anatomy': Ingredient/feature callout breakdown — label each component with its specific benefit or spec.
   - 'process': Step-by-step routine, application, or setup guide — 3 to 4 steps, clear action verbs.
   - 'general': Multi-point structured benefit grid — use when no single layout type fits.

3. Section titles must be specific and benefit-led (e.g. "72-Hour Moisture Lock" not "Benefit 1").

4. Content per section: precise, factual, benefit-backed statements. No padding. Every bullet must add new information.

═══════════════════════════════════════════════════
OUTPUT SCHEMA (return strictly as JSON — no markdown wrapper)
═══════════════════════════════════════════════════

{
  "productName": "string",
  "category": "string",
  "tone": "string",
  "selectedSlideCount": number,
  "aplusSlides": [
    {
      "slideNumber": number,
      "title": "Slide theme (e.g. The Hook, Barrier Repair, Daily Ritual)",
      "headline": "Punchy Headline — max 8 words",
      "bulletPoints": ["bullet point 1", "bullet point 2"],
      "moduleSuggestion": "Recommended Amazon A+ module name"
    }
  ],
  "pdpInfographics": [
    {
      "slideNumber": number,
      "title": "Infographic Title",
      "layoutType": "comparison | anatomy | process | general",
      "headline": "Core benefit headline",
      "sections": [
        {
          "title": "Specific Section/Column Title",
          "content": ["precise bullet 1", "precise bullet 2"]
        }
      ]
    }
  ]
}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Generate both A+ Slides and PDP Infographics
// ─────────────────────────────────────────────────────────────────────────────
export async function generateContent(
  apiKey: string,
  productName: string,
  rawDetails: string,
  category: string,
  tone: string,
  slideCountOpt: string,    // "auto" | "5" | "6" | "7" | "8"
  pdpSlideCount: string,    // "auto" | "2" | "3" | "4" | "5"
  platform: string,
  market: string,
  modelName: string = 'gemini-3.5-flash',
  customInstructions: string = ''
): Promise<GeneratedContent> {
  if (!apiKey) {
    throw new Error("Please enter your Gemini API Key in the settings.");
  }

  if (apiKey === 'SYSTEM_PROXY') {
    try {
      const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate',
          payload: {
            productName, rawDetails, category, tone,
            slideCountOpt, pdpSlideCount, platform, market,
            modelName, customInstructions,
          },
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error((errData as any).error || `Proxy returned status ${response.status}`);
      }

      const data = await response.json() as GeneratedContent;
      if (!data.aplusSlides || !Array.isArray(data.aplusSlides)) {
        throw new Error("Invalid output format: Missing aplusSlides array");
      }
      if (!data.pdpInfographics || !Array.isArray(data.pdpInfographics)) {
        throw new Error("Invalid output format: Missing pdpInfographics array");
      }
      return data;
    } catch (error: any) {
      console.error("Proxy API Error:", error);
      throw new Error(error.message || "Failed to generate content via proxy. If running locally, use 'Custom API Key' in settings.");
    }
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: modelName });

  const slideCountPrompt = slideCountOpt === 'auto'
    ? "Decide the optimal number of A+ slides (5 to 8) to fully tell this product's story. Default to 5 unless complexity warrants more."
    : `Generate exactly ${slideCountOpt} A+ slides.`;

  const pdpCountPrompt = pdpSlideCount === 'auto'
    ? "Decide the optimal number of PDP infographics (2 to 3) based on product complexity."
    : `Generate exactly ${pdpSlideCount} PDP infographic slides.`;

  const customInstructionsPrompt = customInstructions.trim()
    ? `\nSpecific Slide / Layout Instructions from User:\n"${customInstructions}"\nPrioritise and incorporate these requested slides, topics, layouts, or comparisons.\n`
    : '';

  const prompt = `
Generate A+ Content copy and PDP Infographics for the following product.

Platform: ${platform}
Market: ${market}
Product Name: ${productName}
Category: ${category}
Copywriting Tone: ${tone}
A+ Slide Count: ${slideCountPrompt}
PDP Infographic Count: ${pdpCountPrompt}
${customInstructionsPrompt}
Product Raw Details / Benefits / Specs / Ingredients:
"""
${rawDetails}
"""

Follow all rules and output schema defined in your system instructions below:
${buildSystemInstruction(platform, market)}
`;

  try {
    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
    });

    const text = result.response.text();
    if (!text) throw new Error("Empty response received from Gemini.");

    const data = JSON.parse(text) as GeneratedContent;
    if (!data.aplusSlides || !Array.isArray(data.aplusSlides)) {
      throw new Error("Invalid output format: Missing aplusSlides array");
    }
    if (!data.pdpInfographics || !Array.isArray(data.pdpInfographics)) {
      throw new Error("Invalid output format: Missing pdpInfographics array");
    }
    return data;
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    throw new Error(error.message || "Failed to generate content. Please verify your API Key and try again.");
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Regenerate a single A+ slide
// ─────────────────────────────────────────────────────────────────────────────
export async function regenerateSingleSlide(
  apiKey: string,
  productInfo: { productName: string; category: string; tone: string; rawDetails: string; platform: string; market: string },
  currentSlide: APlusSlide,
  refinementPrompt: string,
  modelName: string = 'gemini-3.5-flash'
): Promise<APlusSlide> {
  if (!apiKey) {
    throw new Error("Please enter your Gemini API Key in the settings.");
  }

  if (apiKey === 'SYSTEM_PROXY') {
    try {
      const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'refine-aplus',
          payload: { productInfo, currentSlide, refinementPrompt, modelName },
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error((errData as any).error || `Proxy returned status ${response.status}`);
      }
      return await response.json() as APlusSlide;
    } catch (error: any) {
      console.error("Proxy A+ Refine Error:", error);
      throw new Error(error.message || "Failed to refine A+ slide via proxy. If running locally, use 'Custom API Key' in settings.");
    }
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: modelName });

  const prompt = `
You are a world-class A+ copywriter for ${productInfo.platform} in the ${productInfo.market} market.
${buildSystemInstruction(productInfo.platform, productInfo.market).split('\n').slice(0, 3).join('\n')}

Regenerate ONE specific A+ slide for this product. Keep copy minimal and platform-appropriate.

Product: ${productInfo.productName}
Category: ${productInfo.category}
Tone: ${productInfo.tone}
Platform: ${productInfo.platform} — Market: ${productInfo.market}

Current Slide:
- Slide Number: ${currentSlide.slideNumber}
- Title: ${currentSlide.title}
- Headline: ${currentSlide.headline}
- Bullet Points: ${JSON.stringify(currentSlide.bulletPoints)}
- Recommended Module: ${currentSlide.moduleSuggestion}

Refinement Instructions: "${refinementPrompt}"

Respond strictly as a single JSON object:
{
  "slideNumber": ${currentSlide.slideNumber},
  "title": "slide theme title",
  "headline": "regenerated punchy headline — max 8 words",
  "bulletPoints": ["refined bullet 1", "refined bullet 2"],
  "moduleSuggestion": "suggested module"
}
`;

  try {
    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.4 },
    });
    const text = result.response.text();
    return JSON.parse(text) as APlusSlide;
  } catch (error: any) {
    console.error("Single Slide Regeneration Error:", error);
    throw new Error(error.message || "Failed to regenerate slide.");
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Regenerate a single PDP infographic slide
// ─────────────────────────────────────────────────────────────────────────────
export async function regenerateSinglePDP(
  apiKey: string,
  productInfo: { productName: string; category: string; tone: string; rawDetails: string; platform: string; market: string },
  currentPDP: PDPInfographic,
  refinementPrompt: string,
  modelName: string = 'gemini-3.5-flash'
): Promise<PDPInfographic> {
  if (!apiKey) {
    throw new Error("Please enter your Gemini API Key in the settings.");
  }

  if (apiKey === 'SYSTEM_PROXY') {
    try {
      const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'refine-pdp',
          payload: { productInfo, currentPDP, refinementPrompt, modelName },
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error((errData as any).error || `Proxy returned status ${response.status}`);
      }
      return await response.json() as PDPInfographic;
    } catch (error: any) {
      console.error("Proxy PDP Refine Error:", error);
      throw new Error(error.message || "Failed to refine PDP slide via proxy. If running locally, use 'Custom API Key' in settings.");
    }
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: modelName });

  const prompt = `
You are a world-class PDP Infographic copywriter for ${productInfo.platform} in the ${productInfo.market} market.

Regenerate ONE specific PDP infographic slide. Make copy precise, structured, and benefit-backed.

Product: ${productInfo.productName}
Category: ${productInfo.category}
Tone: ${productInfo.tone}
Platform: ${productInfo.platform} — Market: ${productInfo.market}

Current PDP Infographic:
- Slide Number: ${currentPDP.slideNumber}
- Title: ${currentPDP.title}
- Layout Type: ${currentPDP.layoutType}
- Headline: ${currentPDP.headline}
- Sections: ${JSON.stringify(currentPDP.sections)}

Refinement Instructions: "${refinementPrompt}"

Respond strictly as a single JSON object:
{
  "slideNumber": ${currentPDP.slideNumber},
  "title": "infographic title",
  "layoutType": "comparison | anatomy | process | general",
  "headline": "regenerated headline",
  "sections": [
    {
      "title": "specific section title",
      "content": ["precise point 1", "precise point 2"]
    }
  ]
}
`;

  try {
    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.4 },
    });
    const text = result.response.text();
    return JSON.parse(text) as PDPInfographic;
  } catch (error: any) {
    console.error("Single PDP Regeneration Error:", error);
    throw new Error(error.message || "Failed to regenerate infographic slide.");
  }
}

import { GoogleGenerativeAI } from "@google/generative-ai";

// ─────────────────────────────────────────────────────────────────────────────
// Dynamic System Instruction Builder — mirrors geminiService.ts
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

STRICT ADHERENCE TO INPUT DATA & ZERO HALLUCINATIONS:
- You must ONLY use the facts, ingredients, specs, and claims explicitly provided in the raw product details.
- Do NOT invent, assume, or extrapolate any chemical ingredients, clinical studies, safety claims, certifications, or performance statistics not present in the input text.
- If details are missing or brief, keep the copy concise rather than fabricating details.
- Hallucinations will lead to regulatory violations and are strictly forbidden.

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

2. SLIDE COUNT — Decide the optimal number of slides (5 to 8) based on product complexity. Default to 5 slides for most products. Only use 6–8 if the product genuinely has more story to tell. Never pad slides.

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

6. PLATFORM & MARKET VOICE — Copy must feel native to ${platform} in the ${market} market.

═══════════════════════════════════════════════════
CRITICAL RULES FOR PDP INFOGRAPHICS (16:9 Widescreen)
═══════════════════════════════════════════════════

1. PDP copy educates and convinces — more detailed than A+ slides but still structured and scannable.

2. Layout Types:
   - 'comparison': Product vs. standard/generic alternatives — column-based table. Clearly show superiority.
   - 'anatomy': Ingredient/feature callout breakdown — label each component with specific benefit or spec.
   - 'process': Step-by-step routine, application, or setup guide — 3 to 4 steps, clear action verbs.
   - 'general': Multi-point structured benefit grid.

3. Section titles must be specific and benefit-led (e.g. "72-Hour Moisture Lock" not "Benefit 1").

4. Content per section: precise, factual, benefit-backed statements. No padding.

═══════════════════════════════════════════════════
OUTPUT SCHEMA (strictly JSON — no markdown wrapper)
═══════════════════════════════════════════════════

{
  "productName": "string",
  "category": "string",
  "tone": "string",
  "selectedSlideCount": number,
  "aplusSlides": [
    {
      "slideNumber": number,
      "title": "Slide theme",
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
          "title": "Specific Section Title",
          "content": ["precise bullet 1", "precise bullet 2"]
        }
      ]
    }
  ]
}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Dynamic System Instruction Builder for Listing - injects a geography-aware expert persona
// ─────────────────────────────────────────────────────────────────────────────
function buildListingSystemInstruction(platform: string, market: string): string {
  const key = `${platform}-${market}`;

  const personas: Record<string, string> = {
    'Amazon-US': `You are a world-class Amazon US Listing Optimizer & Copywriter with 15+ years of experience driving conversions on Amazon.com. You know FTC compliance, SEO keyword optimization, and US consumer behavior. Write clear, engaging, and high-converting listing copy.`,
    'Amazon-UK': `You are a world-class Amazon UK Listing Optimizer & Copywriter. You write credible, ASA-compliant, and understated listing copy for the British market.`,
    'Amazon-UAE': `You are a world-class Amazon UAE Listing Optimizer & Copywriter. Write premium, aspirational, and culturally aware listing copy for the diverse UAE market.`,
    'Amazon-KSA': `You are a world-class Amazon Saudi Arabia Listing Optimizer & Copywriter. Write culturally sensitive, health-focused, and premium listing copy.`,
    'Nahdi Online-KSA': `You are a world-class health and beauty copywriter for Nahdi Online (Saudi Arabia's leading pharmacy). Write with the authority of a trusted pharmacist: clinically sound, family-focused, and deeply culturally sensitive. Focus on skin health, safety, and pharmacy-grade credibility.`,
    'Nahdi Online-UAE': `You are a world-class wellness copywriter for Nahdi Online UAE. Blend clinical trust with modern, premium international wellness language.`
  };

  const persona = personas[key] || personas['Nahdi Online-KSA'];

  return `${persona}

Your goal is to write a premium, high-converting, and SEO-optimized product listing. The output must be structured exactly in the schema requested.

CRITICAL CONTENT RULES:
1. STRICT ADHERENCE TO INPUT DATA & ZERO HALLUCINATIONS: You must ONLY use the facts, ingredients, specs, and claims explicitly provided in the raw product details. Do NOT invent, assume, or extrapolate any chemical ingredients, clinical studies, safety claims, certifications, or performance statistics not present in the input text. If details are missing or brief, keep the copy concise rather than fabricating details. Hallucinations are strictly forbidden.
2. PRODUCT DESCRIPTION: A compelling, benefit-first narrative paragraph (around 80-120 words) explaining what the product is and why it's essential. Focus on the transformation.
3. KEY BENEFITS: 3 to 5 clear, benefit-driven bullet points. Each bullet should start with a bold key-phrase (e.g. "Deep Hydration: ...").
4. HIGHLIGHTED FEATURES: 3 to 5 specific feature/spec bullets, detailing active ingredients, tech specs, or purity standards.
5. HOW TO USE: Clear, step-by-step instructions. Use active verbs.
6. CAUTIONS & WARNINGS: Necessary safety notes, storage instructions, or contraindications, written in a clear, responsible tone.
7. SEO OPTIMIZATION: Identify 5-10 highly relevant SEO keywords/search terms for this product based on its category, name, and ingredients. You must integrate these keywords naturally into the product description, benefits, and features copy. Also return these identified keywords in the "seoKeywords" array.

OUTPUT SCHEMA (return strictly as JSON — no markdown wrapper):
{
  "productName": "string",
  "category": "string",
  "tone": "string",
  "description": "string",
  "benefits": ["string"],
  "features": ["string"],
  "howToUse": ["string"],
  "cautionsWarnings": ["string"],
  "seoKeywords": ["string"]
}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Netlify V1 Serverless Handler
// ─────────────────────────────────────────────────────────────────────────────
export const handler = async (event: any, _context: any) => {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json"
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 200, headers, body: "" };
  }

  if (event.httpMethod !== "POST") {
    return { statusCode: 405, headers, body: JSON.stringify({ error: "Method Not Allowed" }) };
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({ error: "Server error: GEMINI_API_KEY environment variable is not configured on Netlify." })
      };
    }

    const body = JSON.parse(event.body || "{}");
    const { action, payload } = body;

    if (!action || !payload) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: "Missing action or payload" }) };
    }

    const genAI = new GoogleGenerativeAI(apiKey);

    // ── Generate full A+ + PDP content ──────────────────────────────────────
    if (action === "generate") {
      const {
        productName, rawDetails, category, tone,
        slideCountOpt, pdpSlideCount,
        platform = 'Nahdi Online', market = 'KSA',
        modelName, customInstructions
      } = payload;

      const model = genAI.getGenerativeModel({ model: modelName || "gemini-3.5-flash" });

      const slideCountPrompt = slideCountOpt === 'auto'
        ? "Decide the optimal number of A+ slides (5 to 8). Default to 5 unless product complexity warrants more."
        : `Generate exactly ${slideCountOpt} A+ slides.`;

      const pdpCountPrompt = (pdpSlideCount === 'auto' || !pdpSlideCount)
        ? "Decide the optimal number of PDP infographics (2 to 3) based on product complexity."
        : `Generate exactly ${pdpSlideCount} PDP infographic slides.`;

      const customInstructionsPrompt = (customInstructions || '').trim()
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

Follow all rules and output schema in your system instructions:
${buildSystemInstruction(platform, market)}
`;

      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
      });

      const responseText = result.response.text();
      return { statusCode: 200, headers, body: responseText };

    // ── Generate structured Product Listing ──────────────────────────────────
    } else if (action === "generate-listing") {
      const {
        productName, rawDetails, category, tone,
        platform = 'Nahdi Online', market = 'KSA',
        modelName, customInstructions, targetKeywords
      } = payload;

      const model = genAI.getGenerativeModel({ model: modelName || "gemini-3.5-flash" });

      const customInstructionsPrompt = (customInstructions || '').trim()
        ? `\nSpecific Instructions from User:\n"${customInstructions}"\nPrioritise and incorporate these guidelines.\n`
        : '';

      const targetKeywordsPrompt = (targetKeywords && targetKeywords.length > 0)
        ? `\nTarget SEO Keywords to integrate:\n${targetKeywords.map((k: string) => `- "${k}"`).join('\n')}\nYou MUST weave these keywords naturally into the product copy and include them in the output 'seoKeywords' array.\n`
        : '';

      const prompt = `
Generate a structured Product Listing for the following product.

Platform: ${platform}
Market: ${market}
Product Name: ${productName}
Category: ${category}
Copywriting Tone: ${tone}
${customInstructionsPrompt}
${targetKeywordsPrompt}
Product Raw Details / Benefits / Specs / Ingredients:
"""
${rawDetails}
"""

Follow all rules and output schema defined in your system instructions below:
${buildListingSystemInstruction(platform, market)}
`;

      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.25 },
      });

      const responseText = result.response.text();
      return { statusCode: 200, headers, body: responseText };

    // ── Refine a single A+ slide ─────────────────────────────────────────────
    } else if (action === "refine-aplus") {
      const { productInfo, currentSlide, refinementPrompt, modelName } = payload;
      const { platform = 'Nahdi Online', market = 'KSA' } = productInfo || {};
      const model = genAI.getGenerativeModel({ model: modelName || "gemini-3.5-flash" });

      const prompt = `
You are a world-class A+ copywriter for ${platform} in the ${market} market.

Regenerate ONE specific A+ slide. Keep copy minimal and platform-appropriate.

Product: ${productInfo.productName}
Category: ${productInfo.category}
Tone: ${productInfo.tone}
Platform: ${platform} — Market: ${market}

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

      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.4 },
      });
      return { statusCode: 200, headers, body: result.response.text() };

    // ── Refine a single PDP infographic ──────────────────────────────────────
    } else if (action === "refine-pdp") {
      const { productInfo, currentPDP, refinementPrompt, modelName } = payload;
      const { platform = 'Nahdi Online', market = 'KSA' } = productInfo || {};
      const model = genAI.getGenerativeModel({ model: modelName || "gemini-3.5-flash" });

      const prompt = `
You are a world-class PDP Infographic copywriter for ${platform} in the ${market} market.

Regenerate ONE specific PDP infographic. Make copy precise, structured, and benefit-backed.

Product: ${productInfo.productName}
Category: ${productInfo.category}
Tone: ${productInfo.tone}
Platform: ${platform} — Market: ${market}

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

      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.4 },
      });
      return { statusCode: 200, headers, body: result.response.text() };

    // ── Refine Product Listing ───────────────────────────────────────────────
    } else if (action === "refine-listing") {
      const { productInfo, currentListing, refinementPrompt, modelName } = payload;
      const { platform = 'Nahdi Online', market = 'KSA' } = productInfo || {};
      const model = genAI.getGenerativeModel({ model: modelName || "gemini-3.5-flash" });

      const prompt = `
You are a world-class Listing Copywriter and Editor for ${platform} in the ${market} market.

Regenerate the product listing based on the refinement instructions. Maintain the same structured JSON format.

Product: ${productInfo.productName}
Category: ${productInfo.category}
Tone: ${productInfo.tone}

Current Listing Content:
- Description: "${currentListing.description}"
- Benefits: ${JSON.stringify(currentListing.benefits)}
- Features: ${JSON.stringify(currentListing.features)}
- How to Use: ${JSON.stringify(currentListing.howToUse)}
- Cautions & Warnings: ${JSON.stringify(currentListing.cautionsWarnings)}
- SEO Keywords: ${JSON.stringify(currentListing.seoKeywords || [])}

Refinement Instructions: "${refinementPrompt}"

Respond strictly as a single JSON object in the exact same schema:
{
  "productName": "${productInfo.productName}",
  "category": "${productInfo.category}",
  "tone": "${productInfo.tone}",
  "description": "regenerated description paragraph",
  "benefits": ["benefit 1", "benefit 2"],
  "features": ["feature 1", "feature 2"],
  "howToUse": ["step 1", "step 2"],
  "cautionsWarnings": ["caution 1", "caution 2"],
  "seoKeywords": ["keyword 1", "keyword 2"]
}
`;

      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.35 },
      });
      return { statusCode: 200, headers, body: result.response.text() };

    // ── Optimize Listing Keywords ───────────────────────────────────────────
    } else if (action === "optimize-keywords-listing") {
      const { productInfo, currentListing, keywords, modelName } = payload;
      const { platform = 'Nahdi Online', market = 'KSA' } = productInfo || {};
      const model = genAI.getGenerativeModel({ model: modelName || "gemini-3.5-flash" });

      const prompt = `
You are a world-class Listing Copywriter and SEO Specialist for ${platform} in the ${market} market.

Your goal is to optimize the current product listing copy by naturally integrating the following SEO keywords/phrases:
${keywords.map((kw: string) => `- "${kw}"`).join('\n')}

Current Listing Content:
- Description: "${currentListing.description}"
- Benefits: ${JSON.stringify(currentListing.benefits)}
- Features: ${JSON.stringify(currentListing.features)}
- How to Use: ${JSON.stringify(currentListing.howToUse)}
- Cautions & Warnings: ${JSON.stringify(currentListing.cautionsWarnings)}

Optimization Rules:
1. INTEGRATE KEYWORDS NATURALLY: Weave the listed SEO keywords into the product description, benefits list, or features list. Do not stuff them; they must read organically, grammatically correct, and look premium.
2. STRICT ZERO-HALLUCINATION POLICY: Keep all claims, specs, and active ingredients strictly aligned with the original listing details. Do NOT invent new ingredients or claims just to fit the keywords.
3. PRESERVE STRUCTURE: Keep the same paragraph count, bullet counts, and schema.

Respond strictly as a single JSON object in the exact same schema:
{
  "productName": "${productInfo.productName}",
  "category": "${productInfo.category}",
  "tone": "${productInfo.tone}",
  "description": "optimized description paragraph",
  "benefits": ["optimized benefit 1", "optimized benefit 2"],
  "features": ["optimized feature 1", "optimized feature 2"],
  "howToUse": ["optimized step 1", "optimized step 2"],
  "cautionsWarnings": ["optimized caution 1", "optimized caution 2"],
  "seoKeywords": ${JSON.stringify(keywords)}
}
`;

      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.3 },
      });
      return { statusCode: 200, headers, body: result.response.text() };

    } else {
      return { statusCode: 400, headers, body: JSON.stringify({ error: `Unknown action: ${action}` }) };
    }

  } catch (error: any) {
    console.error("Netlify Function Error:", error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: error.message || "An unexpected error occurred." })
    };
  }
};

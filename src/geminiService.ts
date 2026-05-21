import { GoogleGenerativeAI } from '@google/generative-ai';
import type { GeneratedContent, APlusSlide, PDPInfographic } from './mockData';

// System prompt instructing Gemini to act as a world-class A+ copywriter.
const SYSTEM_INSTRUCTION = `
You are a world-class Amazon and Nahdi Online A+ Content Strategist & Copywriter.
Your goal is to write high-converting, minimal, and premium product copy.

Rules for A+ Slides (1:1 aspect ratio layout):
1. Storytelling Flow: The slides must guide the customer through a cohesive narrative. Do not just list features. The flow must adapt to the category:
   - Skin Care: Hook -> Active Ingredients -> Feel/Sensory -> Derm Approval/Studies -> Brand Promise/Use.
   - Vitamins & Supplements: Hook -> Scientific Delivery/Absorption -> Health Benefits -> Purity/Pledge -> Daily Dosage.
   - Other categories: Clean story hook -> Key USPs -> Technical specifications -> Care/Setup -> Confidence/Warranty.
2. Slide Count: Decide the optimal number of slides (typically 5, up to 8) based on product details, unless a specific count is requested.
3. Minimal Copy: Write punchy Headlines and short bullet points.
4. Varying Bullet Points:
   - Hook slides or guarantee slides should have only 1-2 powerful bullets.
   - Benefit or spec-heavy slides should have 3-5 clean bullets.
5. Standard Amazon A+ Modules: Suggest modules like "Standard Product Description Header", "Standard Single Left Image", "Standard Single Right Image", "Standard Three-Image Grid", or "Standard Four-Image Grid".

Rules for PDP Infographics (16:9 aspect ratio layouts, text-heavy):
1. Output 2 to 3 infographics.
2. Layout types should be selected from:
   - 'comparison': A table/column comparison of this product vs. standard alternatives.
   - 'anatomy': A callout breakdown of key ingredients, parts, or specs.
   - 'process': A 3-step or 4-step daily routine or setup guide.
   - 'general': Custom structured grid.
3. Copy must be descriptive but highly structured for an infographic layout.

Return your response strictly as a JSON object matching this schema:
{
  "productName": "string",
  "category": "string",
  "tone": "string",
  "selectedSlideCount": number,
  "aplusSlides": [
    {
      "slideNumber": number,
      "title": "Slide theme (e.g. The Hook, Barrier Repair)",
      "headline": "Punchy Headline / CTA",
      "bulletPoints": ["bullet point 1", "bullet point 2"],
      "moduleSuggestion": "Recommended Amazon A+ module name"
    }
  ],
  "pdpInfographics": [
    {
      "slideNumber": number,
      "title": "Infographic Title (e.g., Comparison Checklist)",
      "layoutType": "comparison | anatomy | process | general",
      "headline": "Core benefit headline",
      "sections": [
        {
          "title": "Section/Column Title",
          "content": ["bullet point 1", "bullet point 2"] // can be array of bullet points
        }
      ]
    }
  ]
}
`;

/**
 * Generates both A+ Slides and PDP Infographics copy based on input parameters.
 */
export async function generateContent(
  apiKey: string,
  productName: string,
  rawDetails: string,
  category: string,
  tone: string,
  slideCountOpt: string, // "auto" | "5" | "6" | "7" | "8"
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
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'generate',
          payload: {
            productName,
            rawDetails,
            category,
            tone,
            slideCountOpt,
            modelName,
            customInstructions,
          },
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `Proxy returned status ${response.status}`);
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
      throw new Error(error.message || "Failed to generate content via proxy. If running locally with 'npm run dev', please use the 'Custom API Key' option in settings instead.");
    }
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: modelName,
  });

  const slideCountPrompt = slideCountOpt === 'auto' 
    ? 'Decide the optimal number of A+ slides (5 to 8) to fully tell this product\'s story. Most products should default to 5.'
    : `Generate exactly ${slideCountOpt} A+ slides.`;

  const customInstructionsPrompt = customInstructions.trim()
    ? `
Specific Slide / Layout Instructions from User:
"${customInstructions}"
Please ensure you prioritize and incorporate these requested specific slides, topics, layouts, or comparisons in the output.
`
    : '';

  const prompt = `
Generate A+ Content copy and PDP Infographics based on the following:
Product Name: ${productName}
Nahdi Online Category: ${category}
Copy Tone: ${tone}
Slide Count instructions: ${slideCountPrompt}
${customInstructionsPrompt}

Product Raw details / Benefits / Specs:
"""
${rawDetails}
"""

System instructions and schema:
${SYSTEM_INSTRUCTION}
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
    if (!text) {
      throw new Error("Empty response received from Gemini.");
    }

    const data = JSON.parse(text) as GeneratedContent;
    // Basic validation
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

/**
 * Regenerates a single A+ slide with specific user refinement instructions.
 */
export async function regenerateSingleSlide(
  apiKey: string,
  productInfo: { productName: string; category: string; tone: string; rawDetails: string },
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
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'refine-aplus',
          payload: {
            productInfo,
            currentSlide,
            refinementPrompt,
            modelName,
          },
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `Proxy returned status ${response.status}`);
      }

      return await response.json() as APlusSlide;
    } catch (error: any) {
      console.error("Proxy A+ Refine Error:", error);
      throw new Error(error.message || "Failed to refine A+ slide via proxy. If running locally with 'npm run dev', please use the 'Custom API Key' option in settings instead.");
    }
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: modelName,
  });

  const prompt = `
You are a world-class Amazon/Nahdi A+ copywriter.
We need to regenerate ONE specific slide of our A+ content.
Here is the product info:
Product Name: ${productInfo.productName}
Category: ${productInfo.category}
Tone: ${productInfo.tone}

Current Slide details:
Slide Number: ${currentSlide.slideNumber}
Title: ${currentSlide.title}
Headline: ${currentSlide.headline}
Bullet Points: ${JSON.stringify(currentSlide.bulletPoints)}
Recommended Module: ${currentSlide.moduleSuggestion}

User's refinement instructions: "${refinementPrompt}"

Regenerate this slide while keeping the same slide number and keeping copy minimal. Apply the user's refinement instructions.
Respond strictly in JSON format as a single object:
{
  "slideNumber": ${currentSlide.slideNumber},
  "title": "slide theme title",
  "headline": "regenerated punchy headline CTA",
  "bulletPoints": ["regenerated bullet 1", "regenerated bullet 2"],
  "moduleSuggestion": "suggested module"
}
`;

  try {
    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.4,
      },
    });

    const text = result.response.text();
    const data = JSON.parse(text) as APlusSlide;
    return data;
  } catch (error: any) {
    console.error("Single Slide Regeneration Error:", error);
    throw new Error(error.message || "Failed to regenerate slide.");
  }
}

/**
 * Regenerates a single PDP infographic slide with specific user refinement instructions.
 */
export async function regenerateSinglePDP(
  apiKey: string,
  productInfo: { productName: string; category: string; tone: string; rawDetails: string },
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
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'refine-pdp',
          payload: {
            productInfo,
            currentPDP,
            refinementPrompt,
            modelName,
          },
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `Proxy returned status ${response.status}`);
      }

      return await response.json() as PDPInfographic;
    } catch (error: any) {
      console.error("Proxy PDP Refine Error:", error);
      throw new Error(error.message || "Failed to refine PDP slide via proxy. If running locally with 'npm run dev', please use the 'Custom API Key' option in settings instead.");
    }
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: modelName,
  });

  const prompt = `
You are a world-class Amazon/Nahdi A+ copywriter.
We need to regenerate ONE specific PDP infographic slide.
Here is the product info:
Product Name: ${productInfo.productName}
Category: ${productInfo.category}
Tone: ${productInfo.tone}

Current PDP Infographic details:
Slide Number: ${currentPDP.slideNumber}
Title: ${currentPDP.title}
Layout Type: ${currentPDP.layoutType}
Headline: ${currentPDP.headline}
Sections: ${JSON.stringify(currentPDP.sections)}

User's refinement instructions: "${refinementPrompt}"

Regenerate this infographic slide while keeping the same slide number. Make the copy high-converting and structured. Apply the user's refinement instructions.
Respond strictly in JSON format as a single object:
{
  "slideNumber": ${currentPDP.slideNumber},
  "title": "infographic title",
  "layoutType": "comparison | anatomy | process | general",
  "headline": "regenerated headline",
  "sections": [
    {
      "title": "section title",
      "content": ["point 1", "point 2"]
    }
  ]
}
`;

  try {
    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.4,
      },
    });

    const text = result.response.text();
    const data = JSON.parse(text) as PDPInfographic;
    return data;
  } catch (error: any) {
    console.error("Single PDP Regeneration Error:", error);
    throw new Error(error.message || "Failed to regenerate infographic slide.");
  }
}

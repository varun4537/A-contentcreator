import { GoogleGenerativeAI } from "@google/generative-ai";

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
          "content": ["bullet point 1", "bullet point 2"]
        }
      ]
    }
  ]
}
`;

export const handler = async (event: any, context: any) => {
  // Enable CORS
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json"
  };

  // Handle OPTIONS preflight request
  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 200,
      headers,
      body: ""
    };
  }

  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: "Method Not Allowed" })
    };
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({ error: "Server error: System GEMINI_API_KEY environment variable is not configured on Netlify." })
      };
    }

    const body = JSON.parse(event.body || "{}");
    const { action, payload } = body;

    if (!action || !payload) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: "Missing action or payload in request body" })
      };
    }

    const genAI = new GoogleGenerativeAI(apiKey);

    if (action === "generate") {
      const { productName, rawDetails, category, tone, slideCountOpt, modelName, customInstructions } = payload;
      const model = genAI.getGenerativeModel({ model: modelName || "gemini-3.5-flash" });

      const slideCountPrompt = slideCountOpt === 'auto' 
        ? 'Decide the optimal number of A+ slides (5 to 8) to fully tell this product\'s story. Most products should default to 5.'
        : `Generate exactly ${slideCountOpt} A+ slides.`;

      const customInstructionsPrompt = (customInstructions || '').trim()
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

      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      });

      const responseText = result.response.text();
      return {
        statusCode: 200,
        headers,
        body: responseText
      };

    } else if (action === "refine-aplus") {
      const { productInfo, currentSlide, refinementPrompt, modelName } = payload;
      const model = genAI.getGenerativeModel({ model: modelName || "gemini-3.5-flash" });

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

      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.4,
        },
      });

      const responseText = result.response.text();
      return {
        statusCode: 200,
        headers,
        body: responseText
      };

    } else if (action === "refine-pdp") {
      const { productInfo, currentPDP, refinementPrompt, modelName } = payload;
      const model = genAI.getGenerativeModel({ model: modelName || "gemini-3.5-flash" });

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

      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.4,
        },
      });

      const responseText = result.response.text();
      return {
        statusCode: 200,
        headers,
        body: responseText
      };

    } else {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: `Unknown action: ${action}` })
      };
    }

  } catch (error: any) {
    console.error("Netlify Serverless Function Error:", error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: error.message || "An unexpected error occurred in the proxy function." })
    };
  }
};

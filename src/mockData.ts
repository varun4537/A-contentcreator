export interface APlusSlide {
  slideNumber: number;
  title: string; // Slide Theme/Story Arc role
  headline: string; // Headline CTA
  bulletPoints: string[]; // 1-2 or 3-5 bullets
  moduleSuggestion: string; // Standard A+ Module Suggestion
}

export interface PDPInfographicSection {
  title: string;
  content: string | string[];
}

export interface PDPInfographic {
  slideNumber: number;
  title: string;
  layoutType: 'comparison' | 'anatomy' | 'process' | 'general';
  headline: string;
  sections: PDPInfographicSection[];
}

export interface GeneratedContent {
  productName: string;
  category: string;
  tone: string;
  selectedSlideCount: number;
  aplusSlides: APlusSlide[];
  pdpInfographics: PDPInfographic[];
}

export const mockProducts: Record<string, GeneratedContent> = {
  skinCare: {
    productName: "CeraVera Hydrating Vitamin Serum",
    category: "Skin Care",
    tone: "Premium & Luxury",
    selectedSlideCount: 5,
    aplusSlides: [
      {
        slideNumber: 1,
        title: "The Hook (Active Hydration)",
        headline: "Drench Your Skin in 24-Hour Locked Hydration",
        bulletPoints: [
          "Instantly plumps and smooths fine lines upon contact.",
          "Lightweight micro-droplets absorb in seconds for an immediate dewy glow."
        ],
        moduleSuggestion: "Standard Product Description Header"
      },
      {
        slideNumber: 2,
        title: "The Science (Skin Barrier Repair)",
        headline: "Triple-Ceramide Technology Restores Your Natural Defense",
        bulletPoints: [
          "Ceramides NP, AP, and EOP mimic skin's natural lipids to seal moisture.",
          "Reduces trans-epidermal water loss by 42% in just one week.",
          "Forms a breathable protective shield against daily environmental pollution."
        ],
        moduleSuggestion: "Standard Single Left Image"
      },
      {
        slideNumber: 3,
        title: "Application & Feel (The Sensory Experience)",
        headline: "Featherlight Comfort, Zero Greasiness",
        bulletPoints: [
          "Non-comedogenic water-gel formula that will not clog pores.",
          "Dries down matte, creating the perfect smooth base for daily sunscreen or makeup."
        ],
        moduleSuggestion: "Standard Single Right Image"
      },
      {
        slideNumber: 4,
        title: "Clinical Results (Dermatological Proof)",
        headline: "Dermatologically Approved Purity for Sensitive Skin",
        bulletPoints: [
          "100% Fragrance-free, paraben-free, and hypoallergenic formula.",
          "Tested and approved by international dermatologists for rosacea and eczema-prone skin.",
          "Clinically proven to boost skin elasticity by 28% over 14 days of consecutive use.",
          "Soothes redness and calms irritation almost instantly."
        ],
        moduleSuggestion: "Standard Four Image & Text"
      },
      {
        slideNumber: 5,
        title: "The Guarantee (Clean Brand Promise)",
        headline: "Formulated for Everyone, Formulated to Last",
        bulletPoints: [
          "Vegan, cruelty-free, and ethically sourced active ingredients.",
          "Packaged in UV-protective airless glass to maintain vitamin potency from the first pump to the last."
        ],
        moduleSuggestion: "Standard Single Left Image"
      }
    ],
    pdpInfographics: [
      {
        slideNumber: 1,
        title: "Comparison Checklist",
        layoutType: "comparison",
        headline: "Why CeraVera Rules Your Skincare Routine",
        sections: [
          {
            title: "CeraVera Active Serum",
            content: [
              "Triple Ceramide Complex",
              "Low-Molecular Hyaluronic Acid (penetrates deep)",
              "Sustainably sourced botanical base",
              "Airless UV-resistant glass bottle"
            ]
          },
          {
            title: "Ordinary Hydration Serums",
            content: [
              "Single-chain synthetic hydration",
              "High-molecular acids (sits on skin surface)",
              "Synthetic fillers and drying alcohols",
              "Clear plastic dropper bottle (potency degrades)"
            ]
          }
        ]
      },
      {
        slideNumber: 2,
        title: "Anatomy of Active Ingredients",
        layoutType: "anatomy",
        headline: "Four Powerhouse Ingredients working in Harmony",
        sections: [
          {
            title: "2% Hyaluronic Acid",
            content: "Attracts and binds up to 1,000 times its weight in water to plump skin from within."
          },
          {
            title: "Triple Ceramides (NP, AP, EOP)",
            content: "Glues skin cells together, rebuilding the protective barrier to keep hydration locked inside."
          },
          {
            title: "5% Vitamin B5 (Panthenol)",
            content: "Speeds up cell regeneration while calming inflammation and cooling irritated patches."
          },
          {
            title: "Organic Green Tea Extract",
            content: "A powerful antioxidant shield that neutralizes free radicals caused by daily UV exposure."
          }
        ]
      },
      {
        slideNumber: 3,
        title: "How to Use - 3-Step Daily Routine",
        layoutType: "process",
        headline: "Unlock Maximum Glow in Under 2 Minutes",
        sections: [
          {
            title: "Step 1: Cleanse & Prep",
            content: "Wash face thoroughly. Leave skin damp—moisture helps the serum absorb faster."
          },
          {
            title: "Step 2: Press & Smooth",
            content: "Apply 2-3 drops to fingertips. Gently press (don't rub) across face and neck."
          },
          {
            title: "Step 3: Seal with Moisturizer",
            content: "Wait 30 seconds, then follow with moisturizer to seal in the active hydration barrier."
          }
        ]
      }
    ]
  },
  vitamins: {
    productName: "NutraDaily Liposomal Vitamin C 1000mg",
    category: "Vitamins & Supplements",
    tone: "Scientific & Professional",
    selectedSlideCount: 5,
    aplusSlides: [
      {
        slideNumber: 1,
        title: "The Hook (Immune Defense)",
        headline: "High-Potency Immunity Shielded by Science",
        bulletPoints: [
          "Provides 1000mg of active Vitamin C in an ultra-absorbable form.",
          "Strengthens your body's immune response to weather changes and seasonal stresses."
        ],
        moduleSuggestion: "Standard Product Description Header"
      },
      {
        slideNumber: 2,
        title: "The Science (Liposomal Bioavailability)",
        headline: "Liposomal Delivery: Up to 15x Higher Bioavailability",
        bulletPoints: [
          "Wraps Vitamin C in sunflower-derived phospholipid bilayers (liposomes).",
          "Protects the nutrient through the harsh acidic environment of the stomach.",
          "Delivers Vitamin C directly to your cells, eliminating gastrointestinal irritation."
        ],
        moduleSuggestion: "Standard Single Left Image"
      },
      {
        slideNumber: 3,
        title: "Cellular Energy (Antioxidant Protection)",
        headline: "Neutralize Free Radicals and Boost Cellular Vitality",
        bulletPoints: [
          "Acts as a powerful antioxidant scavenger to clean up cellular waste.",
          "Supports natural collagen synthesis for healthy skin, joints, and blood vessels.",
          "Enhances iron absorption, boosting daily natural energy levels without caffeine crashes."
        ],
        moduleSuggestion: "Standard Single Right Image"
      },
      {
        slideNumber: 4,
        title: "Quality & Purity (The Trust Factor)",
        headline: "Strictly Clean. No Fillers. No Compromises.",
        bulletPoints: [
          "Formulated with zero artificial preservatives, colors, or binders.",
          "Non-GMO, soy-free, gluten-free, and 100% vegan-friendly formula.",
          "Third-party lab tested for heavy metals, purity, and active ingredient potency.",
          "Proudly manufactured in a GMP-certified, state-of-the-art facility."
        ],
        moduleSuggestion: "Standard Four Image & Text"
      },
      {
        slideNumber: 5,
        title: "Usage & Dosage (Daily Ritual)",
        headline: "One Softgel. All-Day Protection.",
        bulletPoints: [
          "Easy-to-swallow liquid softgels that are gentle on sensitive stomachs.",
          "Designed for daily morning use alongside your regular breakfast."
        ],
        moduleSuggestion: "Standard Single Left Image"
      }
    ],
    pdpInfographics: [
      {
        slideNumber: 1,
        title: "Absorption Efficiency Comparison",
        layoutType: "comparison",
        headline: "How Liposomal Delivery Outperforms Standard Vitamin C",
        sections: [
          {
            title: "NutraDaily Liposomal Vitamin C",
            content: [
              "Liposomal lipid wrapping (protects the molecule)",
              "90%+ cellular absorption rate",
              "Zero stomach distress or bloating",
              "Sustained release over 12 hours"
            ]
          },
          {
            title: "Standard Ascorbic Acid Tablets",
            content: [
              "Unwrapped raw acid (exposed to stomach acid)",
              "12-18% absorption (rest is excreted)",
              "Frequent acid reflux, gas, and stomach cramps",
              "Spikes in blood and drops in 2 hours"
            ]
          }
        ]
      },
      {
        slideNumber: 2,
        title: "Anatomy of Our Advanced Formula",
        layoutType: "anatomy",
        headline: "Every Softgel Packed with Premium Bio-Actives",
        sections: [
          {
            title: "1000mg Vitamin C",
            content: "As sodium ascorbate and ascorbic acid for dual-phase cellular delivery."
          },
          {
            title: "Sunflower Phospholipid Complex",
            content: "Creates the protective liposomal membrane without using soy allergens."
          },
          {
            title: "Organic Cold-Pressed Olive Oil",
            content: "Provides stable lipids to preserve and extend the shelf life of liposomes."
          }
        ]
      }
    ]
  }
};

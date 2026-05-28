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

export interface ListingContent {
  productName: string;
  category: string;
  tone: string;
  description: string;
  benefits: string[];
  features: string[];
  howToUse: string[];
  cautionsWarnings: string[];
  seoKeywords?: string[];
}

export const mockListings: Record<string, ListingContent> = {
  skinCare: {
    productName: "CeraVera Hydrating Vitamin Serum",
    category: "Skin Care",
    tone: "Premium & Luxury",
    description: "Experience the ultimate hydration breakthrough with CeraVera Hydrating Vitamin Serum. Formulated with a potent 2% Hyaluronic Acid and our proprietary Triple Ceramide Complex, this featherlight water-gel serum instantly plumps skin, locks in multi-depth moisture, and repairs your natural skin barrier. It absorbs in seconds without leaving any greasy residue, serving as the perfect daily priming base or a standalone hydration boost for sensitive skin.",
    benefits: [
      "24-Hour Moisture Lock: Low-molecular Hyaluronic Acid penetrates deep into skin layers to keep moisture sealed all day.",
      "Barrier Repair: Essential Ceramides NP, AP, and EOP rebuild skin lipid structure, reducing trans-epidermal water loss by 42%.",
      "Instant Radiant Plump: Micro-droplet formula provides an immediate dewy finish, smoothing out dry fine lines upon contact.",
      "Redness Relief: Formulated with 5% Panthenol (Vitamin B5) to cool irritation and soothe eczema-prone skin."
    ],
    features: [
      "Concentrated 2% Pure Hyaluronic Acid + 5% Panthenol (Vitamin B5).",
      "Dermatologically tested, hypoallergenic, non-comedogenic, and 100% fragrance-free.",
      "Airless UV-resistant glass packaging ensures chemical stability and prevents ingredient degradation.",
      "100% Vegan, cruelty-free, and formulated without synthetic colorants, parabens, or drying alcohols."
    ],
    howToUse: [
      "Thoroughly cleanse and dry your face, leaving the skin slightly damp to aid absorption.",
      "Dispense 2-3 drops of serum onto your clean fingertips.",
      "Gently press and smooth the serum across your face, neck, and décolletage, avoiding direct contact with the eyes.",
      "Allow 30 seconds to fully absorb, then follow up with your favorite moisturizer or sunscreen to lock in the actives."
    ],
    cautionsWarnings: [
      "For external cosmetic use only. Do not ingest.",
      "Avoid direct contact with eyes. In case of accidental contact, rinse thoroughly with warm water.",
      "Perform a patch test on a small area of the inner arm before first use. Discontinue if redness or irritation occurs.",
      "Store in a cool, dry place away from direct sunlight. Keep out of reach of children."
    ],
    seoKeywords: [
      "hyaluronic acid",
      "ceramides",
      "hydration serum",
      "sensitive skin",
      "skin barrier",
      "moisture lock",
      "panthenol"
    ]
  },
  vitamins: {
    productName: "NutraDaily Liposomal Vitamin C 1000mg",
    category: "Vitamins & Supplements",
    tone: "Scientific & Professional",
    description: "Support your cellular health and strengthen your body's natural defenses with NutraDaily Liposomal Vitamin C. Featuring advanced liposomal encapsulation technology, this high-potency supplement wraps Vitamin C molecules in sunflower-derived lipid bilayers. This protective shield guards the nutrients from acidic digestion, delivering up to 15 times higher cellular bioavailability than standard Vitamin C capsules. Gentle on the stomach and completely allergen-free, it is your daily cellular immunity defense.",
    benefits: [
      "Superior Bioavailability: Advanced liposomal delivery achieves up to 15x higher absorption rates than standard tablets.",
      "Robust Immunity Shield: High-potency 1000mg dosage strengthens immune response against seasonal stresses and environmental hazards.",
      "Stomach-Friendly Formula: Phospholipid lipid wrapping bypasses gastric irritation, preventing bloating or reflux.",
      "Anti-Aging Collagen Boost: Promotes natural collagen synthesis to support skin elasticity, healthy joints, and vascular strength."
    ],
    features: [
      "1000mg Liposomal Vitamin C per serving (as sodium ascorbate and ascorbic acid).",
      "Encapsulated in sunflower-lecithin liposome membranes (completely soy-free).",
      "Third-party lab tested for purity, heavy metals, active potency, and allergen safety.",
      "Vegan softgels manufactured in a GMP-certified, state-of-the-art facility."
    ],
    howToUse: [
      "Take 1 softgel daily, preferably in the morning with a full glass of water.",
      "For optimal cellular absorption, consume alongside a balanced breakfast or healthy fats.",
      "Do not exceed the recommended daily serving size unless advised by a qualified healthcare professional."
    ],
    cautionsWarnings: [
      "Consult your doctor before use if you are pregnant, nursing, taking medications, or have a pre-existing medical condition.",
      "Discontinue use immediately and consult a healthcare practitioner if any adverse gastrointestinal symptoms occur.",
      "Keep bottle tightly closed in a cool, dry place away from heat and direct sunlight.",
      "Do not use if the safety seal under the cap is broken or missing. Keep out of reach of children."
    ],
    seoKeywords: [
      "vitamin c 1000mg",
      "liposomal vitamin c",
      "antioxidant immunity",
      "absorption",
      "vegan softgels",
      "gentle on stomach",
      "sunflower lecithin"
    ]
  }
};


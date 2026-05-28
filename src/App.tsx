import React, { useState } from 'react';
import { mockProducts, mockListings } from './mockData';
import type { GeneratedContent, APlusSlide, PDPInfographic, ListingContent } from './mockData';
import { generateContent, regenerateSingleSlide, regenerateSinglePDP, generateListingContent, regenerateListing, optimizeListingWithKeywords } from './geminiService';

const ENCRYPTION_KEY = 'aplus-content-creator-secret-salt';
const ENCRYPTED_PREFIX = '__encrypted__:';

function encryptKey(text: string): string {
  if (!text) return '';
  if (text.startsWith(ENCRYPTED_PREFIX)) return text;
  let result = '';
  for (let i = 0; i < text.length; i++) {
    result += String.fromCharCode(text.charCodeAt(i) ^ ENCRYPTION_KEY.charCodeAt(i % ENCRYPTION_KEY.length));
  }
  return ENCRYPTED_PREFIX + btoa(result);
}

function decryptKey(ciphertext: string): string {
  if (!ciphertext) return '';
  if (!ciphertext.startsWith(ENCRYPTED_PREFIX)) return ciphertext;
  try {
    const rawCiphertext = ciphertext.substring(ENCRYPTED_PREFIX.length);
    const decoded = atob(rawCiphertext);
    let result = '';
    for (let i = 0; i < decoded.length; i++) {
      result += String.fromCharCode(decoded.charCodeAt(i) ^ ENCRYPTION_KEY.charCodeAt(i % ENCRYPTION_KEY.length));
    }
    return result;
  } catch (e) {
    return ciphertext;
  }
}

export default function App() {
  // App State
  const [authType, setAuthType] = useState<'proxy' | 'custom'>(() => {
    const savedType = localStorage.getItem('aplus_creator_authtype');
    if (savedType === 'proxy' || savedType === 'custom') return savedType;
    const oldKey = decryptKey(localStorage.getItem('aplus_creator_apikey') || '');
    const newKey = decryptKey(localStorage.getItem('aplus_creator_custom_apikey') || '');
    return (oldKey || newKey) ? 'custom' : 'proxy';
  });
  const [customApiKey, setCustomApiKey] = useState(() => {
    const oldKey = decryptKey(localStorage.getItem('aplus_creator_apikey') || '');
    const newKey = decryptKey(localStorage.getItem('aplus_creator_custom_apikey') || '');
    if (oldKey && !newKey) {
      localStorage.setItem('aplus_creator_custom_apikey', encryptKey(oldKey));
      return oldKey;
    }
    return newKey || '';
  });
  const [modelName, setModelName] = useState(() => {
    const saved = localStorage.getItem('aplus_creator_modelname');
    if (saved === 'gemini-2.5-flash' || saved === 'gemini-3-flash-preview') {
      localStorage.setItem('aplus_creator_modelname', 'gemini-3.5-flash');
      return 'gemini-3.5-flash';
    }
    return saved || 'gemini-3.5-flash';
  });
  const [customModel, setCustomModel] = useState(() => {
    return localStorage.getItem('aplus_creator_custommodel') || '';
  });
  const [showCustomModelInput, setShowCustomModelInput] = useState(() => {
    return localStorage.getItem('aplus_creator_modelname') === 'custom';
  });
  const [productName, setProductName] = useState('');
  const [rawDetails, setRawDetails] = useState('');
  const [platform, setPlatform] = useState(() => localStorage.getItem('aplus_creator_platform') || 'Nahdi Online');
  const [market, setMarket] = useState(() => localStorage.getItem('aplus_creator_market') || 'KSA');
  const [category, setCategory] = useState('Skin Care');
  const [tone, setTone] = useState('Premium & Luxury');
  const [slideCountOpt, setSlideCountOpt] = useState('auto');
  const [pdpSlideCount, setPdpSlideCount] = useState('auto');
  const [customInstructions, setCustomInstructions] = useState('');
  const [generatedContent, setGeneratedContent] = useState<GeneratedContent | null>(null);
  
  // New Listing Mode States
  const [toolMode, setToolMode] = useState<'storyboard' | 'listing'>(() => {
    return (localStorage.getItem('aplus_creator_toolmode') as 'storyboard' | 'listing') || 'storyboard';
  });
  const [showSplash, setShowSplash] = useState(() => {
    const savedMode = localStorage.getItem('aplus_creator_toolmode');
    const skip = localStorage.getItem('aplus_creator_skip_splash');
    return !savedMode && skip !== 'true';
  });
  const [generatedListingContent, setGeneratedListingContent] = useState<ListingContent | null>(null);
  const [listingRefineText, setListingRefineText] = useState('');
  const [activeListingTab, setActiveListingTab] = useState<'editor' | 'raw'>('editor');
  const [copiedListingSection, setCopiedListingSection] = useState<string | null>(null);

  // SEO optimization keyword tracking states
  const [customTrackedKeywords, setCustomTrackedKeywords] = useState<string[]>([]);
  const [newKeywordInput, setNewKeywordInput] = useState('');
  const [preFlightKeywordsInput, setPreFlightKeywordsInput] = useState('');

  const getKeywordCount = (keyword: string) => {
    if (!generatedListingContent) return 0;
    const combinedText = [
      generatedListingContent.description,
      ...(generatedListingContent.benefits || []),
      ...(generatedListingContent.features || []),
      ...(generatedListingContent.howToUse || []),
      ...(generatedListingContent.cautionsWarnings || [])
    ].join(' ').toLowerCase();

    const cleanKeyword = keyword.trim().toLowerCase();
    if (!cleanKeyword) return 0;

    const escaped = cleanKeyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'gi');
    const matches = combinedText.match(regex);
    return matches ? matches.length : 0;
  };

  const calculateSEOScore = () => {
    if (!generatedListingContent) return 0;
    const list = generatedListingContent.seoKeywords || [];
    const totalTracked = list.length + customTrackedKeywords.length;
    if (totalTracked === 0) return 0;

    let usedCount = 0;
    list.forEach(kw => {
      if (getKeywordCount(kw) > 0) usedCount++;
    });
    customTrackedKeywords.forEach(kw => {
      if (getKeywordCount(kw) > 0) usedCount++;
    });

    return Math.round((usedCount / totalTracked) * 100);
  };

  const getScoreColor = (score: number) => {
    if (score < 40) return '#ef4444'; // Red
    if (score < 70) return '#f59e0b'; // Orange
    return '#10b981'; // Green
  };

  const handleAddCustomKeyword = () => {
    if (!newKeywordInput.trim()) return;
    const kw = newKeywordInput.trim().toLowerCase();
    if (!customTrackedKeywords.includes(kw)) {
      setCustomTrackedKeywords(prev => [...prev, kw]);
    }
    setNewKeywordInput('');
  };

  const handleDeleteCustomKeyword = (kwToDelete: string) => {
    setCustomTrackedKeywords(prev => prev.filter(kw => kw !== kwToDelete));
  };

  // UI state
  const [activeTab, setActiveTab] = useState<'aplus' | 'pdp'>('aplus');
  const [isLoading, setIsLoading] = useState(false);
  const [progressLog, setProgressLog] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [copiedSlideId, setCopiedSlideId] = useState<string | null>(null);
  const [copiedSetType, setCopiedSetType] = useState<'all' | 'aplus' | 'pdp' | null>(null);


  // Per-slide refinement states
  const [aplusRefineTexts, setAplusRefineTexts] = useState<Record<number, string>>({});
  const [pdpRefineTexts, setPdpRefineTexts] = useState<Record<number, string>>({});
  const [refineLoading, setRefineLoading] = useState<Record<string, boolean>>({});

  // Platform & filtered market options
  const platformMarkets: Record<string, string[]> = {
    'Amazon':       ['US', 'UK', 'UAE', 'KSA'],
    'Nahdi Online': ['KSA', 'UAE'],
  };
  const availableMarkets = platformMarkets[platform] || ['KSA'];

  // Categories list — 24 categories
  const categories = [
    // Health & Supplements
    'Vitamins & Supplements',
    'Protein & Performance',
    'Sports & Healthy Nutrition',
    'Weight Management',
    'Digestive Health',
    'Men\'s Health',
    'Women\'s Health',
    'Medical Supplies & Devices',
    // Beauty & Personal Care
    'Skin Care',
    'Sun Care & Protection',
    'Hair Care',
    'Beauty & Makeup',
    'Nail Care',
    'Oral Care',
    'Eye Care',
    'Foot Care',
    'Fragrances & Deodorants',
    // Lifestyle & Family
    'Baby & Mom Care',
    'Personal Care & Hygiene',
    'Health Devices',
    'Aromatherapy & Relaxation',
    'Sexual & Reproductive Health',
    'Mental Wellness & Sleep',
    'Other',
  ];

  // Tones list — 10 tones
  const tones = [
    'Premium & Luxury',
    'Scientific & Professional',
    'Clinical & Trustworthy',
    'Sporty & Energetic',
    'Results-Driven',
    'Natural & Organic',
    'Gentle & Pure',
    'Bold & Punchy',
    'Conversational & Friendly',
    'Empowering & Motivational',
  ];

  // Save API Key when changed
  const handleCustomApiKeyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setCustomApiKey(val);
    localStorage.setItem('aplus_creator_custom_apikey', encryptKey(val));
  };

  // Load Demo Product
  const handleLoadDemo = (type: 'skinCare' | 'vitamins') => {
    setError(null);
    setCustomTrackedKeywords([]);
    setPreFlightKeywordsInput('');
    if (toolMode === 'listing') {
      const demo = mockListings[type];
      if (demo) {
        setProductName(demo.productName);
        setCategory(demo.category);
        setTone(demo.tone);
        setCustomInstructions('');
        setRawDetails(
          type === 'skinCare'
            ? "A hydration serum with 2% Hyaluronic acid, triple ceramides (NP, AP, EOP), and 5% Panthenol. Clinically proven to boost hydration by 42% in a week, non-greasy, and dermatologically tested for sensitive skin."
            : "1000mg Liposomal Vitamin C. Sunflower-derived lecithin, vegan softgels, gentle on the stomach. 15x higher absorption than standard capsules. Antioxidant immunity defense."
        );
        // Deep clone demo object
        setGeneratedListingContent(JSON.parse(JSON.stringify(demo)));
        setProgressLog([]);
      }
    } else {
      const demo = mockProducts[type];
      if (demo) {
        setProductName(demo.productName);
        setCategory(demo.category);
        setTone(demo.tone);
        setSlideCountOpt(String(demo.selectedSlideCount));
        setCustomInstructions('');
        setRawDetails(
          type === 'skinCare'
            ? "A hydration serum with 2% Hyaluronic acid, triple ceramides (NP, AP, EOP), and 5% Panthenol. Clinically proven to boost hydration by 42% in a week, non-greasy, and dermatologically tested for sensitive skin."
            : "1000mg Liposomal Vitamin C. Sunflower-derived lecithin, vegan softgels, gentle on the stomach. 15x higher absorption than standard capsules. Antioxidant immunity defense."
        );
        // Deep clone demo object
        setGeneratedContent(JSON.parse(JSON.stringify(demo)));
        setProgressLog([]);
      }
    }
  };

  // Run generation
  const handleGenerate = async () => {
    if (!productName.trim()) {
      setError("Please enter a product name.");
      return;
    }
    if (!rawDetails.trim()) {
      setError("Please enter some product details or specifications.");
      return;
    }
    const activeApiKey = authType === 'proxy' ? 'SYSTEM_PROXY' : customApiKey;
    if (authType === 'custom' && !activeApiKey.trim()) {
      setError("Please enter your Gemini API Key in the settings panel (top right).");
      setShowSettings(true);
      return;
    }

    setIsLoading(true);
    setError(null);
    setProgressLog([]);
    setCustomTrackedKeywords([]);

    const log = (msg: string) => {
      setProgressLog(prev => [...prev, msg]);
    };

    try {
      log("Analyzing product specifications & active ingredients...");
      await new Promise(r => setTimeout(r, 600));
      log(`Developing storytelling strategy for ${category}...`);
      await new Promise(r => setTimeout(r, 600));
      log(`Applying ${platform} ${market} market persona...`);
      const activeModel = modelName === 'custom' ? customModel : modelName;

      const targetKeywords = preFlightKeywordsInput
        .split(',')
        .map(kw => kw.trim())
        .filter(kw => kw.length > 0);

      if (toolMode === 'listing') {
        const result = await generateListingContent(
          activeApiKey,
          productName,
          rawDetails,
          category,
          tone,
          platform,
          market,
          activeModel,
          customInstructions,
          targetKeywords
        );
        setGeneratedListingContent(result);
        if (targetKeywords.length > 0) {
          setCustomTrackedKeywords(targetKeywords);
        }
        log("Successfully generated structured Listing Copy!");
      } else {
        const result = await generateContent(
          activeApiKey,
          productName,
          rawDetails,
          category,
          tone,
          slideCountOpt,
          pdpSlideCount,
          platform,
          market,
          activeModel,
          customInstructions
        );
        setGeneratedContent(result);
        log("Successfully generated A+ copy and PDP infographics!");
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred during generation.");
    } finally {
      setIsLoading(false);
    }
  };

  // A+ Slide edits
  const handleUpdateAPlusSlide = (index: number, updated: Partial<APlusSlide>) => {
    if (!generatedContent) return;
    const slides = [...generatedContent.aplusSlides];
    slides[index] = { ...slides[index], ...updated };
    setGeneratedContent({ ...generatedContent, aplusSlides: slides });
  };

  const handleUpdateAPlusBullet = (slideIndex: number, bulletIndex: number, val: string) => {
    if (!generatedContent) return;
    const slides = [...generatedContent.aplusSlides];
    const bullets = [...slides[slideIndex].bulletPoints];
    bullets[bulletIndex] = val;
    slides[slideIndex] = { ...slides[slideIndex], bulletPoints: bullets };
    setGeneratedContent({ ...generatedContent, aplusSlides: slides });
  };

  const handleAddAPlusBullet = (slideIndex: number) => {
    if (!generatedContent) return;
    const slides = [...generatedContent.aplusSlides];
    const bullets = [...slides[slideIndex].bulletPoints, "New benefit bullet point..."];
    slides[slideIndex] = { ...slides[slideIndex], bulletPoints: bullets };
    setGeneratedContent({ ...generatedContent, aplusSlides: slides });
  };

  const handleDeleteAPlusBullet = (slideIndex: number, bulletIndex: number) => {
    if (!generatedContent) return;
    const slides = [...generatedContent.aplusSlides];
    const bullets = slides[slideIndex].bulletPoints.filter((_, i) => i !== bulletIndex);
    slides[slideIndex] = { ...slides[slideIndex], bulletPoints: bullets };
    setGeneratedContent({ ...generatedContent, aplusSlides: slides });
  };

  const handleAddAPlusSlide = () => {
    if (!generatedContent) return;
    const newSlide: APlusSlide = {
      slideNumber: generatedContent.aplusSlides.length + 1,
      title: "Feature Spotlight",
      headline: "Headline CTA / Key USP",
      bulletPoints: ["Actionable benefit point", "Additional supporting detail"],
      moduleSuggestion: "Standard Single Left Image"
    };
    setGeneratedContent({
      ...generatedContent,
      aplusSlides: [...generatedContent.aplusSlides, newSlide]
    });
  };

  const handleDeleteAPlusSlide = (index: number) => {
    if (!generatedContent) return;
    const slides = generatedContent.aplusSlides
      .filter((_, i) => i !== index)
      .map((slide, i) => ({ ...slide, slideNumber: i + 1 }));
    setGeneratedContent({ ...generatedContent, aplusSlides: slides });
  };

  // PDP Slide edits
  const handleUpdatePDPSlide = (index: number, updated: Partial<PDPInfographic>) => {
    if (!generatedContent) return;
    const pdps = [...generatedContent.pdpInfographics];
    pdps[index] = { ...pdps[index], ...updated };
    setGeneratedContent({ ...generatedContent, pdpInfographics: pdps });
  };

  const handleUpdatePDPSection = (pdpIndex: number, sectionIndex: number, updated: Partial<any>) => {
    if (!generatedContent) return;
    const pdps = [...generatedContent.pdpInfographics];
    const sections = [...pdps[pdpIndex].sections];
    sections[sectionIndex] = { ...sections[sectionIndex], ...updated };
    pdps[pdpIndex] = { ...pdps[pdpIndex], sections };
    setGeneratedContent({ ...generatedContent, pdpInfographics: pdps });
  };

  const handleUpdatePDPSectionBullet = (pdpIndex: number, sectionIndex: number, bulletIndex: number, val: string) => {
    if (!generatedContent) return;
    const pdps = [...generatedContent.pdpInfographics];
    const sections = [...pdps[pdpIndex].sections];
    const content = Array.isArray(sections[sectionIndex].content)
      ? [...(sections[sectionIndex].content as string[])]
      : [sections[sectionIndex].content as string];
    content[bulletIndex] = val;
    sections[sectionIndex] = { ...sections[sectionIndex], content };
    pdps[pdpIndex] = { ...pdps[pdpIndex], sections };
    setGeneratedContent({ ...generatedContent, pdpInfographics: pdps });
  };

  const handleAddPDPSectionBullet = (pdpIndex: number, sectionIndex: number) => {
    if (!generatedContent) return;
    const pdps = [...generatedContent.pdpInfographics];
    const sections = [...pdps[pdpIndex].sections];
    const currentContent = Array.isArray(sections[sectionIndex].content)
      ? sections[sectionIndex].content as string[]
      : [sections[sectionIndex].content as string];
    const content = [...currentContent, "New specification/feature detail"];
    sections[sectionIndex] = { ...sections[sectionIndex], content };
    pdps[pdpIndex] = { ...pdps[pdpIndex], sections };
    setGeneratedContent({ ...generatedContent, pdpInfographics: pdps });
  };

  const handleDeletePDPSectionBullet = (pdpIndex: number, sectionIndex: number, bulletIndex: number) => {
    if (!generatedContent) return;
    const pdps = [...generatedContent.pdpInfographics];
    const sections = [...pdps[pdpIndex].sections];
    if (Array.isArray(sections[sectionIndex].content)) {
      const content = (sections[sectionIndex].content as string[]).filter((_, i) => i !== bulletIndex);
      sections[sectionIndex] = { ...sections[sectionIndex], content };
      pdps[pdpIndex] = { ...pdps[pdpIndex], sections };
      setGeneratedContent({ ...generatedContent, pdpInfographics: pdps });
    }
  };

  const handleAddPDPSection = (pdpIndex: number) => {
    if (!generatedContent) return;
    const pdps = [...generatedContent.pdpInfographics];
    const sections = [...pdps[pdpIndex].sections, { title: "New Callout", content: ["Spec details"] }];
    pdps[pdpIndex] = { ...pdps[pdpIndex], sections };
    setGeneratedContent({ ...generatedContent, pdpInfographics: pdps });
  };

  const handleDeletePDPSection = (pdpIndex: number, sectionIndex: number) => {
    if (!generatedContent) return;
    const pdps = [...generatedContent.pdpInfographics];
    const sections = pdps[pdpIndex].sections.filter((_, i) => i !== sectionIndex);
    pdps[pdpIndex] = { ...pdps[pdpIndex], sections };
    setGeneratedContent({ ...generatedContent, pdpInfographics: pdps });
  };

  const handleAddPDPSlide = () => {
    if (!generatedContent) return;
    const newPDP: PDPInfographic = {
      slideNumber: generatedContent.pdpInfographics.length + 1,
      title: "New Infographic",
      layoutType: "general",
      headline: "Core Benefit Headline CTA",
      sections: [
        { title: "Point 1", content: ["Detail description of benefit"] }
      ]
    };
    setGeneratedContent({
      ...generatedContent,
      pdpInfographics: [...generatedContent.pdpInfographics, newPDP]
    });
  };

  const handleDeletePDPSlide = (index: number) => {
    if (!generatedContent) return;
    const pdps = generatedContent.pdpInfographics
      .filter((_, i) => i !== index)
      .map((pdp, i) => ({ ...pdp, slideNumber: i + 1 }));
    setGeneratedContent({ ...generatedContent, pdpInfographics: pdps });
  };

  // Refine single A+ slide
  const handleRefineAPlus = async (index: number) => {
    const slide = generatedContent?.aplusSlides[index];
    const refPrompt = aplusRefineTexts[index];
    if (!slide || !refPrompt || !refPrompt.trim()) return;

    const refKey = `aplus-${index}`;
    setRefineLoading(prev => ({ ...prev, [refKey]: true }));
    setError(null);

    try {
      const productInfo = { productName, category, tone, rawDetails, platform, market };
      const activeModel = modelName === 'custom' ? customModel : modelName;
      const activeApiKey = authType === 'proxy' ? 'SYSTEM_PROXY' : customApiKey;
      const updatedSlide = await regenerateSingleSlide(activeApiKey, productInfo, slide, refPrompt, activeModel);
      
      const slides = [...(generatedContent?.aplusSlides || [])];
      slides[index] = updatedSlide;
      setGeneratedContent(prev => prev ? { ...prev, aplusSlides: slides } : null);
      
      // Clear refinement input
      setAplusRefineTexts(prev => ({ ...prev, [index]: '' }));
    } catch (err: any) {
      setError(`Failed to refine slide ${index + 1}: ` + err.message);
    } finally {
      setRefineLoading(prev => ({ ...prev, [refKey]: false }));
    }
  };

  // Refine single PDP infographic
  const handleRefinePDP = async (index: number) => {
    const pdp = generatedContent?.pdpInfographics[index];
    const refPrompt = pdpRefineTexts[index];
    if (!pdp || !refPrompt || !refPrompt.trim()) return;

    const refKey = `pdp-${index}`;
    setRefineLoading(prev => ({ ...prev, [refKey]: true }));
    setError(null);

    try {
      const productInfo = { productName, category, tone, rawDetails, platform, market };
      const activeModel = modelName === 'custom' ? customModel : modelName;
      const activeApiKey = authType === 'proxy' ? 'SYSTEM_PROXY' : customApiKey;
      const updatedPDP = await regenerateSinglePDP(activeApiKey, productInfo, pdp, refPrompt, activeModel);
      
      const pdps = [...(generatedContent?.pdpInfographics || [])];
      pdps[index] = updatedPDP;
      setGeneratedContent(prev => prev ? { ...prev, pdpInfographics: pdps } : null);
      
      // Clear refinement input
      setPdpRefineTexts(prev => ({ ...prev, [index]: '' }));
    } catch (err: any) {
      setError(`Failed to refine infographic ${index + 1}: ` + err.message);
    } finally {
      setRefineLoading(prev => ({ ...prev, [refKey]: false }));
    }
  };

  // Listing Mode Handlers
  const handleRefineListing = async () => {
    if (!generatedListingContent || !listingRefineText.trim()) return;

    const refKey = 'listing';
    setRefineLoading(prev => ({ ...prev, [refKey]: true }));
    setError(null);

    try {
      const productInfo = { productName, category, tone, rawDetails, platform, market };
      const activeModel = modelName === 'custom' ? customModel : modelName;
      const activeApiKey = authType === 'proxy' ? 'SYSTEM_PROXY' : customApiKey;
      const updatedListing = await regenerateListing(activeApiKey, productInfo, generatedListingContent, listingRefineText, activeModel);
      setGeneratedListingContent(updatedListing);
      setListingRefineText('');
    } catch (err: any) {
      setError("Failed to refine listing: " + err.message);
    } finally {
      setRefineLoading(prev => ({ ...prev, [refKey]: false }));
    }
  };

  const [isOptimizingKeywords, setIsOptimizingKeywords] = useState(false);

  const handleOptimizeKeywords = async () => {
    if (!generatedListingContent) return;

    const allTargetKeywords = Array.from(new Set([
      ...(generatedListingContent.seoKeywords || []),
      ...customTrackedKeywords
    ]));

    if (allTargetKeywords.length === 0) return;

    setIsOptimizingKeywords(true);
    setError(null);

    const activeApiKey = authType === 'proxy' ? 'SYSTEM_PROXY' : customApiKey;
    const activeModel = modelName === 'custom' ? customModel : modelName;
    const productInfo = { productName, category, tone, rawDetails, platform, market };

    try {
      const optimizedListing = await optimizeListingWithKeywords(
        activeApiKey,
        productInfo,
        generatedListingContent,
        allTargetKeywords,
        activeModel
      );
      setGeneratedListingContent(optimizedListing);
      setCustomTrackedKeywords([]);
    } catch (err: any) {
      setError("Failed to optimize listing keywords: " + err.message);
    } finally {
      setIsOptimizingKeywords(false);
    }
  };

  const handleUpdateListing = (updated: Partial<ListingContent>) => {
    if (!generatedListingContent) return;
    setGeneratedListingContent({ ...generatedListingContent, ...updated });
  };

  const handleUpdateListingListItem = (field: 'benefits' | 'features' | 'howToUse' | 'cautionsWarnings', index: number, val: string) => {
    if (!generatedListingContent) return;
    const items = [...generatedListingContent[field]];
    items[index] = val;
    setGeneratedListingContent({ ...generatedListingContent, [field]: items });
  };

  const handleAddListingListItem = (field: 'benefits' | 'features' | 'howToUse' | 'cautionsWarnings') => {
    if (!generatedListingContent) return;
    const items = [...generatedListingContent[field], "New point detail..."];
    setGeneratedListingContent({ ...generatedListingContent, [field]: items });
  };

  const handleDeleteListingListItem = (field: 'benefits' | 'features' | 'howToUse' | 'cautionsWarnings', index: number) => {
    if (!generatedListingContent) return;
    const items = generatedListingContent[field].filter((_, i) => i !== index);
    setGeneratedListingContent({ ...generatedListingContent, [field]: items });
  };

  const getCompiledListingText = (): string => {
    if (!generatedListingContent) return '';
    let text = `=== PRODUCT LISTING: ${generatedListingContent.productName.toUpperCase()} ===\n`;
    text += `Category: ${generatedListingContent.category} | Tone: ${generatedListingContent.tone}\n\n`;
    
    text += `[PRODUCT DESCRIPTION]\n`;
    text += `${generatedListingContent.description}\n\n`;
    
    text += `[KEY BENEFITS]\n`;
    generatedListingContent.benefits.forEach(b => {
      text += `- ${b}\n`;
    });
    text += `\n`;
    
    text += `[HIGHLIGHTED FEATURES]\n`;
    generatedListingContent.features.forEach(f => {
      text += `- ${f}\n`;
    });
    text += `\n`;
    
    text += `[HOW TO USE]\n`;
    generatedListingContent.howToUse.forEach((h, i) => {
      text += `${i + 1}. ${h}\n`;
    });
    text += `\n`;
    
    text += `[CAUTIONS & WARNINGS]\n`;
    generatedListingContent.cautionsWarnings.forEach(c => {
      text += `- ${c}\n`;
    });
    
    return text;
  };

  const handleCopyListingFull = () => {
    if (!generatedListingContent) return;
    navigator.clipboard.writeText(getCompiledListingText());
    setCopiedListingSection('full');
    setTimeout(() => setCopiedListingSection(null), 2000);
  };

  const handleCopyListingSection = (sectionName: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedListingSection(sectionName);
    setTimeout(() => setCopiedListingSection(null), 2000);
  };

  // Clipboard Copiers
  const handleCopyWholeSet = () => {
    if (!generatedContent) return;

    let text = `=== PRODUCT COPY STRATEGY: ${generatedContent.productName} ===\n`;
    text += `Category: ${generatedContent.category} | Tone: ${generatedContent.tone}\n\n`;

    text += `--- TAB 1: AMAZON A+ CONTENT COPY ---\n`;
    generatedContent.aplusSlides.forEach((slide) => {
      text += `[Slide ${slide.slideNumber}] Theme: ${slide.title}\n`;
      text += `Module: ${slide.moduleSuggestion}\n`;
      text += `HEADLINE CTA: ${slide.headline}\n`;
      text += `BULLET POINTS:\n`;
      slide.bulletPoints.forEach(pt => {
        text += `- ${pt}\n`;
      });
      text += `\n`;
    });

    text += `--- TAB 2: PDP INFOGRAPHICS COPY ---\n`;
    generatedContent.pdpInfographics.forEach((pdp) => {
      text += `[PDP Slide ${pdp.slideNumber}] Title: ${pdp.title} (${pdp.layoutType})\n`;
      text += `HEADLINE: ${pdp.headline}\n`;
      pdp.sections.forEach(sec => {
        text += `> Section: ${sec.title}\n`;
        if (Array.isArray(sec.content)) {
          sec.content.forEach(p => {
            text += `  - ${p}\n`;
          });
        } else {
          text += `  ${sec.content}\n`;
        }
      });
      text += `\n`;
    });

    navigator.clipboard.writeText(text);
    setCopiedSetType('all');
    setTimeout(() => setCopiedSetType(null), 2000);
  };

  const handleCopyAplusSetOnly = () => {
    if (!generatedContent) return;

    let text = `=== AMAZON A+ CONTENT COPY: ${generatedContent.productName} ===\n`;
    text += `Category: ${generatedContent.category} | Tone: ${generatedContent.tone}\n\n`;

    generatedContent.aplusSlides.forEach((slide) => {
      text += `[Slide ${slide.slideNumber}] Theme: ${slide.title}\n`;
      text += `Module: ${slide.moduleSuggestion}\n`;
      text += `HEADLINE CTA: ${slide.headline}\n`;
      text += `BULLET POINTS:\n`;
      slide.bulletPoints.forEach(pt => {
        text += `- ${pt}\n`;
      });
      text += `\n`;
    });

    navigator.clipboard.writeText(text);
    setCopiedSetType('aplus');
    setTimeout(() => setCopiedSetType(null), 2000);
  };

  const handleCopyPdpSetOnly = () => {
    if (!generatedContent) return;

    let text = `=== PDP INFOGRAPHICS COPY: ${generatedContent.productName} ===\n`;
    text += `Category: ${generatedContent.category} | Tone: ${generatedContent.tone}\n\n`;

    generatedContent.pdpInfographics.forEach((pdp) => {
      text += `[PDP Slide ${pdp.slideNumber}] Title: ${pdp.title} (${pdp.layoutType})\n`;
      text += `HEADLINE: ${pdp.headline}\n`;
      pdp.sections.forEach(sec => {
        text += `> Section: ${sec.title}\n`;
        if (Array.isArray(sec.content)) {
          sec.content.forEach(p => {
            text += `  - ${p}\n`;
          });
        } else {
          text += `  ${sec.content}\n`;
        }
      });
      text += `\n`;
    });

    navigator.clipboard.writeText(text);
    setCopiedSetType('pdp');
    setTimeout(() => setCopiedSetType(null), 2000);
  };

  const handleCopyAPlusSlide = (slide: APlusSlide, idx: number) => {
    let text = `[A+ Content Slide ${slide.slideNumber}] Theme: ${slide.title}\n`;
    text += `Suggested Module: ${slide.moduleSuggestion}\n`;
    text += `Headline CTA: ${slide.headline}\n`;
    text += `Bullet Points:\n`;
    slide.bulletPoints.forEach((pt) => {
      text += `- ${pt}\n`;
    });

    navigator.clipboard.writeText(text);
    const key = `aplus-${idx}`;
    setCopiedSlideId(key);
    setTimeout(() => setCopiedSlideId(null), 2000);
  };

  const handleCopyPDPSlide = (pdp: PDPInfographic, idx: number) => {
    let text = `[PDP Infographic Slide ${pdp.slideNumber}] Title: ${pdp.title}\n`;
    text += `Layout Type: ${pdp.layoutType}\n`;
    text += `Headline: ${pdp.headline}\n`;
    text += `Sections:\n`;
    pdp.sections.forEach((sec) => {
      text += `* ${sec.title}\n`;
      if (Array.isArray(sec.content)) {
        sec.content.forEach((bullet) => {
          text += `  - ${bullet}\n`;
        });
      } else {
        text += `  ${sec.content}\n`;
      }
    });

    navigator.clipboard.writeText(text);
    const key = `pdp-${idx}`;
    setCopiedSlideId(key);
    setTimeout(() => setCopiedSlideId(null), 2000);
  };

  const handleExportMarkdown = () => {
    if (toolMode === 'listing') {
      if (!generatedListingContent) return;

      let md = `# Product Listing Strategy: ${generatedListingContent.productName}\n\n`;
      md += `* **Category:** ${generatedListingContent.category}\n`;
      md += `* **Tone:** ${generatedListingContent.tone}\n\n`;
      md += `## Product Description\n\n${generatedListingContent.description}\n\n`;

      md += `## Key Benefits\n\n`;
      generatedListingContent.benefits.forEach(pt => {
        md += `* ${pt}\n`;
      });
      md += `\n`;

      md += `## Highlighted Features\n\n`;
      generatedListingContent.features.forEach(pt => {
        md += `* ${pt}\n`;
      });
      md += `\n`;

      md += `## How to Use\n\n`;
      generatedListingContent.howToUse.forEach((pt, idx) => {
        md += `${idx + 1}. ${pt}\n`;
      });
      md += `\n`;

      md += `## Cautions & Warnings\n\n`;
      generatedListingContent.cautionsWarnings.forEach(pt => {
        md += `* ${pt}\n`;
      });

      const blob = new Blob([md], { type: 'text/markdown' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${productName.toLowerCase().replace(/\s+/g, '-')}-listing-copy.md`;
      link.click();
      URL.revokeObjectURL(url);
    } else {
      if (!generatedContent) return;

      let md = `# Copywriting Strategy: ${generatedContent.productName}\n\n`;
      md += `* **Category:** ${generatedContent.category}\n`;
      md += `* **Tone:** ${generatedContent.tone}\n\n`;
      md += `## Part 1: Amazon A+ Content Copy\n\n`;

      generatedContent.aplusSlides.forEach(slide => {
        md += `### Slide ${slide.slideNumber}: ${slide.title}\n`;
        md += `* **Suggested A+ Module:** \`${slide.moduleSuggestion}\`\n\n`;
        md += `> **Headline / CTA:** ${slide.headline}\n\n`;
        md += `**Copy Points:**\n`;
        slide.bulletPoints.forEach(pt => {
          md += `* ${pt}\n`;
        });
        md += `\n---\n\n`;
      });

      md += `## Part 2: PDP Infographics Copy\n\n`;
      generatedContent.pdpInfographics.forEach(pdp => {
        md += `### PDP Infographic ${pdp.slideNumber}: ${pdp.title}\n`;
        md += `* **Visual Layout Type:** \`${pdp.layoutType}\`\n\n`;
        md += `> **Headline:** ${pdp.headline}\n\n`;
        pdp.sections.forEach(sec => {
          md += `#### ${sec.title}\n`;
          if (Array.isArray(sec.content)) {
            sec.content.forEach(p => {
              md += `* ${p}\n`;
            });
          } else {
            md += `${sec.content}\n`;
          }
          md += `\n`;
        });
        md += `\n---\n\n`;
      });

      const blob = new Blob([md], { type: 'text/markdown' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${productName.toLowerCase().replace(/\s+/g, '-')}-copy-strategy.md`;
      link.click();
      URL.revokeObjectURL(url);
    }
  };

  return (
    <div className="app-container">
      {/* Launch Splash Screen Mode Selection Popup */}
      {showSplash && (
        <div className="splash-overlay animate-fade-in">
          <div className="splash-card">
            <div className="splash-logo">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" fill="#009688" />
                <path d="M12 5v14M5 12h14" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
            <h2>Choose Your strategy tool version</h2>
            <p className="splash-subheading">Select the mode optimized for your copywriting needs. You can switch between them at any time from the top bar.</p>
            
            <div className="splash-options-grid">
              <div 
                className="splash-option-card"
                onClick={() => {
                  setToolMode('storyboard');
                  localStorage.setItem('aplus_creator_toolmode', 'storyboard');
                  setShowSplash(false);
                }}
              >
                <div className="option-icon">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                    <line x1="9" y1="3" x2="9" y2="21"/>
                    <line x1="15" y1="3" x2="15" y2="21"/>
                    <line x1="3" y1="9" x2="21" y2="9"/>
                    <line x1="3" y1="15" x2="21" y2="15"/>
                  </svg>
                </div>
                <h3>Storyboard Creator</h3>
                <p>Generate visual slide-by-slide copy grids with modular layout templates, 1:1 image ratios, and 16:9 infographic skeletons. Ideal for Amazon A+ Content & product graphics.</p>
                <button className="btn-splash-select">Choose Storyboard Creator</button>
              </div>

              <div 
                className="splash-option-card"
                onClick={() => {
                  setToolMode('listing');
                  localStorage.setItem('aplus_creator_toolmode', 'listing');
                  setShowSplash(false);
                }}
              >
                <div className="option-icon">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14 2 14 8 20 8"/>
                    <line x1="16" y1="13" x2="8" y2="13"/>
                    <line x1="16" y1="17" x2="8" y2="17"/>
                    <polyline points="10 9 9 9 8 9"/>
                  </svg>
                </div>
                <h3>Listing Copy Generator</h3>
                <p>Generate structured listing descriptions, key benefits, technical features, usage instructions, and safety warnings in a unified, copy-pasteable block. Ideal for standard PDP listings.</p>
                <button className="btn-splash-select">Choose Listing Generator</button>
              </div>
            </div>
            
            <div className="splash-footer">
              <label className="checkbox-container">
                <input 
                  type="checkbox" 
                  onChange={(e) => {
                    if (e.target.checked) {
                      localStorage.setItem('aplus_creator_skip_splash', 'true');
                    } else {
                      localStorage.removeItem('aplus_creator_skip_splash');
                    }
                  }}
                />
                <span className="checkmark"></span>
                Remember my choice (skip this screen next time)
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Header Bar */}
      <header className="app-header">
        <div className="header-brand">
          <div className="brand-logo">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" fill="#009688" />
              <path d="M12 5v14M5 12h14" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
          <div>
            <h1>A+ Content Strategist</h1>
            <p className="subtitle">High-converting Amazon & Nahdi Copy Creator</p>
          </div>
        </div>

        <div className="header-actions">
          {/* Mode Switcher Toggle */}
          <div className="mode-toggle-pills">
            <button 
              className={`pill-btn ${toolMode === 'storyboard' ? 'active' : ''}`}
              onClick={() => {
                setToolMode('storyboard');
                localStorage.setItem('aplus_creator_toolmode', 'storyboard');
              }}
            >
              Storyboard Mode
            </button>
            <button 
              className={`pill-btn ${toolMode === 'listing' ? 'active' : ''}`}
              onClick={() => {
                setToolMode('listing');
                localStorage.setItem('aplus_creator_toolmode', 'listing');
              }}
            >
              Listing Mode
            </button>
          </div>

          <button 
            className={`btn-settings-toggle ${showSettings ? 'active' : ''}`}
            onClick={() => setShowSettings(!showSettings)}
            title="Configure API Settings"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3"/>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
            </svg>
            Settings
          </button>
        </div>

        {/* Settings Expandable Drawer */}
        {showSettings && (
          <div className="settings-drawer">
            <div className="drawer-content">
              <h3>API Configuration</h3>
              <p className="drawer-help">Your settings are saved locally in your browser's memory.</p>
              
              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.35rem' }}>Authentication Method</label>
                <select 
                  value={authType} 
                  onChange={e => {
                    const val = e.target.value as 'proxy' | 'custom';
                    setAuthType(val);
                    localStorage.setItem('aplus_creator_authtype', val);
                  }}
                >
                  <option value="proxy">Secure Netlify Proxy (Hosted Dev Key)</option>
                  <option value="custom">Custom API Key (Enter your own key)</option>
                </select>
              </div>

              {authType === 'custom' && (
                <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.35rem' }}>Gemini API Key</label>
                  <input 
                    type="password" 
                    value={customApiKey} 
                    onChange={handleCustomApiKeyChange}
                    placeholder="AIzaSy..." 
                  />
                </div>
              )}

              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.35rem' }}>Gemini Model</label>
                <select 
                  value={modelName} 
                  onChange={e => {
                    const val = e.target.value;
                    setModelName(val);
                    localStorage.setItem('aplus_creator_modelname', val);
                    setShowCustomModelInput(val === 'custom');
                  }}
                >
                  <option value="gemini-3.5-flash">gemini-3.5-flash (Latest Flash - Recommended)</option>
                  <option value="gemini-3-flash-preview">gemini-3-flash-preview (Preview)</option>
                  <option value="gemini-2.5-flash">gemini-2.5-flash (Standard Fast)</option>
                  <option value="gemini-2.5-pro">gemini-2.5-pro (Standard High-Quality)</option>
                  <option value="gemini-1.5-flash">gemini-1.5-flash (Legacy Fast / Highly Stable)</option>
                  <option value="gemini-1.5-pro">gemini-1.5-pro (Legacy High-Quality / Highly Stable)</option>
                  <option value="custom">custom (Type manually...)</option>
                </select>
              </div>

              {showCustomModelInput && (
                <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.35rem' }}>Custom Model ID</label>
                  <input 
                    type="text" 
                    value={customModel} 
                    onChange={e => {
                      const val = e.target.value;
                      setCustomModel(val);
                      localStorage.setItem('aplus_creator_custommodel', val);
                    }}
                    placeholder="e.g., gemini-2.0-pro-exp" 
                  />
                </div>
              )}

              <button className="btn-close-settings" onClick={() => setShowSettings(false)}>
                Done
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Workspace Layout */}
      <main className="app-workspace">
        {/* Left Control Panel (Form Inputs) */}
        <section className="control-panel">
          <div className="card panel-card">
            <h2>Product Details</h2>
            <p className="section-desc">Configure the strategist's parameters and provide product details.</p>

            <div className="form-group">
              <label htmlFor="product-name">Product Name</label>
              <input 
                id="product-name"
                type="text" 
                value={productName}
                onChange={e => setProductName(e.target.value)}
                placeholder="e.g. CeraVera Hydrating Vitamin Serum" 
              />
            </div>

            <div className="form-row">
              <div className="form-group half">
                <label htmlFor="platform-select">Platform</label>
                <select
                  id="platform-select"
                  value={platform}
                  onChange={e => {
                    const val = e.target.value;
                    setPlatform(val);
                    localStorage.setItem('aplus_creator_platform', val);
                    // Reset market to first available for new platform
                    const firstMarket = platformMarkets[val]?.[0] || 'KSA';
                    setMarket(firstMarket);
                    localStorage.setItem('aplus_creator_market', firstMarket);
                  }}
                >
                  <option value="Nahdi Online">Nahdi Online</option>
                  <option value="Amazon">Amazon</option>
                </select>
              </div>

              <div className="form-group half">
                <label htmlFor="market-select">Market</label>
                <select
                  id="market-select"
                  value={market}
                  onChange={e => {
                    const val = e.target.value;
                    setMarket(val);
                    localStorage.setItem('aplus_creator_market', val);
                  }}
                >
                  {availableMarkets.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group half">
                <label htmlFor="category-select">Product Category</label>
                <select 
                  id="category-select"
                  value={category} 
                  onChange={e => setCategory(e.target.value)}
                >
                  {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                </select>
              </div>

              <div className="form-group half">
                <label htmlFor="tone-select">Copywriting Tone</label>
                <select 
                  id="tone-select"
                  value={tone} 
                  onChange={e => setTone(e.target.value)}
                >
                  {tones.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>

            {toolMode === 'storyboard' && (
              <div className="form-row">
                <div className="form-group half">
                  <label htmlFor="slide-count-select">A+ Slides</label>
                  <select 
                    id="slide-count-select"
                    value={slideCountOpt} 
                    onChange={e => setSlideCountOpt(e.target.value)}
                  >
                    <option value="auto">Auto (AI decides, default 5)</option>
                    <option value="5">Force 5 Slides</option>
                    <option value="6">Force 6 Slides</option>
                    <option value="7">Force 7 Slides</option>
                    <option value="8">Force 8 Slides</option>
                  </select>
                </div>

                <div className="form-group half">
                  <label htmlFor="pdp-count-select">PDP Infographics</label>
                  <select
                    id="pdp-count-select"
                    value={pdpSlideCount}
                    onChange={e => setPdpSlideCount(e.target.value)}
                  >
                    <option value="auto">Auto (AI decides, 2–3)</option>
                    <option value="2">Force 2 Slides</option>
                    <option value="3">Force 3 Slides</option>
                    <option value="4">Force 4 Slides</option>
                    <option value="5">Force 5 Slides</option>
                  </select>
                </div>
              </div>
            )}

            <div className="form-group">
              <label htmlFor="custom-instructions">
                {toolMode === 'listing' ? "Specific Copy Instructions (Optional)" : "Specific Slide / Infographic Requests (Optional)"}
              </label>
              <textarea 
                id="custom-instructions"
                value={customInstructions}
                onChange={e => setCustomInstructions(e.target.value)}
                rows={3}
                placeholder={toolMode === 'listing' 
                  ? "e.g., Include a section on organic source tracking, or focus heavily on dermatologist recommendations." 
                  : "e.g., Include a slide showing the range of products, or a comparison table comparing with general creams, or a daily routine slide."
                }
              />
            </div>

            {toolMode === 'listing' && (
              <div className="form-group animate-fade-in">
                <label htmlFor="preflight-keywords">Target SEO Keywords (Optional, comma-separated)</label>
                <input 
                  type="text" 
                  id="preflight-keywords"
                  value={preFlightKeywordsInput}
                  onChange={e => setPreFlightKeywordsInput(e.target.value)}
                  placeholder="e.g. hyaluronic acid, skin hydration, anti-aging, dermatologist recommended"
                />
                <span className="text-secondary text-xs" style={{ marginTop: '0.25rem', display: 'block' }}>
                  These keywords will be prioritized and woven naturally into the generated listing copy.
                </span>
              </div>
            )}

            <div className="form-group">
              <label htmlFor="product-details">Product Details / Benefits / Ingredients</label>
              <textarea 
                id="product-details"
                value={rawDetails}
                onChange={e => setRawDetails(e.target.value)}
                rows={8}
                placeholder="Paste description, raw bullet points, key specifications, ingredients, or brand guidelines here..."
              />
            </div>

            {error && <div className="error-banner">{error}</div>}

            <div className="actions-row">
              <button 
                className={`btn-primary ${isLoading ? 'loading' : ''}`}
                onClick={handleGenerate}
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <span className="spinner"></span>
                    Generating Strategy...
                  </>
                ) : "Create Copy Strategy"}
              </button>
            </div>

            <div className="demo-section">
              <span className="demo-label">Or test with demo products:</span>
              <div className="demo-buttons">
                <button className="btn-secondary text-sm" onClick={() => handleLoadDemo('skinCare')}>
                  Skin Care Demo
                </button>
                <button className="btn-secondary text-sm" onClick={() => handleLoadDemo('vitamins')}>
                  Vitamins Demo
                </button>
              </div>
            </div>
          </div>

          {isLoading && progressLog.length > 0 && (
            <div className="card progress-card">
              <h3>Strategist Log</h3>
              <div className="progress-list">
                {progressLog.map((step, idx) => (
                  <div key={idx} className="progress-step animate-fade-in">
                    <span className="step-bullet"></span>
                    {step}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Right Output Workspace */}
        <section className="output-workspace">
          {toolMode === 'listing' ? (
            !generatedListingContent ? (
              <div className="empty-state animate-fade-in">
                <div className="empty-icon">
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <h2>Listing Copy Workspace</h2>
                <p>Configure details and generate to view your fully structured, copy-pasteable product description and guides here.</p>
                <p className="text-secondary text-sm">Pro-Tip: Click one of the demo buttons on the left to see how the system structures listing copy offline immediately.</p>
              </div>
            ) : (
              <div className="listing-output-layout animate-fade-in">
                <div className="workspace-tabs-container">
                  {/* Workspace Header Toolbar */}
                  <div className="toolbar-header">
                    <div className="tab-buttons">
                      <button 
                        className={`tab-btn ${activeListingTab === 'editor' ? 'active' : ''}`}
                        onClick={() => setActiveListingTab('editor')}
                      >
                        Listing Section Editor
                      </button>
                      <button 
                        className={`tab-btn ${activeListingTab === 'raw' ? 'active' : ''}`}
                        onClick={() => setActiveListingTab('raw')}
                      >
                        Copy-Pasteable Block Preview
                      </button>
                    </div>

                    <div className="toolbar-actions">
                      <button 
                        className="btn-secondary btn-icon" 
                        onClick={handleCopyListingFull} 
                        title="Copy full compiled listing to clipboard"
                        style={{ backgroundColor: 'var(--primary-light)', borderColor: 'var(--primary)', color: 'var(--primary)' }}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                        </svg>
                        {copiedListingSection === 'full' ? '✓ Copied Listing!' : 'Copy Full Listing'}
                      </button>

                      <button className="btn-secondary btn-icon" onClick={handleExportMarkdown} title="Download Markdown listing file">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4m4-5l5 5 5-5m-5 5V3"/>
                        </svg>
                        Export .MD
                      </button>
                    </div>
                  </div>

                  {/* Tab Content Panel */}
                  <div className="tab-pane">
                    {activeListingTab === 'editor' && (
                      <div className="slides-container space-y-6">
                        {/* Description Card */}
                        <div className="card slide-card">
                          <div className="slide-card-header">
                            <div className="slide-meta">
                              <span className="slide-badge">Section 1</span>
                              <span className="slide-section-title">Product Description</span>
                            </div>
                            <button 
                              className="btn-copy-sm"
                              onClick={() => handleCopyListingSection('desc', generatedListingContent.description)}
                            >
                              {copiedListingSection === 'desc' ? '✓ Copied' : 'Copy Description'}
                            </button>
                          </div>
                          <div className="copy-editor-fields">
                            <div className="field-group">
                              <label className="field-label">Listing Paragraph Copy</label>
                              <textarea 
                                className="section-textarea"
                                value={generatedListingContent.description}
                                onChange={e => handleUpdateListing({ description: e.target.value })}
                                rows={5}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Benefits Card */}
                        <div className="card slide-card">
                          <div className="slide-card-header">
                            <div className="slide-meta">
                              <span className="slide-badge">Section 2</span>
                              <span className="slide-section-title">Key Benefits</span>
                            </div>
                            <button 
                              className="btn-copy-sm"
                              onClick={() => handleCopyListingSection('benefits', generatedListingContent.benefits.map(b => `- ${b}`).join('\n'))}
                            >
                              {copiedListingSection === 'benefits' ? '✓ Copied' : 'Copy Benefits'}
                            </button>
                          </div>
                          <div className="copy-editor-fields">
                            <div className="field-group">
                              <label className="field-label">Benefits List ({generatedListingContent.benefits.length} items)</label>
                              <div className="bullet-inputs-list">
                                {generatedListingContent.benefits.map((b, idx) => (
                                  <div key={idx} className="bullet-input-wrapper">
                                    <span className="bullet-marker">•</span>
                                    <textarea 
                                      className="bullet-input"
                                      value={b}
                                      onChange={e => handleUpdateListingListItem('benefits', idx, e.target.value)}
                                      rows={2}
                                    />
                                    <button className="btn-delete-bullet" onClick={() => handleDeleteListingListItem('benefits', idx)}>&times;</button>
                                  </div>
                                ))}
                              </div>
                              <button className="btn-add-bullet" onClick={() => handleAddListingListItem('benefits')}>+ Add Benefit</button>
                            </div>
                          </div>
                        </div>

                        {/* Features Card */}
                        <div className="card slide-card">
                          <div className="slide-card-header">
                            <div className="slide-meta">
                              <span className="slide-badge">Section 3</span>
                              <span className="slide-section-title">Highlighted Features</span>
                            </div>
                            <button 
                              className="btn-copy-sm"
                              onClick={() => handleCopyListingSection('features', generatedListingContent.features.map(f => `- ${f}`).join('\n'))}
                            >
                              {copiedListingSection === 'features' ? '✓ Copied' : 'Copy Features'}
                            </button>
                          </div>
                          <div className="copy-editor-fields">
                            <div className="field-group">
                              <label className="field-label">Features & Specs List ({generatedListingContent.features.length} items)</label>
                              <div className="bullet-inputs-list">
                                {generatedListingContent.features.map((f, idx) => (
                                  <div key={idx} className="bullet-input-wrapper">
                                    <span className="bullet-marker">•</span>
                                    <textarea 
                                      className="bullet-input"
                                      value={f}
                                      onChange={e => handleUpdateListingListItem('features', idx, e.target.value)}
                                      rows={2}
                                    />
                                    <button className="btn-delete-bullet" onClick={() => handleDeleteListingListItem('features', idx)}>&times;</button>
                                  </div>
                                ))}
                              </div>
                              <button className="btn-add-bullet" onClick={() => handleAddListingListItem('features')}>+ Add Feature</button>
                            </div>
                          </div>
                        </div>

                        {/* How To Use Card */}
                        <div className="card slide-card">
                          <div className="slide-card-header">
                            <div className="slide-meta">
                              <span className="slide-badge">Section 4</span>
                              <span className="slide-section-title">How To Use</span>
                            </div>
                            <button 
                              className="btn-copy-sm"
                              onClick={() => handleCopyListingSection('use', generatedListingContent.howToUse.map((h, i) => `${i + 1}. ${h}`).join('\n'))}
                            >
                              {copiedListingSection === 'use' ? '✓ Copied' : 'Copy Steps'}
                            </button>
                          </div>
                          <div className="copy-editor-fields">
                            <div className="field-group">
                              <label className="field-label">Usage Instructions ({generatedListingContent.howToUse.length} steps)</label>
                              <div className="bullet-inputs-list">
                                {generatedListingContent.howToUse.map((h, idx) => (
                                  <div key={idx} className="bullet-input-wrapper">
                                    <span className="bullet-marker">{idx + 1}.</span>
                                    <textarea 
                                      className="bullet-input"
                                      value={h}
                                      onChange={e => handleUpdateListingListItem('howToUse', idx, e.target.value)}
                                      rows={2}
                                    />
                                    <button className="btn-delete-bullet" onClick={() => handleDeleteListingListItem('howToUse', idx)}>&times;</button>
                                  </div>
                                ))}
                              </div>
                              <button className="btn-add-bullet" onClick={() => handleAddListingListItem('howToUse')}>+ Add Step</button>
                            </div>
                          </div>
                        </div>

                        {/* Cautions and Warnings Card */}
                        <div className="card slide-card">
                          <div className="slide-card-header">
                            <div className="slide-meta">
                              <span className="slide-badge">Section 5</span>
                              <span className="slide-section-title">Cautions & Warnings</span>
                            </div>
                            <button 
                              className="btn-copy-sm"
                              onClick={() => handleCopyListingSection('cautions', generatedListingContent.cautionsWarnings.map(c => `- ${c}`).join('\n'))}
                            >
                              {copiedListingSection === 'cautions' ? '✓ Copied' : 'Copy Cautions'}
                            </button>
                          </div>
                          <div className="copy-editor-fields">
                            <div className="field-group">
                              <label className="field-label">Safety & Storage List ({generatedListingContent.cautionsWarnings.length} items)</label>
                              <div className="bullet-inputs-list">
                                {generatedListingContent.cautionsWarnings.map((c, idx) => (
                                  <div key={idx} className="bullet-input-wrapper">
                                    <span className="bullet-marker">•</span>
                                    <textarea 
                                      className="bullet-input"
                                      value={c}
                                      onChange={e => handleUpdateListingListItem('cautionsWarnings', idx, e.target.value)}
                                      rows={2}
                                    />
                                    <button className="btn-delete-bullet" onClick={() => handleDeleteListingListItem('cautionsWarnings', idx)}>&times;</button>
                                  </div>
                                ))}
                              </div>
                              <button className="btn-add-bullet" onClick={() => handleAddListingListItem('cautionsWarnings')}>+ Add Note</button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {activeListingTab === 'raw' && (
                      <div className="raw-preview-card card">
                        <div className="raw-preview-header">
                          <span>Copy-Paste Workspace</span>
                          <button className="btn-primary text-xs" style={{ width: 'auto' }} onClick={handleCopyListingFull}>
                            {copiedListingSection === 'full' ? '✓ Copied to Clipboard!' : 'Copy Full Block'}
                          </button>
                        </div>
                        <textarea 
                          className="raw-compiled-textarea"
                          readOnly
                          value={getCompiledListingText()}
                          rows={22}
                        />
                      </div>
                    )}

                    {/* Listing Refinement box */}
                    <div className="card slide-card" style={{ marginTop: '1.5rem' }}>
                      <h3 style={{ fontSize: '0.9rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>Refine Product Listing Copy</h3>
                      <p className="text-secondary text-xs" style={{ marginBottom: '0.75rem' }}>Instruct the strategist to revise the entire copy block (e.g. "Add a highlight about clinical trials", "Change tone to more conversational").</p>
                      <div className="slide-refine-box" style={{ marginTop: 0, border: 'none', padding: 0 }}>
                        <input 
                          type="text" 
                          value={listingRefineText}
                          onChange={e => setListingRefineText(e.target.value)}
                          placeholder="Describe listing changes..." 
                        />
                        <button 
                          className={`btn-refine ${refineLoading['listing'] ? 'loading' : ''}`}
                          onClick={handleRefineListing}
                          disabled={refineLoading['listing'] || !listingRefineText.trim()}
                        >
                          {refineLoading['listing'] ? "Refining..." : "Refine Listing"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* SEO Optimization Assistant Pane */}
                <aside className="seo-optimization-pane card animate-fade-in">
                  <div className="seo-pane-header">
                    <h3>SEO Optimizer</h3>
                    <div className="seo-score-badge-wrapper">
                      <div className="seo-score-circle" style={{ borderColor: getScoreColor(calculateSEOScore()) }}>
                        <span className="score-val" style={{ color: getScoreColor(calculateSEOScore()) }}>{calculateSEOScore()}%</span>
                        <span className="score-lbl">Score</span>
                      </div>
                    </div>
                  </div>

                  <p className="seo-pane-desc">Target keywords tracked in your copy. Use them in description, features, or benefits to raise your score.</p>

                  <button 
                    className="btn-primary" 
                    onClick={handleOptimizeKeywords}
                    disabled={isOptimizingKeywords || calculateSEOScore() === 100}
                    style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', justifyContent: 'center', width: '100%', padding: '0.6rem 1rem', fontSize: '0.85rem', marginTop: '0.25rem' }}
                  >
                    {isOptimizingKeywords ? (
                      <>
                        <span className="spinner"></span>
                        Integrating Keywords...
                      </>
                    ) : (
                      <>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <polygon points="12 2 2 7 12 12 22 7 12 2"/>
                          <polyline points="2 17 12 22 22 17"/>
                          <polyline points="2 12 12 17 22 12"/>
                        </svg>
                        Auto-Inject Keywords
                      </>
                    )}
                  </button>

                  <div className="seo-keywords-section">
                    <h4>Tracked Keywords</h4>
                    <div className="seo-keywords-list">
                      {Array.from(new Set([
                        ...(generatedListingContent.seoKeywords || []),
                        ...customTrackedKeywords
                      ])).length === 0 ? (
                        <p className="seo-no-keywords">No SEO keywords defined. Add custom keywords below to begin tracking.</p>
                      ) : (
                        Array.from(new Set([
                          ...(generatedListingContent.seoKeywords || []),
                          ...customTrackedKeywords
                        ])).map((kw, idx) => {
                          const count = getKeywordCount(kw);
                          return (
                            <div key={idx} className={`seo-keyword-item ${count > 0 ? 'used' : 'unused'}`}>
                              <div className="keyword-details">
                                <span className="keyword-text">{kw}</span>
                                <span className={`keyword-status-badge ${count > 0 ? 'used' : 'unused'}`}>
                                  {count > 0 ? `${count}x` : '0x'}
                                </span>
                              </div>
                              {customTrackedKeywords.includes(kw) && (
                                <button 
                                  className="btn-delete-keyword" 
                                  onClick={() => handleDeleteCustomKeyword(kw)}
                                  title="Remove keyword tracker"
                                >
                                  &times;
                                </button>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  <div className="seo-add-keyword-form">
                    <h4>Add Custom Keyword</h4>
                    <form 
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleAddCustomKeyword();
                      }}
                      className="add-keyword-input-wrapper"
                    >
                      <input 
                        type="text" 
                        placeholder="e.g. anti-aging cream" 
                        value={newKeywordInput}
                        onChange={(e) => setNewKeywordInput(e.target.value)}
                      />
                      <button type="submit" className="btn-add-keyword">+</button>
                    </form>
                  </div>
                </aside>
              </div>
            )
          ) : (
            // Storyboard Mode Content
            !generatedContent ? (
              <div className="empty-state animate-fade-in">
                <div className="empty-icon">
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M12 7.5V13m0 3.5h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <h2>Copy Workspace</h2>
                <p>Configure details and generate to view your visual-mapped, story-driven A+ copy and PDP infographics here.</p>
                <p className="text-secondary text-sm">Pro-Tip: Click one of the demo buttons on the left to see how the system structures content offline immediately.</p>
              </div>
            ) : (
              <div className="workspace-tabs-container animate-fade-in">
                {/* Workspace Header Toolbar */}
                <div className="toolbar-header">
                  <div className="tab-buttons">
                    <button 
                      className={`tab-btn ${activeTab === 'aplus' ? 'active' : ''}`}
                      onClick={() => setActiveTab('aplus')}
                    >
                      Amazon A+ Content Copy ({generatedContent.aplusSlides.length} Slides, 1:1)
                    </button>
                    <button 
                      className={`tab-btn ${activeTab === 'pdp' ? 'active' : ''}`}
                      onClick={() => setActiveTab('pdp')}
                    >
                      PDP Infographic Copy ({generatedContent.pdpInfographics.length} Slides, 16:9)
                    </button>
                  </div>

                  <div className="toolbar-actions">
                    {activeTab === 'aplus' ? (
                      <button 
                        className="btn-secondary btn-icon" 
                        onClick={handleCopyAplusSetOnly} 
                        title="Copy all A+ slides copy to clipboard"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                        </svg>
                        {copiedSetType === 'aplus' ? '✓ Copied A+ Set!' : 'Copy A+ Set'}
                      </button>
                    ) : (
                      <button 
                        className="btn-secondary btn-icon" 
                        onClick={handleCopyPdpSetOnly} 
                        title="Copy all PDP infographics copy to clipboard"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                        </svg>
                        {copiedSetType === 'pdp' ? '✓ Copied PDP Set!' : 'Copy PDP Set'}
                      </button>
                    )}

                    <button 
                      className="btn-secondary btn-icon" 
                      onClick={handleCopyWholeSet} 
                      title="Copy both A+ and PDP copy to clipboard"
                      style={{ backgroundColor: 'var(--primary-light)', borderColor: 'var(--primary)', color: 'var(--primary)' }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                      </svg>
                      {copiedSetType === 'all' ? '✓ Copied All!' : 'Copy Whole Set'}
                    </button>

                    <button className="btn-secondary btn-icon" onClick={handleExportMarkdown} title="Download Markdown strategy file">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4m4-5l5 5 5-5m-5 5V3"/>
                      </svg>
                      Export .MD
                    </button>
                  </div>
                </div>

                {/* Tab Content Panel */}
                <div className="tab-pane">
                  {/* A+ Slides (1:1 Layout) */}
                  {activeTab === 'aplus' && (
                    <div className="slides-container space-y-6">
                      {generatedContent.aplusSlides.map((slide, slideIdx) => {
                        const refKey = `aplus-${slideIdx}`;
                        const isRefining = refineLoading[refKey] || false;

                        return (
                          <div key={slide.slideNumber} className="card slide-card">
                            <div className="slide-card-header">
                              <div className="slide-meta">
                                <span className="slide-badge">Slide {slide.slideNumber}</span>
                                <input 
                                  className="slide-title-input"
                                  type="text" 
                                  value={slide.title} 
                                  onChange={e => handleUpdateAPlusSlide(slideIdx, { title: e.target.value })}
                                  placeholder="Slide Theme/Stage"
                                />
                              </div>
                              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                <button 
                                  className="btn-copy-sm"
                                  onClick={() => handleCopyAPlusSlide(slide, slideIdx)}
                                  title="Copy Slide Copy"
                                >
                                  {copiedSlideId === `aplus-${slideIdx}` ? (
                                    <>✓ Copied</>
                                  ) : (
                                    <>
                                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                                      </svg>
                                      Copy Slide
                                    </>
                                  )}
                                </button>
                                <button 
                                  className="btn-danger-sm" 
                                  onClick={() => handleDeleteAPlusSlide(slideIdx)}
                                  title="Delete Slide"
                                >
                                  Remove
                                </button>
                              </div>
                            </div>

                            <div className="slide-layout-grid">
                              {/* Visual Skeleton Representation */}
                              <div className="visual-preview-container square">
                                <div className="layout-skeleton-box">
                                  <span className="skeleton-ratio-badge">1:1 Aspect Ratio</span>
                                  <div className={`skeleton-mockup ${slide.moduleSuggestion.replace(/\s+/g, '-').toLowerCase()}`}>
                                    {slide.moduleSuggestion.includes('Header') ? (
                                      <div className="skeleton-header-type">
                                        <div className="mock-banner">Banner Image</div>
                                        <div className="mock-text-line-sm"></div>
                                      </div>
                                    ) : slide.moduleSuggestion.includes('Left') ? (
                                      <div className="skeleton-left-type">
                                        <div className="mock-img">Visual</div>
                                        <div className="mock-text-block">
                                          <div className="mock-text-line"></div>
                                          <div className="mock-text-line"></div>
                                        </div>
                                      </div>
                                    ) : slide.moduleSuggestion.includes('Right') ? (
                                      <div className="skeleton-right-type">
                                        <div className="mock-text-block">
                                          <div className="mock-text-line"></div>
                                          <div className="mock-text-line"></div>
                                        </div>
                                        <div className="mock-img">Visual</div>
                                      </div>
                                    ) : (
                                      <div className="skeleton-grid-type">
                                        <div className="mock-grid-item"></div>
                                        <div className="mock-grid-item"></div>
                                        <div className="mock-grid-item"></div>
                                        <div className="mock-grid-item"></div>
                                      </div>
                                    )}
                                  </div>
                                  <span className="skeleton-module-label">{slide.moduleSuggestion}</span>
                                </div>
                              </div>

                              {/* Copy Editor */}
                              <div className="copy-editor-fields">
                                <div className="field-group">
                                  <label className="field-label">Headline CTA</label>
                                  <input 
                                    className="headline-input"
                                    type="text" 
                                    value={slide.headline} 
                                    onChange={e => handleUpdateAPlusSlide(slideIdx, { headline: e.target.value })}
                                    placeholder="Enter main slide headline..."
                                  />
                                </div>

                                <div className="field-group">
                                  <label className="field-label">
                                    Bullet Points 
                                    <span className="bullet-count-hint">({slide.bulletPoints.length} points)</span>
                                  </label>
                                  <div className="bullet-inputs-list">
                                    {slide.bulletPoints.map((bullet, bulletIdx) => (
                                      <div key={bulletIdx} className="bullet-input-wrapper">
                                        <span className="bullet-marker">•</span>
                                        <textarea 
                                          className="bullet-input"
                                          value={bullet} 
                                          onChange={e => handleUpdateAPlusBullet(slideIdx, bulletIdx, e.target.value)}
                                          rows={Math.max(1, Math.ceil(bullet.length / 60))}
                                        />
                                        <button 
                                          className="btn-delete-bullet" 
                                          onClick={() => handleDeleteAPlusBullet(slideIdx, bulletIdx)}
                                          title="Delete bullet"
                                        >
                                          &times;
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                  <button className="btn-add-bullet" onClick={() => handleAddAPlusBullet(slideIdx)}>
                                    + Add Bullet Point
                                  </button>
                                </div>

                                <div className="field-row">
                                  <div className="field-group flex-1">
                                    <label className="field-label">Amazon Module Recommendation</label>
                                    <select 
                                      className="module-select"
                                      value={slide.moduleSuggestion}
                                      onChange={e => handleUpdateAPlusSlide(slideIdx, { moduleSuggestion: e.target.value })}
                                    >
                                      <option value="Standard Product Description Header">Standard Product Description Header (Banner)</option>
                                      <option value="Standard Single Left Image">Standard Single Left Image (30% Img, 70% Text)</option>
                                      <option value="Standard Single Right Image">Standard Single Right Image (70% Text, 30% Img)</option>
                                      <option value="Standard Three Image & Text">Standard Three Image & Text (Grid)</option>
                                      <option value="Standard Four Image & Text">Standard Four Image & Text (Grid)</option>
                                    </select>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Refinement Interface */}
                            <div className="slide-refine-box">
                              <input 
                                type="text" 
                                value={aplusRefineTexts[slideIdx] || ''}
                                onChange={e => setAplusRefineTexts(prev => ({ ...prev, [slideIdx]: e.target.value }))}
                                placeholder="Describe changes for this slide (e.g. 'focus more on SPF hydration', 'make headline shorter')...." 
                              />
                              <button 
                                className={`btn-refine ${isRefining ? 'loading' : ''}`}
                                onClick={() => handleRefineAPlus(slideIdx)}
                                disabled={isRefining || !aplusRefineTexts[slideIdx]?.trim()}
                              >
                                {isRefining ? "Refining..." : "Refine Slide"}
                              </button>
                            </div>
                          </div>
                        );
                      })}

                      <button className="btn-add-slide" onClick={handleAddAPlusSlide}>
                        + Add New Slide to Storyboard
                      </button>
                    </div>
                  )}

                  {/* PDP Infographics (16:9 Layout) */}
                  {activeTab === 'pdp' && (
                    <div className="slides-container space-y-6">
                      {generatedContent.pdpInfographics.map((pdp, pdpIdx) => {
                        const refKey = `pdp-${pdpIdx}`;
                        const isRefining = refineLoading[refKey] || false;

                        return (
                          <div key={pdp.slideNumber} className="card slide-card">
                            <div className="slide-card-header">
                              <div className="slide-meta">
                                <span className="slide-badge">PDP Infographic {pdp.slideNumber}</span>
                                <input 
                                  className="slide-title-input"
                                  type="text" 
                                  value={pdp.title} 
                                  onChange={e => handleUpdatePDPSlide(pdpIdx, { title: e.target.value })}
                                  placeholder="Infographic Type"
                                />
                              </div>
                              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                <button 
                                  className="btn-copy-sm"
                                  onClick={() => handleCopyPDPSlide(pdp, pdpIdx)}
                                  title="Copy Slide Copy"
                                >
                                  {copiedSlideId === `pdp-${pdpIdx}` ? (
                                    <>✓ Copied</>
                                  ) : (
                                    <>
                                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                                      </svg>
                                      Copy Slide
                                    </>
                                  )}
                                </button>
                                <button 
                                  className="btn-danger-sm" 
                                  onClick={() => handleDeletePDPSlide(pdpIdx)}
                                  title="Delete Infographic"
                                >
                                  Remove
                                </button>
                              </div>
                            </div>

                            <div className="slide-layout-grid">
                              {/* Visual Skeleton Representation */}
                              <div className="visual-preview-container widescreen">
                                <div className="layout-skeleton-box">
                                  <span className="skeleton-ratio-badge">16:9 Widescreen</span>
                                  <div className={`skeleton-mockup pdp-${pdp.layoutType}`}>
                                    {pdp.layoutType === 'comparison' ? (
                                      <div className="pdp-mock-comparison">
                                        <div className="pdp-col label-col">Our Brand</div>
                                        <div className="pdp-col standard-col">Others</div>
                                      </div>
                                    ) : pdp.layoutType === 'anatomy' ? (
                                      <div className="pdp-mock-anatomy">
                                        <div className="mock-center-circle">Product</div>
                                        <div className="mock-callout line-1"></div>
                                        <div className="mock-callout line-2"></div>
                                      </div>
                                    ) : pdp.layoutType === 'process' ? (
                                      <div className="pdp-mock-process">
                                        <div className="mock-step">1</div>
                                        <div className="mock-step-arrow">&rarr;</div>
                                        <div className="mock-step">2</div>
                                        <div className="mock-step-arrow">&rarr;</div>
                                        <div className="mock-step">3</div>
                                      </div>
                                    ) : (
                                      <div className="pdp-mock-general">
                                        <div className="grid-sub-block">Text Callout</div>
                                        <div className="grid-sub-block">Text Callout</div>
                                      </div>
                                    )}
                                  </div>
                                  <span className="skeleton-module-label">{pdp.layoutType.toUpperCase()} Layout</span>
                                </div>
                              </div>

                              {/* Copy Editor */}
                              <div className="copy-editor-fields">
                                <div className="field-group">
                                  <label className="field-label">Infographic Headline / Core Takeaway</label>
                                  <input 
                                    className="headline-input"
                                    type="text" 
                                    value={pdp.headline} 
                                    onChange={e => handleUpdatePDPSlide(pdpIdx, { headline: e.target.value })}
                                    placeholder="Enter main infographic headline..."
                                  />
                                </div>

                                <div className="field-row">
                                  <div className="field-group flex-1">
                                    <label className="field-label">Layout Type</label>
                                    <select 
                                      className="module-select"
                                      value={pdp.layoutType}
                                      onChange={e => handleUpdatePDPSlide(pdpIdx, { layoutType: e.target.value as any })}
                                    >
                                      <option value="comparison">Comparison Table / Grid</option>
                                      <option value="anatomy">Anatomy / Key Features Callout</option>
                                      <option value="process">Step-by-Step Guide / Process Routine</option>
                                      <option value="general">Standard Structured Block</option>
                                    </select>
                                  </div>
                                </div>

                                <div className="field-group pdp-sections-editor">
                                  <label className="field-label">Structured Content Sections</label>
                                  <div className="pdp-sections-list">
                                    {pdp.sections.map((sec, secIdx) => (
                                      <div key={secIdx} className="pdp-section-card">
                                        <div className="pdp-section-header">
                                          <input 
                                            className="section-title-input"
                                            type="text" 
                                            value={sec.title}
                                            onChange={e => handleUpdatePDPSection(pdpIdx, secIdx, { title: e.target.value })}
                                            placeholder="Section Title (e.g. Column 1 / Callout 1)"
                                          />
                                          <button 
                                            className="btn-delete-section" 
                                            onClick={() => handleDeletePDPSection(pdpIdx, secIdx)}
                                          >
                                            Delete Section
                                          </button>
                                        </div>

                                        <div className="section-content-editor">
                                          {Array.isArray(sec.content) ? (
                                            <div className="bullet-inputs-list">
                                              {sec.content.map((pt, ptIdx) => (
                                                <div key={ptIdx} className="bullet-input-wrapper">
                                                  <span className="bullet-marker">•</span>
                                                  <input 
                                                    className="bullet-input"
                                                    type="text"
                                                    value={pt}
                                                    onChange={e => handleUpdatePDPSectionBullet(pdpIdx, secIdx, ptIdx, e.target.value)}
                                                  />
                                                  <button 
                                                    className="btn-delete-bullet" 
                                                    onClick={() => handleDeletePDPSectionBullet(pdpIdx, secIdx, ptIdx)}
                                                  >
                                                    &times;
                                                  </button>
                                                </div>
                                              ))}
                                              <button className="btn-add-bullet text-xs" onClick={() => handleAddPDPSectionBullet(pdpIdx, secIdx)}>
                                                + Add Row / Point
                                              </button>
                                            </div>
                                          ) : (
                                            <textarea 
                                              className="section-textarea"
                                              value={sec.content}
                                              onChange={e => handleUpdatePDPSection(pdpIdx, secIdx, { content: e.target.value })}
                                              rows={2}
                                            />
                                          )}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                  <button className="btn-add-bullet" onClick={() => handleAddPDPSection(pdpIdx)}>
                                    + Add Section Block
                                  </button>
                                </div>
                              </div>
                            </div>

                            {/* Refinement Interface */}
                            <div className="slide-refine-box">
                              <input 
                                type="text" 
                                value={pdpRefineTexts[pdpIdx] || ''}
                                onChange={e => setPdpRefineTexts(prev => ({ ...prev, [pdpIdx]: e.target.value }))}
                                placeholder="Describe changes for this infographic (e.g. 'change comparison column titles', 'simplify process steps')..." 
                              />
                              <button 
                                className={`btn-refine ${isRefining ? 'loading' : ''}`}
                                onClick={() => handleRefinePDP(pdpIdx)}
                                disabled={isRefining || !pdpRefineTexts[pdpIdx]?.trim()}
                              >
                                {isRefining ? "Refining..." : "Refine Infographic"}
                              </button>
                            </div>
                          </div>
                        );
                      })}

                      <button className="btn-add-slide" onClick={handleAddPDPSlide}>
                        + Add New Infographic Slide
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )
          )}
        </section>
      </main>

      <footer className="app-footer">
        <p>&copy; {new Date().getFullYear()} A+ Content Strategist. Configured for Nahdi Online & Amazon Best Practices. Hosted Client-Side.</p>
      </footer>
    </div>
  );
}

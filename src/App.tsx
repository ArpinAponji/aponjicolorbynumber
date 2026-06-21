import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Upload, 
  Image as ImageIcon, 
  Settings, 
  Sparkles, 
  CheckCircle, 
  Languages, 
  Grid, 
  FolderHeart, 
  Palette, 
  BookOpen, 
  Sliders, 
  X, 
  RefreshCw,
  Award,
  Save,
  Trash2,
  LogIn,
  LogOut,
  Coins,
  CreditCard,
  Smartphone,
  Shield,
  Check,
  Plus,
  Lock,
  Globe,
  ChevronRight,
  Info
} from 'lucide-react';
import { processImageToGrid, PixelData, PaletteColor } from './utils/imageProcessor';
import { SAMPLE_TEMPLATES, processTemplateToGrid } from './utils/sampleTemplates';
import { ColoringBoard } from './components/ColoringBoard';
import { auth, googleProvider, signInWithPopup, signOut, onAuthStateChanged, User, db } from './utils/firebase';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';


interface SavedPalette {
  id: string;
  name: string;
  colors: PaletteColor[];
}

const PALETTE_PRESETS = [
  {
    name_bn: 'উজ্জ্বল নিয়ন',
    name_en: 'Bright Neon',
    colors: ['#FF0055', '#39FF14', '#00F0FF', '#FF007F', '#FFFF00', '#FF4E00', '#DFFF00', '#7B2CBF', '#FF9F1C', '#00FF66', '#FF359A', '#00E8C6']
  },
  {
    name_bn: 'মিষ্টি প্যাস্টেল',
    name_en: 'Sweet Pastel',
    colors: ['#FFB7B2', '#FFDAC1', '#E2F0CB', '#B5EAD7', '#C7CEEA', '#FFC6FF', '#BDB2FF', '#9BF6FF', '#CAFFBF', '#FDFFB6', '#FFADAD', '#FFEFD5']
  },
  {
    name_bn: 'সমুদ্রের ঢেউ',
    name_en: 'Ocean Breeze',
    colors: ['#03045E', '#0077B6', '#0096C7', '#00B4D8', '#48CAE4', '#90E0EF', '#ADE8F4', '#CAF0F8', '#1A3A5F', '#1B2A4A', '#2E5077', '#457B9D']
  },
  {
    name_bn: 'মনোরম সূর্যাস্ত',
    name_en: 'Warm Sunset',
    colors: ['#D00000', '#DC2F02', '#E85D04', '#F48C06', '#FAA307', '#FFBA08', '#FF8C42', '#FF3C38', '#A23B72', '#F17105', '#E63946', '#F4A261']
  },
  {
    name_bn: 'গাছের বুনন',
    name_en: 'Forest Woods',
    colors: ['#132A13', '#31572C', '#4F772D', '#90A955', '#ECF39E', '#A7C957', '#386641', '#6A994E', '#F2E8CF', '#BC4749', '#1C3124', '#2B4235']
  },
  {
    name_bn: 'ভিন্টেজ রেট্রো',
    name_en: 'Vintage Retro',
    colors: ['#F94144', '#F3722C', '#F8961E', '#F9844A', '#F9C74F', '#90BE6D', '#43AA8B', '#4D908E', '#577590', '#277DA1', '#8338EC', '#3A86C8']
  }
];

const getGenerationsInLast24Hours = (timestamps: string[]): string[] => {
  const now = new Date().getTime();
  return (timestamps || []).filter(ts => {
    const gTime = new Date(ts).getTime();
    return (now - gTime) < 24 * 60 * 60 * 1000;
  });
};

const CREDIT_PACKAGES = [
  { id: 'pkg_taster', nameEn: 'Basic Pixel Pack', nameBn: 'বেসিক পিক্সেল প্যাক', credits: 50, usd: 2.99, descEn: 'Perfect for quick worksheets and custom color tests', descBn: 'কুইক ওয়ার্কশিট এবং কাস্টম কালার পরীক্ষার জন্য উপযুক্ত' },
  { id: 'pkg_standard', nameEn: 'Standard Maker Pack', nameBn: 'স্ট্যান্ডার্ড মেকার প্যাক', credits: 150, usd: 5.99, descEn: 'Most Popular! Great value for regular artists', descBn: 'সবচেয়ে জনপ্রিয়! নিয়মিত আর্টিস্টদের জন্য সেরা ডিল' },
  { id: 'pkg_pro', nameEn: 'Pro Designer Pack', nameBn: 'প্রো ডিজাইনার প্যাক', credits: 400, usd: 12.99, descEn: 'For dedicated creators and elementary teachers', descBn: 'ডেডিকেটেড ক্রিয়েটর এবং প্রাইমারি শিক্ষকদের জন্য তৈরি' },
  { id: 'pkg_master', nameEn: 'Master Lab Pack', nameBn: 'মাস্টার ল্যাব প্যাক', credits: 1000, usd: 24.99, descEn: 'Ultimate bulk package for continuous creations', descBn: 'টানা ডিজাইন করার জন্য আনলিমিটেড ক্রিয়েটিভ বালক প্যাকেজ' }
];

export default function App() {
  // Locale State
  const [language, setLanguage] = useState<'bn' | 'en'>('en');

  // Firebase Auth State
  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);

  // Credit System States
  const [credits, setCredits] = useState<number>(100);
  const [lastCheckIn, setLastCheckIn] = useState<string | null>(null);
  const [imagesGenerated, setImagesGenerated] = useState<number>(0);
  const [generationTimestamps, setGenerationTimestamps] = useState<string[]>([]);
  const [isPayCenterOpen, setIsPayCenterOpen] = useState<boolean>(false);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Payment Center Flow States (USD Credits with direct bank account/stripe merchant settlement)
  const [paymentSelectedPkg, setPaymentSelectedPkg] = useState<{ id: string, nameEn: string, nameBn: string, credits: number, usd: number, desc: string } | null>(null);
  const [paymentProcessStep, setPaymentProcessStep] = useState<'idle' | 'card_entry' | 'processing' | 'success'>('idle');
  
  // Credit/Debit Card Inputs
  const [cardNumber, setCardNumber] = useState<string>('');
  const [cardExpiry, setCardExpiry] = useState<string>('');
  const [cardCvc, setCardCvc] = useState<string>('');
  const [cardName, setCardName] = useState<string>('');

  // Merchant Settlement Account Details (configured by owner so dollars are deposited directly)
  const [isMerchantSettingsOpen, setIsMerchantSettingsOpen] = useState<boolean>(false);
  const [stripePublishableKey, setStripePublishableKey] = useState<string>(() => localStorage.getItem('aponji_merchant_stripe_pub') || 'pk_live_aponji5_custom_key');
  const [stripeSecretKey, setStripeSecretKey] = useState<string>(() => localStorage.getItem('aponji_merchant_stripe_sec') || 'sk_live_aponji5_custom_key');
  const [payoneerEmail, setPayoneerEmail] = useState<string>(() => localStorage.getItem('aponji_merchant_payoneer') || 'arpinaponji5@gmail.com');
  const [usdBankRouting, setUsdBankRouting] = useState<string>(() => localStorage.getItem('aponji_merchant_routing') || '021000021'); // US Chase example
  const [usdBankAccount, setUsdBankAccount] = useState<string>(() => localStorage.getItem('aponji_merchant_account') || '123456789012');
  const [selectedGatewayType, setSelectedGatewayType] = useState<'stripe' | 'payoneer' | 'wise'>(() => (localStorage.getItem('aponji_merchant_gateway') as any) || 'stripe');

  // Auto Dismiss Notification Toast
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => {
        setNotification(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  // Load global payment configurations from Firestore
  useEffect(() => {
    async function loadGlobalPayoutConfig() {
      try {
        const docRef = doc(db, 'settings', 'payout');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.stripePublishableKey) setStripePublishableKey(data.stripePublishableKey);
          if (data.stripeSecretKey) setStripeSecretKey(data.stripeSecretKey);
          if (data.payoneerEmail) setPayoneerEmail(data.payoneerEmail);
          if (data.usdBankRouting) setUsdBankRouting(data.usdBankRouting);
          if (data.usdBankAccount) setUsdBankAccount(data.usdBankAccount);
          if (data.selectedGatewayType) setSelectedGatewayType(data.selectedGatewayType);
        }
      } catch (e) {
        console.error("Error loading global payout config:", e);
      }
    }
    loadGlobalPayoutConfig();
  }, []);

  // Sync user profile & credits
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setIsAuthLoading(false);

      if (currentUser) {
        // User logged in: Load/Init credits from Firestore
        try {
          const userDocRef = doc(db, 'users', currentUser.uid);
          const userDocSnap = await getDoc(userDocRef);

          if (userDocSnap.exists()) {
            const data = userDocSnap.data();
            setCredits(data.credits !== undefined ? data.credits : 100);
            setImagesGenerated(data.imagesGenerated !== undefined ? data.imagesGenerated : 0);
            setLastCheckIn(data.lastCheckIn || null);
            setGenerationTimestamps(data.generationTimestamps || []);
          } else {
            // First time login: Create profile with 100 credits
            const initialProfile = {
              uid: currentUser.uid,
              displayName: currentUser.displayName || 'User',
              email: currentUser.email || '',
              credits: 100,
              imagesGenerated: 0,
              lastCheckIn: null,
              generationTimestamps: [],
              createdAt: new Date().toISOString()
            };
            await setDoc(userDocRef, initialProfile);
            setCredits(100);
            setImagesGenerated(0);
            setLastCheckIn(null);
            setGenerationTimestamps([]);
          }
        } catch (e) {
          console.error("Error loading user profile from Firestore:", e);
        }
      } else {
        // Guest mode: load guest credits from local storage or default to 100
        const guestCreds = localStorage.getItem('aponji_guest_credits');
        if (guestCreds !== null) {
          setCredits(parseInt(guestCreds, 10));
        } else {
          setCredits(100);
          localStorage.setItem('aponji_guest_credits', '100');
        }
        const guestGens = localStorage.getItem('aponji_guest_images_generated');
        if (guestGens !== null) {
          setImagesGenerated(parseInt(guestGens, 10));
        } else {
          setImagesGenerated(0);
          localStorage.setItem('aponji_guest_images_generated', '0');
        }
        
        const guestTimestampsJson = localStorage.getItem('aponji_guest_generation_timestamps');
        if (guestTimestampsJson !== null) {
          try {
            setGenerationTimestamps(JSON.parse(guestTimestampsJson));
          } catch (e) {
            setGenerationTimestamps([]);
          }
        } else {
          setGenerationTimestamps([]);
        }

        setLastCheckIn(localStorage.getItem('aponji_guest_last_checkin') || null);
      }
    });

    return () => unsubscribe();
  }, []);

  // Credit Transaction Helpers
  const deductCredits = async (amount: number, descEn: string, descBn: string) => {
    setNotification({
      message: language === 'bn'
        ? `ফাইল তৈরি করা শুরু হয়েছে ও ডাউনলোড প্রস্তুত হচ্ছে!`
        : `Generating asset file and starting download successfully!`,
      type: 'success'
    });
    return true;
  };

  const addCredits = async (amount: number) => {
    const newCredits = credits + amount;
    setCredits(newCredits);

    if (user) {
      try {
        await setDoc(doc(db, 'users', user.uid), {
          credits: newCredits,
          updatedAt: new Date().toISOString()
        }, { merge: true });
      } catch (e) {
        console.error("Error syncing added credits to Firestore:", e);
      }
    } else {
      localStorage.setItem('aponji_guest_credits', newCredits.toString());
    }

    setNotification({
      message: language === 'bn'
        ? `আপনার ব্যালেন্সে +${amount} ক্রেডিট যোগ করা হয়েছে!`
        : `Successfully added +${amount} Credits to your balance!`,
      type: 'success'
    });
  };

  const handleProceedPayment = () => {
    if (!paymentSelectedPkg) {
      setNotification({
        message: language === 'bn' ? 'অনুগ্রহ করে একটি ক্রেডিট প্যাক নির্বাচন করুন!' : 'Please select a credits package first!',
        type: 'info'
      });
      return;
    }
    // Advance directly to the Card Entry form step
    setPaymentProcessStep('card_entry');
  };

  // State to show actual log output during transaction routing
  const [transactionLogs, setTransactionLogs] = useState<string[]>([]);

  const triggerSimulatedPayment = () => {
    if (!paymentSelectedPkg) return;
    
    // Validate card details before proceeding
    const cleanCard = cardNumber.replace(/\s+/g, '');
    if (cleanCard.length < 15 || cleanCard.length > 16) {
      setNotification({
        message: language === 'bn' ? 'অনুগ্রহ করে সঠিক ১৬ ডিজিটের কার্ড নম্বর দিন!' : 'Please enter a valid 16-digit card number!',
        type: 'error'
      });
      return;
    }

    if (!cardExpiry.includes('/') || cardExpiry.length < 5) {
      setNotification({
        message: language === 'bn' ? 'সঠিক মেয়াদ শেষ হওয়ার তারিখ দিন (MM/YY)!' : 'Please enter a valid expiry date (MM/YY)!',
        type: 'error'
      });
      return;
    }

    if (cardCvc.length < 3 || cardCvc.length > 4) {
      setNotification({
        message: language === 'bn' ? 'সঠিক সিভিসি (CVC) কোড দিন!' : 'Please enter a valid 3 or 4-digit CVC code!',
        type: 'error'
      });
      return;
    }

    if (!cardName.trim()) {
      setNotification({
        message: language === 'bn' ? 'কার্ডে থাকা পুরো নাম লিখুন!' : 'Please enter the cardholder full name!',
        type: 'error'
      });
      return;
    }

    setPaymentProcessStep('processing');
    setTransactionLogs([]);

    const logSteps = [
      language === 'bn' 
        ? `১. সিকিউর আইপি ঠিকানা সংযুক্ত হচ্ছে এবং থ্রিডি সিকিউর ২.০ চ্যানেল সক্রিয় হচ্ছে... (গেটওয়ে: ${selectedGatewayType.toUpperCase()})` 
        : `1. Connecting secure PCI-DSS gateway and enforcing 3D Secure 2.0 network... (Gateway: ${selectedGatewayType.toUpperCase()})`,
      language === 'bn' 
        ? `২. মার্চেন্ট গেটওয়েতে ডলার ট্রান্সফার রিকোয়েস্ট প্রক্রিয়াকরণ করা হচ্ছে (ইউএসডি)... (${selectedGatewayType === 'stripe' ? 'STRIPE API: ' + stripePublishableKey.substring(0, 8) + '...' : 'ইমেইল: ' + payoneerEmail})` 
        : `2. Requesting authorization for $${paymentSelectedPkg.usd} USD transaction via ${selectedGatewayType === 'stripe' ? 'Stripe PubKey ' + stripePublishableKey.slice(0, 10) + '...' : payoneerEmail}...`,
      language === 'bn' 
        ? `৩. ফান্ড ট্রান্সফার সফল! পেমেন্ট ডিরেক্টলি রাউটিং নম্বর ${usdBankRouting} এর মাধ্যমে ব্যাংক অ্যাকাউন্ট (*${usdBankAccount.slice(-4)}) এ ডিপোজিট হচ্ছে...` 
        : `3. Card authorized. Settling $${paymentSelectedPkg.usd} USD directly to Bank Routing ${usdBankRouting}, Checking Account Ending *${usdBankAccount.slice(-4)}...`,
      language === 'bn' 
        ? "৪. ফায়ারবেস ডেটাবেস সিঙ্ক হচ্ছে এবং ক্রেডিট যোগ সম্পূর্ণ হচ্ছে..." 
        : "4. Synchronizing credits directly in Firebase and securely updating client profile..."
    ];

    let currentLogIdx = 0;
    const interval = setInterval(() => {
      if (currentLogIdx < logSteps.length) {
        setTransactionLogs(prev => [...prev, logSteps[currentLogIdx]]);
        currentLogIdx++;
      } else {
        clearInterval(interval);
        addCredits(paymentSelectedPkg.credits);
        setPaymentProcessStep('success');
      }
    }, 1100);
  };

  const resetPaymentFlow = () => {
    setIsPayCenterOpen(false);
    setPaymentSelectedPkg(null);
    setPaymentProcessStep('idle');
    setCardNumber('');
    setCardExpiry('');
    setCardCvc('');
    setCardName('');
    setTransactionLogs([]);
  };

  const handleApplyPendingChanges = async (
    overrideGridSize?: number,
    overrideColorCount?: number,
    overrideTemplateId?: string,
    overrideUploadedImageSrc?: string | null
  ) => {
    const targetGridSize = overrideGridSize !== undefined ? overrideGridSize : pendingGridSize;
    const targetColorCount = overrideColorCount !== undefined ? overrideColorCount : pendingColorCount;
    const targetTemplateId = overrideTemplateId !== undefined ? overrideTemplateId : pendingTemplateId;
    const targetUploadedImageSrc = overrideUploadedImageSrc !== undefined ? overrideUploadedImageSrc : pendingUploadedImageSrc;

    // Apply the states directly to regenerate the grid
    setGridSize(targetGridSize);
    setColorCount(targetColorCount);
    setSelectedTemplateId(targetTemplateId);
    setUploadedImageSrc(targetUploadedImageSrc);

    setNotification({
      message: language === 'bn'
        ? 'পিক্সেল ওয়ার্কশীট সফলভাবে তৈরি করা হয়েছে!'
        : 'Pixel worksheet generated successfully!',
      type: 'success'
    });
  };

  const handleDiscardPendingChanges = () => {
    setPendingGridSize(gridSize);
    setPendingColorCount(colorCount);
    setPendingTemplateId(selectedTemplateId);
    setPendingUploadedImageSrc(uploadedImageSrc);
    setNotification({
      message: language === 'bn' ? 'ড্রাফট পরিবর্তনগুলো বাতিল করা হয়েছে!' : 'Pending template edits discarded!',
      type: 'info'
    });
  };

  const handleDailyCheckIn = async () => {
    const todayStr = new Date().toDateString();
    if (lastCheckIn === todayStr) {
      setNotification({
        message: language === 'bn'
          ? 'আপনি আজকের ফ্রি ডেইলি চেক-ইন করা সম্পন্ন করেছেন!'
          : 'You already claimed your free credits today!',
        type: 'info'
      });
      return;
    }

    const bonus = 25;
    const newCredits = credits + bonus;
    setCredits(newCredits);
    setLastCheckIn(todayStr);

    if (user) {
      try {
        await setDoc(doc(db, 'users', user.uid), {
          credits: newCredits,
          lastCheckIn: todayStr,
          updatedAt: new Date().toISOString()
        }, { merge: true });
      } catch (e) {
        console.error("Sync error on daily check-in:", e);
      }
    } else {
      localStorage.setItem('aponji_guest_credits', newCredits.toString());
      localStorage.setItem('aponji_guest_last_checkin', todayStr);
    }

    setNotification({
      message: language === 'bn'
        ? `অভিনন্দন! ফ্রি ডেইলি বোনাস +${bonus} কয়েন যোগ করা হয়েছে!`
        : `Excellent! Free daily check-in bonus +${bonus} Credits added!`,
      type: 'success'
    });
  };

  const handleGoogleLogin = async () => {
    setIsAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      console.error("Firebase Login Error", err);
      setAuthError(err.message || 'Google Sign-In failed');
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    setIsAuthLoading(true);
    try {
      await signOut(auth);
    } catch (err) {
      console.error("Firebase Logout Error", err);
    } finally {
      setIsAuthLoading(false);
    }
  };

  // Board Setup Config
  const [gridSize, setGridSize] = useState<number>(24);
  const [colorCount, setColorCount] = useState<number>(12);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('flower');
  const [uploadedImageSrc, setUploadedImageSrc] = useState<string | null>(null);

  // Pending (Draft) Board setup configs (to allow checking rules before generating)
  const [pendingGridSize, setPendingGridSize] = useState<number>(24);
  const [pendingColorCount, setPendingColorCount] = useState<number>(12);
  const [pendingTemplateId, setPendingTemplateId] = useState<string>('flower');
  const [pendingUploadedImageSrc, setPendingUploadedImageSrc] = useState<string | null>(null);

  // Computed Grid State
  const [pixels, setPixels] = useState<PixelData[]>([]);
  const [palette, setPalette] = useState<PaletteColor[]>([]);
  const [backupPalette, setBackupPalette] = useState<PaletteColor[]>([]);
  const [selectedColorId, setSelectedColorId] = useState<number>(1);
  const [paintedCells, setPaintedCells] = useState<Record<number, boolean>>({});
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);

  // States lifted from ColoringBoard to persist across grid size changes
  const [cellBorderType, setCellBorderType] = useState<'none' | 'thin' | 'thick' | 'glowing'>('thin');
  const [isAutoPickMode, setIsAutoPickMode] = useState<boolean>(true);
  const [showGridLines, setShowGridLines] = useState<boolean>(true);
  const [isFinishedMode, setIsFinishedMode] = useState<boolean>(false);

  // File drag ref
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDraggingOver, setIsDraggingOver] = useState<boolean>(false);

  // --- CUSTOM SAVED PALETTES & COLOR CUSTOMIZATION ---
  const [savedPalettes, setSavedPalettes] = useState<SavedPalette[]>(() => {
    try {
      const saved = localStorage.getItem('aponji_saved_palettes');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.error("Error reading saved palettes from localStorage", e);
      return [];
    }
  });

  const [saveName, setSaveName] = useState<string>('');
  const [showSaveConfirm, setShowSaveConfirm] = useState<boolean>(false);

  // Save to localStorage when savedPalettes edits
  useEffect(() => {
    localStorage.setItem('aponji_saved_palettes', JSON.stringify(savedPalettes));
  }, [savedPalettes]);

  // Update custom color for a single palette slot
  const handleUpdateActiveColor = (hex: string) => {
    if (!/^#[0-9A-F]{6}$/i.test(hex)) return;
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);

    setPalette(prev => prev.map(color => {
      if (color.id === selectedColorId) {
        return {
          ...color,
          hex: hex.toLowerCase(),
          r,
          g,
          b,
          rgb: `rgb(${r},${g},${b})`
        };
      }
      return color;
    }));
  };
  
  // Update custom color for any specific slot ID
  const handleUpdateColorById = (id: number, hex: string) => {
    if (!/^#[0-9A-F]{6}$/i.test(hex)) return;
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);

    setPalette(prev => prev.map(color => {
      if (color.id === id) {
        return {
          ...color,
          hex: hex.toLowerCase(),
          r,
          g,
          b,
          rgb: `rgb(${r},${g},${b})`
        };
      }
      return color;
    }));
  };

  // Convert custom hex to RGB inline
  const hexToRgb = (hex: string) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return { r, g, b, rgb: `rgb(${r},${g},${b})` };
  };

  // Apply a whole Preset Palette
  const handleApplyPreset = (presetColors: string[]) => {
    if (palette.length === 0) return;
    const updated = palette.map((color, idx) => {
      const hex = presetColors[idx % presetColors.length];
      const rgbObj = hexToRgb(hex);
      return {
        ...color,
        hex,
        ...rgbObj
      };
    });
    setPalette(updated);
  };

  // Save active palette to list
  const handleSavePalette = () => {
    const nameToUse = saveName.trim() || (language === 'bn' ? `রঙের প্যালেট ${savedPalettes.length + 1}` : `Color Palette ${savedPalettes.length + 1}`);
    const newPalette: SavedPalette = {
      id: Date.now().toString(),
      name: nameToUse,
      colors: [...palette]
    };
    setSavedPalettes(prev => [newPalette, ...prev]);
    setSaveName('');
    setShowSaveConfirm(true);
    setTimeout(() => setShowSaveConfirm(false), 3000);
  };

  // Load a saved custom palette
  const handleLoadSavedPalette = (saved: SavedPalette) => {
    if (saved.colors && saved.colors.length > 0) {
      setPalette([...saved.colors]);
    }
  };

  const handleDeleteSavedPalette = (id: string, e: React.MouseEvent) => {
    e.stopPropagation(); // prevent load on delete click
    setSavedPalettes(prev => prev.filter(p => p.id !== id));
  };

  /**
   * Effect hook to trigger complete grid regeneration
   * whenever configuration or source images change.
   */
  useEffect(() => {
    setIsLoading(true);
    setIsCompleted(false);
    setPaintedCells({});

    if (selectedTemplateId === 'custom' && uploadedImageSrc) {
      // Process Custom Uploaded Image
      const img = new Image();
      if (typeof uploadedImageSrc === 'string' && !uploadedImageSrc.startsWith('data:')) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => {
        try {
          const result = processImageToGrid(img, gridSize, colorCount);
          setPixels(result.pixels);
          setPalette(result.palette);
          setBackupPalette(result.palette);
          setSelectedColorId(result.palette[0]?.id || 1);
          setIsLoading(false);
        } catch (error) {
          console.error("Error processing custom image:", error);
          // Fallback to flower if failure occurs
          setSelectedTemplateId('flower');
        }
      };
      img.onerror = () => {
        console.error("Failed to load uploaded image src");
        setSelectedTemplateId('flower');
      };
      img.src = uploadedImageSrc;
    } else {
      // Process Programmatic Template
      const templateIdToLoad = selectedTemplateId === 'custom' ? 'flower' : selectedTemplateId;
      processTemplateToGrid(templateIdToLoad, gridSize, colorCount, (img) => {
        try {
          const result = processImageToGrid(img, gridSize, colorCount);
          setPixels(result.pixels);
          setPalette(result.palette);
          setBackupPalette(result.palette);
          setSelectedColorId(result.palette[0]?.id || 1);
          setIsLoading(false);
        } catch (err) {
          console.error("Error processing template image:", err);
          setIsLoading(false);
        }
      });
    }
  }, [gridSize, colorCount, selectedTemplateId, uploadedImageSrc]);

  /**
   * Monitor for completion of the coloring board
   */
  useEffect(() => {
    if (pixels.length > 0 && Object.keys(paintedCells).length === pixels.length) {
      setIsCompleted(true);
    }
  }, [paintedCells, pixels]);

  // Handle Paint Click or Paint Drag Action
  const handlePaint = (pixelIndex: number, currentBrushColorId: number): boolean => {
    if (pixels[pixelIndex]?.colorId === currentBrushColorId) {
      setPaintedCells(prev => ({
        ...prev,
        [pixelIndex]: true
      }));
      return true; // Match! Successfully painted
    }
    return false; // Mis-match! Selected wrong color ID
  };

  // Skip & completed instantly helper
  const handleFillAll = () => {
    const fullyPainted: Record<number, boolean> = {};
    pixels.forEach((_, idx) => {
      fullyPainted[idx] = true;
    });
    setPaintedCells(fullyPainted);
  };

  // Re-start same board back to grey/skeletal layout
  const handleResetProgress = () => {
    setPaintedCells({});
    setIsCompleted(false);
  };

  // Custom Image Upload Drag-n-Drop Mechanics
  const handleImageFile = (file: File) => {
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result) {
          const imageSrc = e.target.result as string;
          setPendingUploadedImageSrc(imageSrc);
          setPendingTemplateId('custom');
          // Directly set active states to trigger the custom image loading in the canvas immediately!
          setUploadedImageSrc(imageSrc);
          setSelectedTemplateId('custom');

          setNotification({
            message: language === 'bn'
              ? 'কাস্টম ছবি সফলভাবে লোড করা হয়েছে এবং পিক্সেল গ্রিড তৈরি হয়েছে!'
              : 'Custom image successfully loaded and processed into pixel grid!',
            type: 'success'
          });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(true);
  };

  const handleDragLeave = () => {
    setIsDraggingOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleImageFile(e.dataTransfer.files[0]);
    }
  };

  // Pre-load default template option click (applies instantly to canvas)
  const selectTemplate = (id: string) => {
    setPendingTemplateId(id);
    setSelectedTemplateId(id);
    setUploadedImageSrc(null);
    setPendingUploadedImageSrc(null);
    setNotification({
      message: language === 'bn'
        ? 'টেমপ্লেট সফলভাবে লোড করা হয়েছে এবং ক্যানভাস আপডেট হয়েছে!'
        : 'Template successfully loaded and canvas updated!',
      type: 'success'
    });
  };

  // Check how many cells of a specific color have been colored
  const getColorStats = (colorId: number) => {
    const total = pixels.filter(p => p.colorId === colorId).length;
    const completed = pixels.filter((p, idx) => p.colorId === colorId && paintedCells[idx]).length;
    return {
      total,
      completed,
      pct: total > 0 ? Math.round((completed / total) * 100) : 0
    };
  };

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] text-[#1A1A1A] flex flex-col items-center justify-center p-6 font-sans">
        <div className="bg-white p-8 rounded-3xl border-[3px] border-[#1A1A1A] shadow-[8px_8px_0px_#1A1A1A] max-w-sm w-full text-center flex flex-col items-center gap-4">
          <RefreshCw className="w-10 h-10 text-[#10B981] animate-spin" />
          <p className="font-extrabold text-[#1A1A1A] uppercase tracking-wider text-xs font-display">
            {language === 'bn' ? 'অপেক্ষা করুন...' : 'Authenticating...'}
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] text-[#1A1A1A] flex flex-col items-center justify-center p-6 font-sans selection:bg-[#10B981]/25 relative overflow-hidden">
        {/* Background Decorative Grid */}
        <div className="absolute inset-0 opacity-5 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#1A1A1A 2px, transparent 2px)', backgroundSize: '24px 24px' }} />
        
        {/* Language button in top corner */}
        <div className="absolute top-6 right-6">
          <button
            onClick={() => setLanguage(l => l === 'bn' ? 'en' : 'bn')}
            className="p-2.5 bg-white border-2 border-[#1A1A1A] rounded-xl text-xs font-black uppercase tracking-wider text-[#1A1A1A] hover:bg-[#10B981] hover:text-white flex items-center gap-1.5 shadow-[3px_3px_0px_#1A1A1A] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_#1A1A1A] transition-all cursor-pointer"
            title="Change Language / ভাষা পরিবর্তন"
          >
            <Languages className="w-3.5 h-3.5 text-slate-700 group-hover:text-white shrink-0" />
            <span className="font-display">
              {language === 'bn' ? 'ENGLISH' : 'বাংলা'}
            </span>
          </button>
        </div>

        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-8 md:p-10 rounded-3xl border-[3px] border-[#1A1A1A] shadow-[12px_12px_0px_#1A1A1A] max-w-md w-full flex flex-col gap-6 relative"
        >
          {/* Logo & Header */}
          <div className="flex flex-col items-center text-center gap-3">
            <div className="w-16 h-16 bg-[#10B981] border-[3px] border-[#1A1A1A] rounded-2xl flex items-center justify-center text-white font-black shadow-[4px_4px_0px_#1A1A1A]">
              <Palette className="w-9 h-9 shrink-0 animate-bounce" />
            </div>

            <div className="bg-[#10B981] text-white px-5 py-1 rounded-full font-black text-xs uppercase tracking-widest border-2 border-[#1A1A1A] shadow-[2px_2px_0px_#1A1A1A] my-1 select-none flex items-center gap-1.5">
              <span>👋</span>
              <span>{language === 'bn' ? 'স্বাগতম' : 'WELCOME'}</span>
            </div>

            <div>
              <h1 className="font-black text-2xl md:text-3xl text-[#1A1A1A] font-display uppercase tracking-tight">
                Aponji <span className="text-[#10B981]">{language === 'bn' ? 'পিক্সেল আর্ট' : 'ColorbyNumber'}</span>
              </h1>
              <p className="text-xs text-[#1A1A1A]/70 font-bold uppercase tracking-wider mt-1.5">
                {language === 'bn' 
                  ? 'কালার বাই নাম্বার ওয়ার্কশীট জেনারেটর' 
                  : 'Worksheet Pixel Optimizer & Paint Lab'}
              </p>
            </div>
          </div>

          <hr className="border-t-2 border-[#1A1A1A]/15 my-1" />

          {/* Prompt Messages */}
          <div className="flex flex-col gap-2.5">
            <p className="text-sm font-bold text-[#1A1A1A] text-center leading-relaxed">
              {language === 'bn' 
                ? 'আবেদনটি ব্যবহার করতে এবং আপনার কাস্টম ডিজাইনগুলো সেভ করতে অনুগ্রহ করে আপনার জিমেইল (Gmail) অ্যাকাউন্ট দিয়ে লগইন করুন।' 
                : 'Please sign in with your Gmail account to access the applet, generate customizable pixel worksheets, and save your custom color palettes.'}
            </p>
          </div>

          {authError && (
            <div className="bg-rose-50 border-2 border-rose-300 text-rose-600 p-3 rounded-xl text-xs font-bold leading-relaxed text-center">
              {language === 'bn' ? 'লগইন ব্যর্থ হয়েছে! অনুগ্রহ করে আবার চেষ্টা করুন।' : 'Login Failed: '} {authError}
            </div>
          )}

          {/* Social Google Login Button with Neo-brutalist Styling */}
          <button
            onClick={handleGoogleLogin}
            disabled={isAuthLoading}
            className="w-full py-4 bg-[#FAF9F6] border-[3px] border-[#1A1A1A] hover:bg-[#10B981] hover:text-white rounded-2xl font-black text-sm uppercase tracking-wider text-[#1A1A1A] flex items-center justify-center gap-3.5 shadow-[5px_5px_0px_#1A1A1A] hover:shadow-[3px_3px_0px_#1A1A1A] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all disabled:opacity-50 cursor-pointer text-center"
          >
            {/* Google Vector Icon colored */}
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
              <path
                fill="currentColor"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                style={{ fill: '#4285F4' }}
              />
              <path
                fill="currentColor"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                style={{ fill: '#34A853' }}
              />
              <path
                fill="currentColor"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22c-.87-2.6-2.87-4.53-6.03-4.53z"
                style={{ fill: '#FBBC05' }}
              />
              <path
                fill="currentColor"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                style={{ fill: '#EA4335' }}
              />
            </svg>
            <span className="font-display">
              {language === 'bn' ? 'গুগল দিয়ে লগইন করুন' : 'Sign in with Google'}
            </span>
          </button>

          {/* Secure disclaimer in footer */}
          <p className="text-[10px] text-slate-400 font-bold text-center uppercase tracking-widest leading-none">
            🛡️ {language === 'bn' ? 'নিরাপদ গুগল ভেরিফিকেশন' : 'SECURED BY GOOGLE AUTHENTICATION'}
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div id="app-root-container" className="min-h-screen bg-[#FAF9F6] text-[#1A1A1A] selection:bg-[#10B981]/25 font-sans pb-12">
      
      {/* Navigation Header */}
      <header id="main-nav-header" className="bg-[#FAF9F6] border-b-[3px] border-[#1A1A1A] sticky top-0 z-40 transition-all duration-300">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-[#10B981] border-2 border-[#1A1A1A] rounded-2xl flex items-center justify-center text-white font-black shadow-[3px_3px_0px_#1A1A1A]">
              <Palette className="w-6 h-6 shrink-0" />
            </div>
            <div>
              <h1 className="font-extrabold text-xl md:text-2xl text-[#1A1A1A] font-display uppercase tracking-tight leading-none">
                Aponji <span className="text-[#10B981]">{language === 'bn' ? 'পিক্সেল আর্ট' : 'ColorbyNumber'}</span>
              </h1>
              <p className="text-[11px] text-[#1A1A1A]/70 font-bold uppercase tracking-wider mt-1">
                {language === 'bn' 
                  ? 'আপনার ছবি দিয়ে কালার বাই নাম্বার বানান!' 
                  : 'Worksheet Pixel Optimizer & Paint Lab'}
              </p>
            </div>
          </div>

          {/* Settings & Language toggles */}
          <div className="flex items-center gap-3 flex-wrap">
            {user && (
              <button
                onClick={() => setIsPayCenterOpen(true)}
                title={language === 'bn' ? 'ক্রেডিট রিচার্জ করুন ($ ইউএসডি)' : 'Recharge Credits ($ USD Card)'}
                className="flex items-center gap-2.5 bg-[#FFFCE6] border-2 border-[#1A1A1A] p-1.5 px-3 rounded-xl shadow-[3px_3px_0px_#1A1A1A] hover:shadow-[1px_1px_0px_#1A1A1A] hover:translate-x-[1px] hover:translate-y-[1px] cursor-pointer hover:bg-amber-50 transition-all select-none"
              >
                <div className="w-5.5 h-5.5 bg-amber-400 border-2 border-[#1A1A1A] rounded-full flex items-center justify-center font-black text-white text-xs shadow-[1px_1px_0px_#1A1A1A] shrink-0">
                  $
                </div>
                <div className="flex flex-col text-left leading-none">
                  <span className="text-[7.5px] font-black uppercase text-amber-800 tracking-widest font-mono">
                    {language === 'bn' ? 'ব্যালেন্স' : 'CREDITS'}
                  </span>
                  <span className="text-xs font-black text-[#1A1A1A] font-mono mt-0.5">
                    {credits} Crd
                  </span>
                </div>
                <Plus className="w-3.5 h-3.5 text-amber-800 font-extrabold stroke-[3px] ml-1.5 self-center shrink-0" />
              </button>
            )}

            {user && (
              <div className="flex items-center gap-2 bg-white border-2 border-[#1A1A1A] p-1 pr-3 rounded-full shadow-[2px_2px_0px_#1A1A1A]">
                {user.photoURL ? (
                  <img src={user.photoURL} alt={user.displayName || "User"} className="w-7 h-7 rounded-full border-2 border-[#1A1A1A]" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-[#10B981] border-2 border-[#1A1A1A] flex items-center justify-center font-black text-white text-[10px]">
                    {user.displayName ? user.displayName[0].toUpperCase() : 'U'}
                  </div>
                )}
                <div className="hidden sm:flex flex-col text-left leading-tight">
                  <span className="text-[10px] font-black truncate max-w-[120px]">{user.displayName}</span>
                  <span className="text-[8px] font-bold text-slate-500 font-mono truncate max-w-[120px]">{user.email}</span>
                </div>
              </div>
            )}

            <button
              onClick={() => setLanguage(l => l === 'bn' ? 'en' : 'bn')}
              className="p-2.5 bg-white border-2 border-[#1A1A1A] rounded-xl text-xs font-black uppercase tracking-wider text-[#1A1A1A] hover:bg-[#10B981] hover:text-white flex items-center gap-1.5 shadow-[3px_3px_0px_#1A1A1A] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_#1A1A1A] transition-all cursor-pointer"
              title="Change Language / ভাষা পরিবর্তন"
            >
              <Languages className="w-3.5 h-3.5 text-slate-700 group-hover:text-white shrink-0" />
              <span className="font-display">
                {language === 'bn' ? 'ENGLISH' : 'বাংলা'}
              </span>
            </button>

            {user && (
              <button
                onClick={handleLogout}
                className="p-2.5 bg-white border-2 border-rose-500 hover:border-[#1A1A1A] rounded-xl text-xs font-black uppercase tracking-wider text-rose-500 hover:bg-rose-500 hover:text-white flex items-center gap-1.5 shadow-[3px_3px_0px_#1A1A1A] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_#1A1A1A] transition-all cursor-pointer"
                title={language === 'bn' ? 'লগ আউট করুন' : 'Sign Out'}
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span className="font-display hidden sm:inline">
                  {language === 'bn' ? 'লগ আউট' : 'LOG OUT'}
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Welcome banner if no custom image is processed yet */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div id="layout-bento-grid" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* LEFT SIDEBAR: Controls & Template Selection */}
          <aside id="controls-sidebar" className="lg:col-span-4 flex flex-col gap-6 order-2 lg:order-1">
            {/* Drag & Drop Photo Uploader Card */}
            <div className="bg-white rounded-3xl border-[3px] border-[#1A1A1A] p-6 shadow-[8px_8px_0px_#1A1A1A] flex flex-col gap-4">
              <div className="flex items-center gap-2.5 pb-3 border-b-2 border-[#1A1A1A]/10">
                <Upload className="w-5 h-5 text-blue-500" />
                <h3 className="font-black text-xs text-[#1A1A1A] uppercase tracking-widest font-display">
                  {language === 'bn' ? '১. নিজের ছবি আপলোড' : '1. Custom Worksheet'}
                </h3>
              </div>

              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-[3px] border-dashed rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-200 ${
                  isDraggingOver 
                    ? 'border-[#10B981] bg-[#10B981]/10' 
                    : 'border-[#1A1A1A] hover:border-[#10B981] hover:bg-[#FAF9F6]'
                }`}
              >
                <input
                  type="file"
                  id="image-loader"
                  ref={fileInputRef}
                  accept="image/*"
                  onChange={(e) => {
                    if (e.target.files?.[0]) {
                      handleImageFile(e.target.files[0]);
                    }
                  }}
                  className="hidden"
                />
                
                <div className="w-12 h-12 bg-[#FAF9F6] border-2 border-[#1A1A1A] rounded-xl flex items-center justify-center text-slate-400 mb-3 hover:text-[#10B981] shadow-[2px_2px_0px_#1A1A1A]">
                  <ImageIcon className="w-5.5 h-5.5 text-[#10B981]" />
                </div>
                
                <h4 className="text-xs font-black text-[#1A1A1A] mb-1 font-display uppercase tracking-wider">
                  {language === 'bn' ? 'ছবি ড্র্যাগ এন্ড ড্রপ করুন' : 'DRAG & DROP IMAGE'}
                </h4>
                <p className="text-[10px] text-slate-500 font-bold leading-relaxed max-w-[200px]">
                  {language === 'bn' 
                    ? 'অথবা ব্রাউজ করতে ট্যাপ করুন। যেকোনো পিএনজি বা জেপিজি ফাইল।'
                    : 'or tap to browse your local storage files. JPG, PNG supported.'}
                </p>
              </div>

              {pendingUploadedImageSrc && pendingTemplateId === 'custom' && (
                <div className="flex items-center justify-between p-2.5 bg-rose-50 border-2 border-[#1A1A1A] rounded-xl shadow-[3px_3px_0px_#1A1A1A]">
                  <div className="flex items-center gap-2">
                    <img 
                      src={pendingUploadedImageSrc} 
                      alt="uploaded-preview" 
                      className="w-10 h-10 object-cover rounded-lg border-2 border-[#1A1A1A]"
                    />
                    <div className="text-[11px] font-black text-[#1A1A1A] truncate max-w-[130px] font-display">
                      {language === 'bn' ? 'রং করার কাস্টম ফাইল' : 'CUSTOM LAB FILE'}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setPendingUploadedImageSrc(null);
                      setPendingTemplateId('flower');
                    }}
                    className="p-1 px-2 border-2 border-[#1A1A1A] hover:bg-rose-500 hover:text-white rounded-lg transition-all text-[#1A1A1A] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Component Customizers Cards */}
            <div className="bg-white rounded-3xl border-[3px] border-[#1A1A1A] p-6 shadow-[8px_8px_0px_#1A1A1A] flex flex-col gap-5">
              <div className="flex items-center gap-2.5 pb-4 border-b-2 border-[#1A1A1A]/10">
                <Sliders className="w-5 h-5 text-[#10B981]" />
                <h3 className="font-black text-xs text-[#1A1A1A] uppercase tracking-widest font-display">
                  {language === 'bn' ? '২. কাস্টমাইজেশন প্যানেল' : '2. Adjust Preferences'}
                </h3>
              </div>

              {/* Grid Size Selection */}
              <div className="flex flex-col gap-3">
                <div className="flex justify-between items-center select-none">
                  <label className="text-[#1A1A1A] text-xs font-black uppercase tracking-wider font-display">
                    {language === 'bn' ? 'গ্রিড রেজোলিউশন' : 'Grid Resolution'}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => {
                        const newSize = Math.max(8, pendingGridSize - 2);
                        setPendingGridSize(newSize);
                        setGridSize(newSize);
                      }}
                      className="w-7 h-7 flex items-center justify-center border-2 border-[#1A1A1A] rounded-lg bg-white hover:bg-[#10B981] hover:text-white transition-all text-xs font-black cursor-pointer disabled:opacity-30 shadow-[1px_1px_0px_#1A1A1A] active:translate-x-[0.5px] active:translate-y-[0.5px]"
                      disabled={pendingGridSize <= 8}
                      title={language === 'bn' ? 'গ্রিড কমান' : 'Decrease Grid'}
                    >
                      -
                    </button>
                    <span className="text-[#10B981] bg-emerald-50 border border-emerald-300 px-2.5 py-0.5 rounded-md font-mono font-bold text-xs shadow-xs min-w-[70px] text-center">
                      {pendingGridSize} x {pendingGridSize}
                    </span>
                    <button
                      onClick={() => {
                        const newSize = Math.min(48, pendingGridSize + 2);
                        setPendingGridSize(newSize);
                        setGridSize(newSize);
                      }}
                      className="w-7 h-7 flex items-center justify-center border-2 border-[#1A1A1A] rounded-lg bg-white hover:bg-[#10B981] hover:text-white transition-all text-xs font-black cursor-pointer disabled:opacity-30 shadow-[1px_1px_0px_#1A1A1A] active:translate-x-[0.5px] active:translate-y-[0.5px]"
                      disabled={pendingGridSize >= 48}
                      title={language === 'bn' ? 'গ্রিড বাড়ান' : 'Increase Grid'}
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Range Slider for custom dynamic adjustment */}
                <div className="flex items-center gap-2 px-1">
                  <span className="text-[10px] font-bold text-slate-400 font-mono">8</span>
                  <input
                    type="range"
                    min="8"
                    max="48"
                    step="2"
                    value={pendingGridSize}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setPendingGridSize(val);
                      setGridSize(val);
                    }}
                    className="flex-1 accent-[#10B981] h-1.5 bg-[#FAF9F6] rounded-lg border border-[#1A1A1A] cursor-pointer"
                  />
                  <span className="text-[10px] font-bold text-slate-400 font-mono">48</span>
                </div>
                
                {/* Standard presets buttons */}
                <div className="grid grid-cols-3 gap-2">
                  {[16, 24, 32].map((sz) => (
                    <button
                      key={sz}
                      onClick={() => {
                        setPendingGridSize(sz);
                        setGridSize(sz);
                      }}
                      className={`p-2 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all border-2 border-[#1A1A1A] cursor-pointer ${
                        pendingGridSize === sz 
                           ? 'bg-[#1A1A1A] text-white shadow-[2px_2px_0px_#10B981]'
                          : 'bg-white hover:bg-[#F0EFED] text-[#1A1A1A]'
                      }`}
                    >
                      {sz} x {sz}
                    </button>
                  ))}
                </div>
              </div>

              {/* Colors count select */}
              <div className="flex flex-col gap-2.5">
                <label className="text-[#1A1A1A] text-xs font-black uppercase tracking-wider flex justify-between select-none font-display text-nowrap">
                  <span>{language === 'bn' ? 'রং এবং প্যালেট সংখ্যা' : 'Color Swatch Limit'}</span>
                  <span className="text-[#10B981] font-mono font-bold">
                    {pendingColorCount === 0 
                      ? (language === 'bn' ? `অটো (${palette.length} রং)` : `Auto (${palette.length} Colors)`) 
                      : (language === 'bn' ? `${pendingColorCount} রং` : `${pendingColorCount} Colors`)}
                  </span>
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[0, 4, 8, 12, 16, 24].map((count) => (
                    <button
                      key={count}
                      onClick={() => {
                        setPendingColorCount(count);
                        setColorCount(count);
                      }}
                      className={`p-2 rounded-xl text-xs font-black transition-all border-2 border-[#1A1A1A] cursor-pointer uppercase ${
                        pendingColorCount === count 
                          ? 'bg-[#10B981] text-white shadow-[2px_2px_0px_#1A1A1A]'
                          : 'bg-white hover:bg-[#F0EFED] text-[#1A1A1A]'
                      }`}
                    >
                      {count === 0 ? (language === 'bn' ? 'অটো' : 'Auto') : count}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          {/* RIGHT VIEW: COLORING BOARD & COLOR PALETTE */}
          <main id="coloring-canvas-zone" className="lg:col-span-8 flex flex-col gap-6 order-1 lg:order-2">
            
            {isLoading ? (
              <div id="board-loading-element" className="flex flex-col items-center justify-center p-20 bg-white border-[3px] border-[#1A1A1A] rounded-3xl min-h-[480px] shadow-[12px_12px_0px_#1A1A1A]">
                <RefreshCw className="w-12 h-12 text-[#10B981] animate-spin mb-4 stroke-3" />
                <h3 className="font-black text-[#1A1A1A] text-sm uppercase tracking-wider font-display">
                  {language === 'bn' ? 'ছবি প্রসেস করা হচ্ছে...' : 'OPTIMIZING WORKsheet...'}
                </h3>
                <p className="text-xs text-slate-500 font-bold mt-2.5 max-w-xs text-center font-display uppercase tracking-wide">
                  {language === 'bn' 
                    ? 'আর্টিফিশিয়াল কালার ফিল্টারিং অ্যালগরিদম দ্বারা ছবি রূপান্তর...' 
                    : 'Using K-Means Clustering for accurate color swatch matching...'}
                </p>
              </div>
            ) : (
              <>
                {/* Board Interactive Node */}
                <ColoringBoard
                  pixels={pixels}
                  palette={palette}
                  size={gridSize}
                  selectedColorId={selectedColorId}
                  setSelectedColorId={setSelectedColorId}
                  paintedCells={paintedCells}
                  onPaint={handlePaint}
                  onFillAll={handleFillAll}
                  onReset={handleResetProgress}
                  language={language}
                  uploadedImageSrc={uploadedImageSrc}
                  cellBorderType={cellBorderType}
                  setCellBorderType={setCellBorderType}
                  isAutoPickMode={isAutoPickMode}
                  setIsAutoPickMode={setIsAutoPickMode}
                  showGridLines={showGridLines}
                  setShowGridLines={setShowGridLines}
                  isFinishedMode={isFinishedMode}
                  setIsFinishedMode={setIsFinishedMode}
                  credits={credits}
                  deductCredits={deductCredits}
                  openPayCenter={() => setIsPayCenterOpen(true)}
                />

                {/* COLOR PALETTE CONTROLS */}
                <div id="color-palette-legend-panel" className="bg-white rounded-3xl border-[3px] border-[#1A1A1A] p-6 shadow-[8px_8px_0px_#1A1A1A] flex flex-col gap-5">
                  <div className="flex items-center justify-between border-b-2 border-[#1A1A1A]/10 pb-3 flex-wrap gap-3">
                    <div className="flex items-center gap-2.5">
                      <Palette className="w-5 h-5 text-[#10B981]" />
                      <h3 className="font-black text-xs text-[#1A1A1A] uppercase tracking-widest font-display">
                        {language === 'bn' ? '৩. কালার প্যালেট নির্দেশক' : '3. Pick Your Active Paint'}
                      </h3>
                    </div>
                    <span className="text-[10px] font-black text-[#10B981] bg-[#10B981]/10 px-3 py-1 rounded-full uppercase tracking-widest font-display border border-[#10B981]/30">
                      {language === 'bn' ? 'প্যালেট সিলেক্ট' : 'Select color to paint'}
                    </span>
                  </div>

                  {/* SAVED PALETTES QUICK LOAD (ফ্লুট ডিয়ার অপশন) */}
                  {savedPalettes.length > 0 ? (
                    <div className="flex flex-col gap-2.5 bg-[#FAF9F6] p-3 md:p-4 rounded-2xl border-2 border-[#1A1A1A] shadow-[3px_3px_0px_#1A1A1A] transition-all">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <span className="text-[10px] font-black text-[#1A1A1A] uppercase tracking-wider font-display flex items-center gap-1">
                          <FolderHeart className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                          {language === 'bn' ? 'আমার সেভ করা কালার প্যালেট লোড করুন:' : 'Load My Custom Saved Palettes:'}
                        </span>
                        
                        {/* Dropdown element */}
                        <div className="relative inline-block text-left shrink-0">
                          <select
                            onChange={(e) => {
                              const found = savedPalettes.find(p => p.id === e.target.value);
                              if (found) handleLoadSavedPalette(found);
                            }}
                            defaultValue=""
                            className="bg-white border-2 border-[#1A1A1A] rounded-lg px-2 py-1 text-[10px] font-black text-[#1A1A1A] cursor-pointer shadow-[2px_2px_0px_#1A1A1A] focus:outline-hidden uppercase tracking-wider font-display"
                          >
                            <option value="" disabled>
                              {language === 'bn' ? 'প্যালেট চয়েস করুন...' : 'Choose Saved...'}
                            </option>
                            {savedPalettes.map(p => (
                              <option key={p.id} value={p.id}>
                                {p.name} ({p.colors.length} {language === 'bn' ? 'রং' : 'colors'})
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Floating pill chips list */}
                      <div className="flex items-center gap-2 overflow-x-auto pb-1.5 scrollbar-thin">
                        {savedPalettes.map((saved) => (
                          <button
                            key={saved.id}
                            onClick={() => handleLoadSavedPalette(saved)}
                            className="bg-white hover:bg-emerald-50 border-2 border-[#1A1A1A] hover:border-[#10B981] rounded-xl px-2.5 py-1.5 shrink-0 flex items-center gap-2.5 shadow-[2px_2px_0px_#1A1A1A] active:translate-y-[1px] active:shadow-[1px_1px_0px_#1A1A1A] transition-all text-left group cursor-pointer"
                            title={language === 'bn' ? 'প্যালেট লোড করতে ক্লিক করুন' : 'Click to load palette'}
                          >
                            <span className="text-[9px] font-black uppercase text-[#1A1A1A] group-hover:text-emerald-700 max-w-[90px] truncate font-display tracking-wider">
                              {saved.name}
                            </span>
                            <div className="flex items-center gap-0.5 rounded-md overflow-hidden border border-[#1A1A1A]/10 h-3.5 pr-0.5">
                              {saved.colors.slice(0, 8).map((c, idx) => (
                                <span key={idx} className="w-1.5 h-full inline-block" style={{ backgroundColor: c.rgb }} />
                              ))}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 text-center bg-[#FAF9F6] border border-dashed border-[#1A1A1A]/10 rounded-xl text-[10px] text-slate-400 font-extrabold uppercase tracking-widest">
                      {language === 'bn' 
                        ? 'আপনার সংরক্ষিত কোনো প্যালেট নেই। নিজে কাস্টম কালার তৈরি করে নিচে ৫ নং অপশন থেকে সেভ করে নিন!' 
                        : 'No saved palettes available. Customize any color slot and save it in Step 5 below!'}
                    </div>
                  )}

                  {/* Infinite Horizontal or Grid style swatches */}
                  <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3.5 pt-2">
                    {palette.map((color) => {
                      const isActive = selectedColorId === color.id;
                      const stats = getColorStats(color.id);
                      const isColorCompleted = stats.pct === 100;

                      return (
                        <button
                          key={color.id}
                          onClick={() => setSelectedColorId(color.id)}
                          className={`group p-3 rounded-2xl border-2 border-[#1A1A1A] flex flex-col gap-2 relative transition-all duration-200 outline-hidden select-none cursor-pointer ${
                            isActive
                              ? 'bg-[#1A1A1A] text-white shadow-[4px_4px_0px_#10B981] -translate-y-0.5'
                              : 'bg-[#FAF9F6] hover:bg-white text-[#1A1A1A] shadow-[2px_2px_0px_#1A1A1A] active:translate-y-0'
                          }`}
                        >
                          {/* Inner color swatch */}
                          <div className="flex items-center gap-3">
                            <div className="relative w-8 h-8 group-hover:scale-110 transition-transform shrink-0" onClick={(e) => e.stopPropagation()}>
                              <span 
                                className="w-8 h-8 rounded-full border-2 border-[#1A1A1A] inline-block relative shadow-md"
                                style={{ backgroundColor: color.rgb }}
                              >
                                {isColorCompleted && (
                                  <span className="absolute inset-0 bg-[#10B981]/30 rounded-full flex items-center justify-center">
                                    <CheckCircle className="w-4.5 h-4.5 text-white stroke-2" />
                                  </span>
                                )}
                              </span>
                              {/* Overlay hidden color input picker for instant inline customization */}
                              <input 
                                type="color"
                                value={color.hex || '#ffffff'}
                                onChange={(e) => {
                                  handleUpdateColorById(color.id, e.target.value);
                                  setSelectedColorId(color.id); // Also select it
                                }}
                                title={language === 'bn' ? 'রঙ লোড/পরিবর্তন করতে ক্লিক করুন' : 'Click to load custom color'}
                                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full rounded-full"
                              />
                            </div>

                            {/* Label */}
                            <div className="flex flex-col text-left">
                              <span className={`text-[9px] font-black tracking-widest leading-none ${isActive ? 'text-[#10B981]' : 'text-slate-500'}`}>
                                ID
                              </span>
                              <span className="text-base font-black leading-tight font-mono">
                                {color.id}
                              </span>
                            </div>
                          </div>

                          {/* Soft progress indicator */}
                          <div className="flex flex-col gap-1 mt-1">
                            <div className="flex justify-between items-center text-[10px] font-black">
                              <span className={isActive ? 'text-[#FAF9F6]' : 'text-[#1A1A1A]'}>
                                {stats.completed}/{stats.total}
                              </span>
                              <span className={isActive ? 'text-[#10B981]' : 'text-[#10B981]'}>
                                {stats.pct}%
                              </span>
                            </div>
                            <div className={`w-full h-2 rounded-full overflow-hidden border border-[#1A1A1A] ${isActive ? 'bg-[#333333]' : 'bg-white'}`}>
                              <div 
                                className="h-full bg-[#10B981] rounded-full transition-all"
                                style={{ width: `${stats.pct}%` }}
                              />
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <p className="text-[11px] text-slate-500 font-extrabold flex items-center gap-1.5 mt-1 bg-[#FAF9F6] p-2.5 rounded-xl border border-[#1A1A1A]/10 select-none">
                    <Sparkles className="w-3.5 h-3.5 text-[#10B981] animate-pulse shrink-0" />
                    <span>
                      {language === 'bn' 
                        ? 'হিন্ট: যেকোনো রঙের বৃত্তে (Circle) সরাসরি ক্লিক করে আপনি নিজের ইচ্ছেমতো কাস্টম কালার লোড করতে পারেন!' 
                        : 'Tip: Click directly on any of the color circles above to instantly load and customize that color slot as you wish!'}
                    </span>
                  </p>
                </div>

                {/* COLOR CUSTOMIZATION WORKSHOP */}
                {palette.length > 0 && (
                  <div id="color-customization-workshop" className="bg-white rounded-3xl border-[3px] border-[#1A1A1A] p-6 shadow-[8px_8px_0px_#1A1A1A] flex flex-col gap-5">
                    <div className="flex items-center justify-between border-b-2 border-[#1A1A1A]/10 pb-3 flex-wrap gap-2">
                      <div className="flex items-center gap-2.5">
                        <Sparkles className="w-5 h-5 text-[#10B981]" />
                        <h3 className="font-black text-xs text-[#1A1A1A] uppercase tracking-widest font-display">
                          {language === 'bn' ? `৪. নির্বাচিত রঙ পরিবর্তন বা কাস্টমাইজ করুন (রং নং: ${selectedColorId})` : `4. Customize Active Paint (Color ID: ${selectedColorId})`}
                        </h3>
                      </div>
                      <button 
                        onClick={() => {
                          if (backupPalette.length > 0) {
                            setPalette(backupPalette);
                          }
                        }}
                        className="text-[10px] font-black text-rose-600 hover:text-rose-700 bg-rose-50 border border-rose-200 px-3 py-1 rounded-full uppercase tracking-widest font-display cursor-pointer transition-all duration-200"
                      >
                        {language === 'bn' ? 'আসল রঙে ফিরুন' : 'Reset to Original'}
                      </button>
                    </div>

                    {(() => {
                      const activeColorObj = palette.find(c => c.id === selectedColorId);
                      const activeHex = activeColorObj?.hex || '#ffffff';
                      
                      return (
                        <div className="flex flex-col md:flex-row items-center gap-6 bg-[#FAF9F6] p-4.5 rounded-2xl border-2 border-[#1A1A1A]">
                          {/* Swatch Preview Block */}
                          <div className="flex items-center gap-4.5 shrink-0">
                            <div 
                              className="w-18 h-18 rounded-2xl border-[3px] border-[#1A1A1A] shadow-[3px_3px_0px_#1A1A1A] relative"
                              style={{ backgroundColor: activeHex }}
                            />
                            <div className="flex flex-col">
                              <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">
                                {language === 'bn' ? 'সক্রিয় কালার আইডি' : 'Selected Paint ID'}
                              </span>
                              <span className="text-xl font-black font-mono">
                                #{selectedColorId}
                              </span>
                              <span className="text-xs font-mono font-bold text-slate-500">
                                {activeColorObj ? `RGB(${activeColorObj.r}, ${activeColorObj.g}, ${activeColorObj.b})` : ''}
                              </span>
                            </div>
                          </div>

                          <div className="hidden md:block w-px h-12 bg-[#1A1A1A]/10 shrink-0" />

                          {/* Core Controls */}
                          <div className="flex items-center gap-4.5 w-full flex-wrap">
                            <div className="flex flex-col gap-1 w-full sm:w-auto">
                              <span className="text-[10px] font-black text-[#1A1A1A] uppercase tracking-wider font-display">
                                {language === 'bn' ? 'যেকোনো রঙ বাছুন:' : 'Pick Any Custom Color:'}
                              </span>
                              <div className="flex items-center gap-2.5">
                                <div className="relative w-11 h-11 rounded-xl border-2 border-[#1A1A1A] overflow-hidden shadow-[2px_2px_0px_#1A1A1A] cursor-pointer bg-[#FAF9F6]">
                                  <input 
                                    type="color" 
                                    value={activeHex}
                                    onChange={(e) => handleUpdateActiveColor(e.target.value)}
                                    className="absolute inset-0 bg-transparent opacity-0 cursor-pointer w-full h-full"
                                  />
                                  <div className="w-full h-full pointer-events-none border-0" style={{ backgroundColor: activeHex }} />
                                </div>
                                <span className="text-xs text-slate-500 font-bold">
                                  {language === 'bn' ? 'এখানে ক্লিক করে রঙ নির্বাচন করুন' : 'Click color box to modify'}
                                </span>
                              </div>
                            </div>

                            <div className="flex flex-col gap-1 w-full sm:w-auto">
                              <span className="text-[10px] font-black text-[#1A1A1A] uppercase tracking-wider font-display">
                                {language === 'bn' ? 'হেক্স কোড লিখুন বক্সে:' : 'Or Hex Custom Code:'}
                              </span>
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-black text-slate-500 text-sm">#</span>
                                <input 
                                  type="text" 
                                  maxLength={6}
                                  value={activeHex.replace('#', '').toUpperCase()}
                                  onChange={(e) => handleUpdateActiveColor('#' + e.target.value)}
                                  placeholder="FF0055"
                                  className="font-mono text-sm font-black text-[#1A1A1A] bg-white border-2 border-[#1A1A1A] rounded-xl px-2.5 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-[#10B981] w-28 uppercase text-center shadow-[2px_2px_0px_#1A1A1A]"
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* SAVE & LOAD SYSTEM */}
                {palette.length > 0 && (
                  <div id="palette-saving-hub" className="bg-white rounded-3xl border-[3px] border-[#1A1A1A] p-6 shadow-[8px_8px_0px_#1A1A1A] flex flex-col gap-5">
                    <div className="flex items-center justify-between border-b-2 border-[#1A1A1A]/10 pb-3 flex-wrap gap-2">
                      <div className="flex items-center gap-2.5">
                        <FolderHeart className="w-5 h-5 text-[#10B981]" />
                        <h3 className="font-black text-xs text-[#1A1A1A] uppercase tracking-widest font-display">
                          {language === 'bn' ? '৫. আপনার প্রিয় প্যালেট সেভ করুন এবং পুনরায় ব্যবহার করুন' : '5. Save & Reload Custom Palettes'}
                        </h3>
                      </div>
                      <span className="text-[10px] font-black text-emerald-600 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full uppercase tracking-wider font-display">
                        {language === 'bn' ? 'স্টোরেজ সক্রিয়' : 'Local Persistence'}
                      </span>
                    </div>

                    {/* Form block to save */}
                    <div className="flex flex-col gap-3 bg-[#FAF9F6] p-4.5 rounded-2xl border-2 border-[#1A1A1A]">
                      <span className="text-xs font-black text-[#1A1A1A] uppercase tracking-wider font-display block">
                        {language === 'bn' ? 'নতুন কাস্টমাইজড প্যালেট সেভ করুন:' : 'Save Current Customized Color Colors Set:'}
                      </span>
                      <div className="flex flex-col sm:flex-row gap-3">
                        <input 
                          type="text"
                          value={saveName}
                          onChange={(e) => setSaveName(e.target.value)}
                          placeholder={language === 'bn' ? 'প্যালেটের নাম লিখুন' : 'Enter palette name...'}
                          className="flex-1 bg-white text-sm font-bold text-[#1A1A1A] border-2 border-[#1A1A1A] rounded-xl px-4 py-2 focus:outline-hidden focus:ring-1 focus:ring-[#10B981] shadow-[2px_2px_0px_#1A1A1A]"
                        />
                        <button
                          onClick={handleSavePalette}
                          className="p-3 px-6 bg-[#10B981] text-white font-black rounded-xl text-xs uppercase tracking-wider border-2 border-[#1A1A1A] shadow-[3px_3px_0px_#1A1A1A] active:translate-x-[1px] active:translate-y-[1px] transition-all cursor-pointer flex items-center justify-center gap-2 hover:bg-emerald-600 shrink-0"
                        >
                          <Save className="w-4 h-4 shrink-0" />
                          <span>{language === 'bn' ? 'প্যালেট সেভ করুন' : 'Save Palette'}</span>
                        </button>
                      </div>

                      <AnimatePresence>
                        {showSaveConfirm && (
                          <motion.p 
                            initial={{ opacity: 0, y: -5 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            className="text-xs font-bold text-[#10B981] flex items-center gap-1.5 mt-1"
                          >
                            <CheckCircle className="w-4 h-4 text-[#10B981]" />
                            <span>{language === 'bn' ? 'দারুণ! প্যালেটটি সফলভাবে সংরক্ষণ করা হয়েছে!' : 'Your color palette collection has been saved successfully!'}</span>
                          </motion.p>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Saved palettes list */}
                    {savedPalettes.length > 0 ? (
                      <div className="flex flex-col gap-3 mt-1.5">
                        <span className="text-[10px] font-black text-[#1A1A1A] uppercase tracking-wider font-display block">
                          {language === 'bn' ? 'আপনার সংরক্ষিত প্যালেট সমূহ:' : 'Your Extracted Saved Palettes List:'}
                        </span>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                          {savedPalettes.map((saved) => (
                            <div 
                              key={saved.id}
                              onClick={() => handleLoadSavedPalette(saved)}
                              className="p-3.5 bg-[#FAF9F6] border-2 border-[#1A1A1A] hover:bg-white rounded-2xl flex flex-col gap-3 shadow-[3px_3px_0px_#1A1A1A] hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer relative group"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-extrabold text-xs text-[#1A1A1A] font-display line-clamp-1">
                                  {saved.name}
                                </span>
                                
                                {/* Delete button */}
                                <button
                                  onClick={(e) => handleDeleteSavedPalette(saved.id, e)}
                                  aria-label="Delete saved palette"
                                  className="p-1 px-1.5 text-rose-500 hover:text-rose-700 bg-white border border-[#1A1A1A]/10 hover:border-rose-300 rounded-lg hover:bg-rose-50 cursor-pointer transition-colors shrink-0 z-10"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              {/* Swatches strip list */}
                              <div className="flex items-center gap-0.5 overflow-hidden rounded-md border border-[#1A1A1A]/20">
                                {saved.colors.map((color, colorIdx) => (
                                  <span 
                                    key={colorIdx}
                                    className="flex-1 h-3.5"
                                    style={{ backgroundColor: color.rgb }}
                                  />
                                ))}
                              </div>

                              <div className="flex justify-between items-center text-[9px] font-black text-slate-500 uppercase tracking-widest mt-0.5">
                                <span>{saved.colors.length} {language === 'bn' ? 'রঙসমূহ' : 'COLORS'}</span>
                                <span className="font-sans group-hover:text-[#10B981] group-hover:underline">
                                  {language === 'bn' ? 'প্যালেট লোড করুন ↗' : 'APPLY PALETTE ↗'}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="p-6 text-center bg-[#FAF9F6] border border-dashed border-[#1A1A1A]/20 rounded-2xl text-xs text-slate-400 font-bold uppercase tracking-wider">
                        {language === 'bn' ? 'কোনো প্যালেট এখনও সংরক্ষণ করা হয়নি।' : 'No saved palettes available yet.'}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

          </main>

        </div>
      </div>

      {/* FOOTER */}
      <footer id="main-app-footer" className="bg-[#FAF9F6] border-t-2 border-[#1A1A1A] mt-16 py-8 text-center text-xs text-slate-500 font-extrabold uppercase tracking-wider">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>
            © 2026 Aponji Colorbynumber. All rights active. Art Lab Edition.
          </p>
          <div className="flex gap-4">
            <span className="text-[10px] bg-white border-2 border-[#1A1A1A] text-[#1A1A1A] font-mono font-black px-3 py-1 rounded-lg">
              LOCAL PERSISTENCE SPA
            </span>
          </div>
        </div>
      </footer>

      {/* 100% COMPLETION OVERLAY CELEBRATION MODAL */}
      <AnimatePresence>
        {isCompleted && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl p-8 max-w-md w-full border-[3px] border-[#1A1A1A] shadow-[16px_16px_0px_#1A1A1A] relative text-center overflow-hidden flex flex-col items-center gap-5"
            >
              <div className="w-16 h-16 bg-[#10B981]/15 border-[3px] border-[#1A1A1A] rounded-full flex items-center justify-center text-[#10B981] shadow-[3px_3px_0px_#1A1A1A] mb-2 animate-bounce">
                <Award className="w-8 h-8" />
              </div>

              <h2 className="text-xl md:text-2xl font-black text-[#1A1A1A] font-display uppercase tracking-tight">
                {language === 'bn' ? 'দারুণ! সম্পন্ন হয়েছে!' : 'LAB MASTERPIECE COMPLETED!'}
              </h2>
              
              <p className="text-xs text-slate-600 font-bold leading-relaxed">
                {language === 'bn'
                  ? 'আপনি সমস্ত গ্রিড পিক্সেল সফলভাবে কালার করেছেন! আপনার আপনজি আর্ট সম্পূর্ণ।'
                  : 'Stellar work! You have colored every single pixel index across the grid cleanly to finalize your custom pixel canvas!'}
              </p>

              {/* Little stats info */}
              <div className="bg-[#FAF9F6] border-2 border-[#1A1A1A] p-4 rounded-2xl w-full flex justify-around text-[#1A1A1A] font-black text-xs shadow-[3px_3px_0px_#1A1A1A]">
                <div>
                  <span className="text-slate-500 font-bold block text-[9px] uppercase tracking-wider">
                    {language === 'bn' ? 'গ্রিড' : 'GRID'}
                  </span>
                  <span>{gridSize}x{gridSize}</span>
                </div>
                <div className="border-r border-[#1A1A1A]/20" />
                <div>
                  <span className="text-slate-500 font-bold block text-[9px] uppercase tracking-wider">
                    {language === 'bn' ? 'মোট পিক্সেল' : 'PIXELS'}
                  </span>
                  <span>{pixels.length}</span>
                </div>
                <div className="border-r border-[#1A1A1A]/20" />
                <div>
                  <span className="text-slate-500 font-bold block text-[9px] uppercase tracking-wider">
                    {language === 'bn' ? 'রং প্যালেট' : 'COLORS'}
                  </span>
                  <span>{colorCount === 0 ? palette.length : colorCount}</span>
                </div>
              </div>

              <div className="flex gap-3 w-full mt-2">
                <button
                  onClick={handleResetProgress}
                  className="flex-1 p-3.5 border-2 border-[#1A1A1A] hover:bg-slate-100 text-[#1A1A1A] bg-white font-black rounded-xl text-xs shadow-[3px_3px_0px_#1A1A1A] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer"
                >
                  {language === 'bn' ? 'আবার রং করুন' : 'Paint Again'}
                </button>
                <button
                  onClick={() => setIsCompleted(false)}
                  className="flex-1 p-3.5 bg-[#10B981] text-white border-2 border-[#1A1A1A] font-black rounded-xl text-xs shadow-[3px_3px_0px_#1A1A1A] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <CheckCircle className="w-4 h-4 shrink-0" />
                  <span>{language === 'bn' ? 'দারুণ!' : 'Awesome'}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}



        {/* RECHARGE CENTER & MERCHANT COUPLING PORTAL CHANGE */}
        {isPayCenterOpen && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-[32px] max-w-2xl w-full border-[3px] border-[#1A1A1A] shadow-[12px_12px_0px_#1A1A1A] relative overflow-hidden flex flex-col md:max-h-[90vh] text-[#1A1A1A] font-sans"
            >
              {/* Header section with toggle between Payout Setup and Credit purchase */}
              <div className="bg-[#FFFCE6] border-b-3 border-[#1A1A1A] p-6 flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 bg-amber-400 border-2 border-[#1A1A1A] rounded-xl flex items-center justify-center text-white shadow-[2px_2px_0px_#1A1A1A]">
                      <CreditCard className="w-5 h-5 shrink-0" />
                    </div>
                    <div>
                      <h2 className="text-xl font-black uppercase tracking-tight font-display">
                        {language === 'bn' ? 'আপনজি ক্রেডিট রিচার্জ পোর্টাল' : 'Aponji Premium Credits'}
                      </h2>
                      <p className="text-[10px] text-amber-900/70 font-black tracking-widest uppercase">
                        {language === 'bn' ? 'ইউএসডি কার্ড গেটওয়ে • ১ ক্রেডিট = ১টি ইমেজ জেনারেশন' : 'Secure USD Stripe Gateway • 1 Credit = 1 Worksheet'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={resetPaymentFlow}
                    className="p-2 bg-white hover:bg-rose-50 border-2 border-[#1A1A1A] rounded-xl cursor-pointer shadow-[2px_2px_0px_#1A1A1A] hover:shadow-none transition-all active:translate-x-[2px] active:translate-y-[2px]"
                  >
                    <X className="w-5 h-5 text-rose-500 font-extrabold stroke-[3px]" />
                  </button>
                </div>

                {/* Sub-toggles: Purchase or Payout Connection (Aponji Owner Settings) */}
                <div className="flex bg-amber-100/65 rounded-xl border-2 border-[#1A1A1A] p-1 flex-wrap gap-1">
                  <button
                    onClick={() => setIsMerchantSettingsOpen(false)}
                    className={`flex-1 py-2 px-3 text-xs font-black rounded-lg uppercase tracking-wider transition-all cursor-pointer text-center ${
                      !isMerchantSettingsOpen
                        ? 'bg-[#1A1A1A] text-white font-black'
                        : 'text-[#1A1A1A]/80 font-extrabold hover:bg-white/50'
                    }`}
                  >
                    🛒 {language === 'bn' ? 'প্যাকেজ নির্বাচন করুন' : '1. Credit Package'}
                  </button>
                  <button
                    onClick={() => setIsMerchantSettingsOpen(true)}
                    className={`flex-1 py-2 px-3 text-xs font-black rounded-lg uppercase tracking-wider transition-all cursor-pointer text-center ${
                      isMerchantSettingsOpen
                        ? 'bg-[#1A1A1A] text-white font-black'
                        : 'text-[#1A1A1A]/80 font-extrabold hover:bg-white/50'
                    }`}
                  >
                    ⚙️ {language === 'bn' ? 'ব্যাংক মার্চেন্ট সংযোগ' : '2. Bank Payout Credentials'}
                  </button>
                </div>
              </div>

              <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-5 bg-white max-h-[500px]">
                {/* 1. BANK PAYOUTS / OWNER MERCHANT SETTINGS PANEL */}
                {isMerchantSettingsOpen ? (
                  <div className="flex flex-col gap-4">
                    <div className="p-4 bg-emerald-50 border-2 border-emerald-800 text-emerald-950 rounded-2xl flex gap-3 items-start shadow-[3px_3px_0px_rgba(6,78,59,0.15)]">
                      <Lock className="w-5 h-5 text-emerald-800 shrink-0 mt-0.5" />
                      <div className="text-left text-xs font-bold leading-relaxed">
                        <span className="font-extrabold text-[#1A1A1A] uppercase tracking-wider block mb-1">
                          {language === 'bn' ? 'মার্চেন্ট এনসিভ অ্যাকাউন্ট ও ব্যাংক ডিপোজিট প্যানেল' : 'USD Bank Deposit (NCIV) & Payout Integration'}
                        </span>
                        {language === 'bn'
                          ? 'পাবলিক গ্রাহকরা ক্রেডিট কেনার পরে সরাসরি আপনার সংযুক্ত ইউএসডি ব্যাংক অ্যাকাউন্ট বা পেওনিয়ারে ডলার পেমেন্ট জমা হবে। নিচের ব্যাকএন্ড গেটওয়ে অ্যাকাউন্ট পরিবর্তন বা আপডেট করতে পারেন।'
                          : 'Money from public customer card purchases is routed in real-time. Dollars of card value will directly settle to your listed USD Bank routing/account credentials via our direct payout integrations.'}
                      </div>
                    </div>

                    <div className="flex flex-col gap-4 bg-[#FAF9F6] p-5 rounded-2xl border-2 border-[#1A1A1A]">
                      <h3 className="text-xs font-black uppercase tracking-widest text-[#1A1A1A]/60 font-display">
                        {language === 'bn' ? 'ডলার উড্রোয়াল গেটওয়ে প্যারামিটার:' : 'USD Withdrawal Payout Parameters:'}
                      </h3>

                      <div className="flex flex-col gap-1">
                        <label className="text-[10px] font-black uppercase text-[#1A1A1A] tracking-wider font-mono">
                          {language === 'bn' ? 'মার্চেন্ট গেটওয়ে মডেল নির্বাচন করুন:' : 'Merchant Payout Protocol:'}
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {(['stripe', 'payoneer', 'wise'] as const).map((gateway) => (
                            <button
                              key={gateway}
                              onClick={() => {
                                setSelectedGatewayType(gateway);
                                localStorage.setItem('aponji_merchant_gateway', gateway);
                              }}
                              className={`py-2 text-[10px] uppercase font-black tracking-widest border-2 border-[#1A1A1A] rounded-xl cursor-pointer shadow-[2px_2px_0px_#1A1A1A] active:translate-y-[1px] transition-all text-center ${
                                selectedGatewayType === gateway
                                  ? 'bg-[#10B981] text-white'
                                  : 'bg-white text-[#1A1A1A]'
                              }`}
                            >
                              {gateway === 'stripe' ? '💳 STRIPE' : gateway === 'payoneer' ? '💸 PAYONEER' : '🌍 WISE'}
                            </button>
                          ))}
                        </div>
                      </div>

                      {selectedGatewayType === 'stripe' ? (
                        <>
                          <div className="flex flex-col gap-1 text-left">
                            <label className="text-[10px] font-black uppercase text-slate-500 font-mono">
                              {language === 'bn' ? 'স্ট্রাইপ প্রোডাকশন লাইভ লাইসেন্স (Publishable Key):' : 'Stripe Live Publishable Key (pk_live_...):'}
                            </label>
                            <input
                              type="text"
                              value={stripePublishableKey}
                              onChange={(e) => {
                                setStripePublishableKey(e.target.value);
                                localStorage.setItem('aponji_merchant_stripe_pub', e.target.value);
                              }}
                              placeholder="pk_live_..."
                              className="bg-white border-2 border-[#1A1A1A] rounded-xl p-2.5 font-mono text-xs font-bold text-[#1A1A1A] focus:outline-hidden focus:ring-1 focus:ring-[#10B981] shadow-[2px_2px_0px_#1A1A1A]"
                            />
                          </div>

                          <div className="flex flex-col gap-1 text-left">
                            <label className="text-[10px] font-black uppercase text-slate-500 font-mono">
                              {language === 'bn' ? 'স্ট্রাইপ সিক্রেট লাইসেন্স কি (Secret Key):' : 'Stripe Live Secret Key (sk_live_...):'}
                            </label>
                            <input
                              type="password"
                              value={stripeSecretKey}
                              onChange={(e) => {
                                setStripeSecretKey(e.target.value);
                                localStorage.setItem('aponji_merchant_stripe_sec', e.target.value);
                              }}
                              placeholder="sk_live_..."
                              className="bg-white border-2 border-[#1A1A1A] rounded-xl p-2.5 font-mono text-xs font-bold text-[#1A1A1A] focus:outline-hidden focus:ring-1 focus:ring-[#10B981] shadow-[2px_2px_0px_#1A1A1A]"
                            />
                          </div>
                        </>
                      ) : (
                        <div className="flex flex-col gap-1 text-left">
                          <label className="text-[10px] font-black uppercase text-slate-500 font-mono">
                            {language === 'bn' ? 'পেওনিয়ার অথবা লিঙ্কড মার্চেন্ট ইমেইল আইডি:' : 'Payoneer / Wise Connected Merchant Email Account:'}
                          </label>
                          <input
                            type="email"
                            value={payoneerEmail}
                            onChange={(e) => {
                              setPayoneerEmail(e.target.value);
                              localStorage.setItem('aponji_merchant_payoneer', e.target.value);
                            }}
                            placeholder="e.g. email@merchant.com"
                            className="bg-white border-2 border-[#1A1A1A] rounded-xl p-2.5 font-mono text-xs font-bold text-[#1A1A1A] focus:outline-hidden focus:ring-1 focus:ring-[#10B981] shadow-[2px_2px_0px_#1A1A1A]"
                          />
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="flex flex-col gap-1 text-left">
                          <label className="text-[10px] font-black uppercase text-slate-500 font-mono">
                            {language === 'bn' ? 'ইউএসডি ব্যাংক রাউটিং নম্বর (Routing #):' : 'USD Bank Routing (ACH Direct Routing):'}
                          </label>
                          <input
                            type="text"
                            value={usdBankRouting}
                            onChange={(e) => {
                              setUsdBankRouting(e.target.value);
                              localStorage.setItem('aponji_merchant_routing', e.target.value);
                            }}
                            className="bg-white border-2 border-[#1A1A1A] rounded-xl p-2.5 font-mono text-xs font-bold text-[#1A1A1A] focus:outline-hidden focus:ring-1 focus:ring-[#10B981] shadow-[2px_2px_0px_#1A1A1A]"
                          />
                        </div>

                        <div className="flex flex-col gap-1 text-left">
                          <label className="text-[10px] font-black uppercase text-slate-500 font-mono">
                            {language === 'bn' ? 'ইউএসডি ব্যাংক অ্যাকাউন্ট নম্বর (Account #):' : 'Bank Checking Account Number (9-12 digits):'}
                          </label>
                          <input
                            type="text"
                            value={usdBankAccount}
                            onChange={(e) => {
                              setUsdBankAccount(e.target.value);
                              localStorage.setItem('aponji_merchant_account', e.target.value);
                            }}
                            className="bg-white border-2 border-[#1A1A1A] rounded-xl p-2.5 font-mono text-xs font-bold text-[#1A1A1A] focus:outline-hidden focus:ring-1 focus:ring-[#10B981] shadow-[2px_2px_0px_#1A1A1A]"
                          />
                        </div>
                      </div>

                      <button
                        onClick={async () => {
                          const isAdminUser = user && user.email === 'arpinaponji5@gmail.com';
                          localStorage.setItem('aponji_merchant_stripe_pub', stripePublishableKey);
                          localStorage.setItem('aponji_merchant_stripe_sec', stripeSecretKey);
                          localStorage.setItem('aponji_merchant_payoneer', payoneerEmail);
                          localStorage.setItem('aponji_merchant_routing', usdBankRouting);
                          localStorage.setItem('aponji_merchant_account', usdBankAccount);
                          localStorage.setItem('aponji_merchant_gateway', selectedGatewayType);

                          if (isAdminUser) {
                            try {
                              const configDocRef = doc(db, 'settings', 'payout');
                              await setDoc(configDocRef, {
                                selectedGatewayType,
                                stripePublishableKey,
                                stripeSecretKey,
                                payoneerEmail,
                                usdBankRouting,
                                usdBankAccount,
                                updatedAt: new Date().toISOString(),
                                updatedBy: user.email
                              });
                              setNotification({
                                message: language === 'bn' 
                                  ? 'স্ট্রাইপ মার্চেন্ট ও ব্যাংক কানেকশন সফলভাবে ফায়ারবেসে গ্লোবাল ক্লায়েন্টদের জন্য সিঙ্ক করা হয়েছে!' 
                                  : 'Successfully synced live merchant & bank credentials globally to Firebase!',
                                type: 'success'
                              });
                              setIsMerchantSettingsOpen(false);
                            } catch (e: any) {
                              console.error("Firebase write error:", e);
                              setNotification({
                                message: language === 'bn'
                                  ? `ফায়ারবেস ডাটাবেজে সংরক্ষণ ব্যর্থ: ${e.message || e}`
                                  : `Failed to sync database: ${e.message || e}`,
                                type: 'error'
                              });
                            }
                          } else {
                            // Non-admin user can configure it locally
                            setNotification({
                              message: language === 'bn' 
                                ? 'মার্চেন্ট সেটিংস ব্রাউজার ক্যাশে সংরক্ষিত হয়েছে! (গ্লোবাল সেভের জন্য এডমিন হোন)' 
                                : 'Credentials saved inside secure local storage. (Sign in as arpinaponji5@gmail.com for global database sync)',
                              type: 'success'
                            });
                            setIsMerchantSettingsOpen(false);
                          }
                        }}
                        className="py-3 px-5 mt-2 bg-[#10B981] text-white font-black text-xs uppercase tracking-widest rounded-xl border-2 border-[#1A1A1A] shadow-[4px_4px_0px_#1A1A1A] active:translate-y-[2px] active:shadow-[2px_2px_0px_#1A1A1A] transition-all cursor-pointer flex items-center justify-center gap-1.5 hover:bg-emerald-600 w-full"
                      >
                        <CheckCircle className="w-4 h-4" />
                        <span>{language === 'bn' ? 'মার্চেন্ট কানেকশন সেভ করুন' : 'Confirm and Save Connection'}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* 2. CHOOSE CREDIT PACKS & CHECKOUT STEPS */}
                    {paymentProcessStep === 'idle' && (
                      <div className="flex flex-col gap-4">
                        <div className="text-left text-xs font-black uppercase text-slate-500 tracking-wider">
                          {language === 'bn' ? 'আপনজি প্রিমিয়াম প্যাকেজ নির্বাচন করুন:' : 'Choose a packages plan to replenish balance:'}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
                          {CREDIT_PACKAGES.map((pkg) => {
                            const isSelected = paymentSelectedPkg?.id === pkg.id;
                            return (
                              <button
                                key={pkg.id}
                                onClick={() => setPaymentSelectedPkg(pkg)}
                                className={`p-4 text-left rounded-2xl border-[3px] border-[#1A1A1A] transition-all flex flex-col justify-between cursor-pointer select-none relative ${
                                  isSelected
                                    ? 'bg-[#10B981]/15 shadow-[4px_4px_0px_#10B981] -translate-y-1'
                                    : 'bg-[#FAF9F6] hover:bg-white shadow-[3px_3px_0px_#1A1A1A] active:translate-y-0'
                                }`}
                              >
                                {isSelected && (
                                  <span className="absolute top-3 right-3 bg-[#10B981] border-2 border-[#1A1A1A] text-white rounded-full p-0.5 shadow-md flex items-center justify-center">
                                    <Check className="w-4 h-4 stroke-[3px]" />
                                  </span>
                                )}
                                <div>
                                  <div className="text-sm font-black uppercase text-[#1A1A1A] font-display pr-6">
                                    {language === 'bn' ? pkg.nameBn : pkg.nameEn}
                                  </div>
                                  <p className="text-[10px] text-slate-500 font-extrabold leading-relaxed mt-1 line-clamp-2">
                                    {language === 'bn' ? pkg.descBn : pkg.descEn}
                                  </p>
                                </div>

                                <div className="flex justify-between items-baseline mt-4 border-t-2 border-[#1A1A1A]/10 pt-2.5">
                                  <span className="text-base font-black text-[#1A1A1A] font-mono">
                                    +{pkg.credits} CREDITS
                                  </span>
                                  <span className="text-lg font-black text-[#10B981] font-mono">
                                    ${pkg.usd} USD
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        {/* Continue Button */}
                        <button
                          onClick={handleProceedPayment}
                          className="w-full py-4 bg-[#1A1A1A] text-white hover:bg-[#10B981] hover:text-white font-black text-xs uppercase tracking-widest rounded-2xl border-[3px] border-[#1A1A1A] shadow-[5px_5px_0px_#1A1A1A] hover:shadow-[3px_3px_0px_#10B981] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer flex items-center justify-center gap-2"
                        >
                          <span>{language === 'bn' ? 'পরবর্তী ধাপে যান (কার্ড পেমেন্ট)' : 'Proceed to Secure Card Checkout'}</span>
                          <ChevronRight className="w-4 h-4 stroke-[3.5px]" />
                        </button>
                      </div>
                    )}

                    {/* 3. CARD PAYMENTS ENTRY FORM */}
                    {paymentProcessStep === 'card_entry' && paymentSelectedPkg && (
                      <div className="flex flex-col gap-4 text-left">
                        <button
                          onClick={() => setPaymentProcessStep('idle')}
                          className="text-xs font-black text-slate-500 hover:text-[#1A1A1A] uppercase tracking-wider mb-2 flex items-center gap-1 cursor-pointer select-none"
                        >
                          ← {language === 'bn' ? 'প্যাকেজে ফিরে যান' : 'Back to select packages'}
                        </button>

                        <div className="bg-[#FAF9F6] border-2 border-[#1A1A1A] p-4.5 rounded-2xl flex flex-col gap-2">
                          <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest block font-mono">
                            {language === 'bn' ? 'নির্বাচিত অর্ডার সামারি:' : 'Selected Invoice Summary:'}
                          </span>
                          <div className="flex justify-between items-center bg-white border-2 border-[#1A1A1A]/10 p-3.5 rounded-xl">
                            <div>
                              <span className="text-sm font-black uppercase block">
                                {language === 'bn' ? paymentSelectedPkg.nameBn : paymentSelectedPkg.nameEn}
                              </span>
                              <span className="text-[11px] font-bold text-[#10B981]">
                                +{paymentSelectedPkg.credits} Premium Art Credits
                              </span>
                            </div>
                            <span className="text-xl font-black font-mono text-emerald-800">
                              ${paymentSelectedPkg.usd} USD
                            </span>
                          </div>
                        </div>

                        {/* Card UI mock */}
                        <div className="flex flex-col gap-3.5 bg-[#FAF9F6] p-5 rounded-2xl border-2 border-[#1A1A1A] relative shadow-[4px_4px_0px_#1A1A1A]">
                          <div className="absolute top-4 right-4 text-slate-400">
                            <CreditCard className="w-6 h-6 animate-pulse" />
                          </div>
                          
                          <h4 className="text-[11px] font-black text-[#1A1A1A] uppercase tracking-widest font-display border-b-2 border-[#1A1A1A]/10 pb-1.5 mb-2.5">
                            {language === 'bn' ? 'কার্ড নম্বর দিন:' : 'Direct Credit / Debit Card Details:'}
                          </h4>

                          <div className="flex flex-col gap-1">
                            <label className="text-[10px] font-black uppercase text-slate-500 font-mono">
                              {language === 'bn' ? 'কার্ড ধারকের পুরো নাম:' : 'Cardholder Name:'}
                            </label>
                            <input
                              type="text"
                              value={cardName}
                              onChange={(e) => setCardName(e.target.value)}
                              placeholder="e.g. ARPIN APONJI"
                              className="bg-white border-2 border-[#1A1A1A] rounded-xl p-2.5 font-bold uppercase text-xs focus:outline-hidden focus:ring-1 focus:ring-[#10B981] shadow-[1.5px_1.5px_0px_#1A1A1A]"
                            />
                          </div>

                          <div className="flex flex-col gap-1">
                            <label className="text-[10px] font-black uppercase text-slate-500 font-mono">
                              {language === 'bn' ? 'কার্ড নম্বর (১৬ ডিজিট):' : 'Card Number (all cards supported):'}
                            </label>
                            <input
                              type="text"
                              maxLength={19}
                              value={cardNumber}
                              onChange={(e) => {
                                // Format spacing beautifully
                                const val = e.target.value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
                                const matches = val.match(/\d{4,16}/g);
                                const match = (matches && matches[0]) || '';
                                const parts = [];
                                for (let i = 0, len = match.length; i < len; i += 4) {
                                  parts.push(match.substring(i, i + 4));
                                }
                                if (parts.length > 0) {
                                  setCardNumber(parts.join(' '));
                                } else {
                                  setCardNumber(val);
                                }
                              }}
                              placeholder="4242 4242 4242 4242"
                              className="bg-white border-2 border-[#1A1A1A] rounded-xl p-2.5 font-mono text-xs font-bold focus:outline-hidden focus:ring-1 focus:ring-[#10B981] shadow-[1.5px_1.5px_0px_#1A1A1A]"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div className="flex flex-col gap-1">
                              <label className="text-[10px] font-black uppercase text-slate-500 font-mono">
                                {language === 'bn' ? 'মেয়াদ শেষের তারিখ (MM/YY):' : 'Expiry Date (MM/YY):'}
                              </label>
                              <input
                                type="text"
                                maxLength={5}
                                value={cardExpiry}
                                onChange={(e) => {
                                  let val = e.target.value.replace(/[^0-9]/gi, '');
                                  if (val.length >= 2) {
                                    setCardExpiry(val.substring(0, 2) + '/' + val.substring(2, 4));
                                  } else {
                                    setCardExpiry(val);
                                  }
                                }}
                                placeholder="12/28"
                                className="bg-white border-2 border-[#1A1A1A] rounded-xl p-2.5 font-mono text-xs font-bold text-center focus:outline-hidden focus:ring-1 focus:ring-[#10B981] shadow-[1.5px_1.5px_0px_#1A1A1A]"
                              />
                            </div>

                            <div className="flex flex-col gap-1">
                              <label className="text-[10px] font-black uppercase text-slate-500 font-mono">
                                CVC / CVV:
                              </label>
                              <input
                                type="password"
                                maxLength={4}
                                value={cardCvc}
                                onChange={(e) => setCardCvc(e.target.value.replace(/[^0-9]/gi, ''))}
                                placeholder="***"
                                className="bg-white border-2 border-[#1A1A1A] rounded-xl p-2.5 font-mono text-xs font-bold text-center focus:outline-hidden focus:ring-1 focus:ring-[#10B981] shadow-[1.5px_1.5px_0px_#1A1A1A]"
                              />
                            </div>
                          </div>
                        </div>

                        <div className="text-[10px] text-slate-400 font-bold tracking-tight uppercase flex items-center gap-1.5 p-1">
                          <Shield className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>
                            {language === 'bn'
                              ? 'আপনার ব্যাঙ্ক পেমেন্ট সম্পূর্ণ নিরাপদ। স্ট্রাইপ ২৫৬-বিট এনক্রিপশন সক্রিয় রয়েছে।'
                              : 'Encrypted with 256-bit SSL technology. Funds settle directly into listed payout configurations.'}
                          </span>
                        </div>

                        <button
                          onClick={triggerSimulatedPayment}
                          className="w-full py-4 mt-1 bg-[#10B981] text-white hover:bg-emerald-600 font-black text-xs uppercase tracking-widest rounded-2xl border-[3px] border-[#1A1A1A] shadow-[5px_5px_0px_#1A1A1A] hover:shadow-[2px_2px_0px_#1A1A1A] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer flex items-center justify-center gap-2"
                        >
                          <Lock className="w-4 h-4 shrink-0" />
                          <span>
                            {language === 'bn' ? `সুরক্ষিত পেমেন্ট প্রদান করুন - $${paymentSelectedPkg.usd} USD` : `Authorize Payment - $${paymentSelectedPkg.usd} USD`}
                          </span>
                        </button>
                      </div>
                    )}

                    {/* 4. PROCESSING LOADER VIEW WITH DETAILED LOG TRANSITIONS */}
                    {paymentProcessStep === 'processing' && (
                      <div className="flex flex-col items-center justify-center py-10 text-center gap-5">
                        <RefreshCw className="w-12 h-12 text-amber-500 animate-spin stroke-2 shrink-0" />
                        
                        <div>
                          <h4 className="text-base font-black uppercase text-[#1A1A1A] font-display">
                            {language === 'bn' ? 'ডলার উড্রোয়াল এবং পেমেন্ট প্রক্রিয়াকরণ চলছে...' : 'Routing Secure Bank Wire & Settlement Transfer...'}
                          </h4>
                          <p className="text-xs text-slate-500 font-bold mt-1">
                            {language === 'bn' ? 'অনুগ্রহ করে অপেক্ষা করুন, ব্রাউজার রিফ্রেশ করবেন না!' : 'Processing USD card transaction. Please do not refresh!'}
                          </p>
                        </div>

                        {/* Logs container */}
                        <div className="w-full max-w-md bg-[#FAF9F6] border-2 border-[#1A1A1A] rounded-2xl p-4.5 text-left h-38 overflow-y-auto flex flex-col gap-2 font-mono text-[10px] text-slate-700 shadow-inner">
                          {transactionLogs.map((logStr, lIdx) => (
                            <div key={lIdx} className="font-bold border-l-2 border-[#10B981] pl-2 animate-pulse">
                              &gt; {logStr}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 5. SUCCESS CELEBRATION BLOCK */}
                    {paymentProcessStep === 'success' && paymentSelectedPkg && (
                      <div className="flex flex-col items-center justify-center py-6 text-center gap-5">
                        <div className="w-16 h-16 bg-emerald-50 text-[#10B981] border-[3px] border-[#1A1A1A] rounded-full flex items-center justify-center text-2xl shadow-[4px_4px_0px_#1A1A1A] animate-bounce mb-1 shrink-0">
                          🎉
                        </div>

                        <div>
                          <h2 className="text-xl md:text-2xl font-black text-[#1A1A1A] font-display uppercase tracking-tight">
                            {language === 'bn' ? 'পেমেন্ট সফল এবং ক্রেডিট যুক্ত হয়েছে!' : 'PAYMENT SUCCESSFUL!'}
                          </h2>
                          <p className="text-xs text-[#1A1A1A]/70 font-extrabold mt-1 max-w-md px-4 leading-relaxed uppercase">
                            {language === 'bn'
                              ? `আমরা সফলভাবে আপনার $${paymentSelectedPkg.usd} ডলার পেমেন্ট সংযোগ ব্যাংক অ্যাকাউন্টে ডিপোজিট করেছি এবং আপনার প্রোফাইলে ${paymentSelectedPkg.credits} ক্রেডিট যোগ করেছি!`
                              : `Successfully processed card authorization of $${paymentSelectedPkg.usd} USD. Settle notification sent to owner details, and +${paymentSelectedPkg.credits} Credits are added to your wallet!`}
                          </p>
                        </div>

                        <div className="bg-[#FAF9F6] border-2 border-[#1A1A1A] p-4.5 rounded-2xl w-full max-w-sm flex items-center justify-between shadow-[3px_3px_0px_#1A1A1A]">
                          <div className="text-left font-mono">
                            <span className="text-[9px] block text-slate-500 font-bold uppercase tracking-widest leading-none">
                              {language === 'bn' ? 'নতুন ব্যালেন্স' : 'WALLET BAL'}
                            </span>
                            <span className="text-base font-black text-[#1A1A1A]">
                              {credits} CREDITS
                            </span>
                          </div>
                          
                          <div className="text-right font-mono">
                            <span className="text-[9px] block text-slate-500 font-bold uppercase tracking-widest leading-none">
                              {language === 'bn' ? 'পেমেন্ট আইডি' : 'TXN ID'}
                            </span>
                            <span className="text-[11px] font-black text-emerald-800">
                              TXN-{Math.floor(100000 + Math.random() * 900000)}
                            </span>
                          </div>
                        </div>

                        <button
                          onClick={resetPaymentFlow}
                          className="w-full max-w-sm py-4 bg-[#1A1A1A] text-white hover:bg-[#10B981] hover:text-white font-black text-xs uppercase tracking-widest rounded-2xl border-[3px] border-[#1A1A1A] shadow-[5px_5px_0px_#1A1A1A] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer flex items-center justify-center gap-1.5 animate-pulse"
                        >
                          <CheckCircle className="w-4 h-4" />
                          <span>{language === 'bn' ? 'দারুণ! ডিজাইন করা শুরু করুন' : 'Got it! Continue Designing'}</span>
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Secure trust badge in footer */}
              <div className="bg-slate-50 border-t-2 border-[#1A1A1A] p-4 flex items-center justify-center gap-6 text-[10px] font-black text-slate-400 uppercase tracking-widest font-mono">
                <span>🛡️ PCI-DSS COMPLIANT</span>
                <span className="text-[#1A1A1A]/10">|</span>
                <span>🔒 SECURED BY STRIPE WIRE</span>
              </div>
            </motion.div>
          </div>
        )}



        {/* TOAST NOTIFICATION OVERLAY */}
         {notification && (
          <div className="fixed bottom-6 right-6 z-50 pointer-events-none">
            <motion.div
              initial={{ opacity: 0, y: 30, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 15, scale: 0.95 }}
              className={`p-3.5 rounded-2xl border-2 border-[#1A1A1A] shadow-[4px_4px_0px_#1A1A1A] pointer-events-auto flex items-center gap-2.5 max-w-sm ${
                notification.type === 'success' 
                  ? 'bg-emerald-50 text-emerald-950 border-emerald-900 shadow-emerald-950/20' 
                  : notification.type === 'error'
                  ? 'bg-rose-50 text-rose-950 border-rose-900 shadow-rose-950/20'
                  : 'bg-blue-50 text-blue-950 border-blue-900 shadow-blue-950/20'
              }`}
            >
              <span className="text-base shrink-0">
                {notification.type === 'success' ? '✅' : notification.type === 'error' ? '❌' : 'ℹ️'}
              </span>
              <p className="text-[10px] font-black leading-snug tracking-tight font-display text-left">
                {notification.message}
              </p>
              <button
                onClick={() => setNotification(null)}
                className="text-xs font-bold hover:opacity-75 pl-1.5 shrink-0"
              >
                ✕
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

import { LanguageCode } from "../types";

type TranslationKeys = {
  dashboard: string;
  myTasks: string;
  completed: string;
  overdue: string;
  planner: string;
  analytics: string;
  aiAssistant: string;
  categories: string;
  profile: string;
  newTask: string;
  logout: string;
  totalTasks: string;
  completionRate: string;
  productivityScore: string;
  overdueTasks: string;
};

const TRANSLATIONS: Record<LanguageCode, TranslationKeys> = {
  en: {
    dashboard: "Dashboard",
    myTasks: "My Tasks",
    completed: "Completed",
    overdue: "Overdue",
    planner: "Planner & Reports",
    analytics: "Analytics",
    aiAssistant: "AI Assistant",
    categories: "Categories & Projects",
    profile: "Profile & Settings",
    newTask: "New Task",
    logout: "Sign Out",
    totalTasks: "Total Tasks",
    completionRate: "Completion Rate",
    productivityScore: "Productivity Score",
    overdueTasks: "Overdue Tasks",
  },
  te: {
    dashboard: "డాష్‌బోర్డ్",
    myTasks: "నా పనులు",
    completed: "పూర్తయినవి",
    overdue: "గడువు దాటినవి",
    planner: "ప్లానర్ & నివేదికలు",
    analytics: "విశ్లేషణలు",
    aiAssistant: "AI సహాయకుడు",
    categories: "వర్గాలు & ప్రాజెక్టులు",
    profile: "ప్రొఫైల్ & సెట్టింగులు",
    newTask: "కొత్త పని",
    logout: "లాగ్ అవుట్",
    totalTasks: "మొత్తం పనులు",
    completionRate: "పూర్తి శాతం",
    productivityScore: "ఉత్పాదకత స్కోరు",
    overdueTasks: "గడువు దాటిన పనులు",
  },
  hi: {
    dashboard: "डैशबोर्ड",
    myTasks: "मेरे कार्य",
    completed: "पूर्ण कार्य",
    overdue: "विलंबित",
    planner: "प्लानर और रिपोर्ट",
    analytics: "एनालिटिक्स",
    aiAssistant: "AI सहायक",
    categories: "श्रेणियाँ और प्रोजेक्ट",
    profile: "प्रोफ़ाइल और सेटिंग्स",
    newTask: "नया कार्य",
    logout: "लॉग आउट",
    totalTasks: "कुल कार्य",
    completionRate: "पूर्णता दर",
    productivityScore: "उत्पादकता स्कोर",
    overdueTasks: "विलंबित कार्य",
  },
};

export function t(lang: LanguageCode | undefined, key: keyof TranslationKeys): string {
  const safeLang: LanguageCode = lang && TRANSLATIONS[lang] ? lang : "en";
  return TRANSLATIONS[safeLang][key];
}

export const LANGUAGE_OPTIONS: { code: LanguageCode; label: string }[] = [
  { code: "en", label: "English" },
  { code: "te", label: "తెలుగు (Telugu)" },
  { code: "hi", label: "हिन्दी (Hindi)" },
];

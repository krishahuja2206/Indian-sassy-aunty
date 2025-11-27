import { GoogleGenAI } from "@google/genai";

let ai: GoogleGenAI | null = null;
let isQuotaExceeded = false;

try {
  if (process.env.API_KEY) {
    ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  } else {
    console.warn("Gemini API Key missing. Commentary will be disabled.");
  }
} catch (error) {
  console.error("Failed to initialize Gemini:", error);
}

export const getAuntyCommentary = async (action: 'hit' | 'miss' | 'gameover' | 'start' | 'combo' | 'boss', score: number): Promise<string> => {
  if (!ai || isQuotaExceeded) return getDefaultCommentary(action);

  const prompt = `
    You are a savage Indian Aunty / Street Commentator watching a street fight.
    Context: An Aunty throwing chappals at "Loafers" and "Badmash" boys.
    Current Score: ${score}.
    Event: ${action}.
    
    Generate a SHORT (max 5 words) funny commentary using Hindi/Indian English Slang.
    
    Vocabulary (Mix these):
    Bhak, Nikal, Chomu, Dhakkan, Kalti Maar, Khopdi Tod, Bhaag, Arey Beta, Oye Hero, System Hang, Jalwa Hai, Chapri, Nalla, Bokhla Gaya.
    
    Examples:
    - "Chal hatt Nalle!"
    - "Oye Chapri, nikal pehli fursat me!"
    - "Khopdi tod saale ka!"
    - "Arey Beta, masti nahi!"
    - "System Hang kar diya!"
    - "Bhak Bhootni ke!"
    
    Strictly output only the text string. No emojis.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        thinkingConfig: { thinkingBudget: 0 }
      }
    });
    return response.text || getDefaultCommentary(action);
  } catch (error: any) {
    const isRateLimit = 
      error?.status === 429 || 
      error?.code === 429 || 
      error?.status === 'RESOURCE_EXHAUSTED' || 
      (error?.message && (error.message.includes('429') || error.message.includes('Quota')));

    if (isRateLimit) {
      if (!isQuotaExceeded) {
         console.warn("Gemini API Quota Exceeded. Switching to offline mode.");
      }
      isQuotaExceeded = true;
      return getDefaultCommentary(action);
    }
    
    console.error("Gemini Error:", error);
    return getDefaultCommentary(action);
  }
};

const getDefaultCommentary = (action: 'hit' | 'miss' | 'gameover' | 'start' | 'combo' | 'boss'): string => {
  switch (action) {
    case 'hit': return ["Chal Hatt!", "Nikal Lawde!", "Phatt se Headshot!", "Chomu kahin ka!", "Bhaag yaha se!"][Math.floor(Math.random() * 5)];
    case 'miss': return ["Kya gunda banega re?", "Dhakkan hai kya?", "Arey anadi!", "Nalla aim!"][Math.floor(Math.random() * 4)];
    case 'combo': return ["SYSTEM HANG!", "JALWA HAI!", "KHOPDI TOD!", "TABAHI!"][Math.floor(Math.random() * 4)];
    case 'gameover': return "Tumse na ho payega beta.";
    case 'start': return "Aaja bhide, chappal taiyaar hai.";
    case 'boss': return "AB AYAA OONT PAHAAD NEECHE!";
    default: return "";
  }
};
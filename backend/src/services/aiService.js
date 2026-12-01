const UZ_HINTS = [
  "salom", "qalay", "qanday", "nima", "kim", "qayerda", "qachon", "nega",
  "uchun", "bilan", "haqida", "menga", "kerak", "mumkin", "tushuntir",
  "tarjima", "misol", "yordam", "so'z", "lug'at", "rahmat", "yaxshi",
  "o'zbek", "ingliz", "hisobla", "nechta", "qancha", "bormi", "ber", "yoz",
  "ayt", "qil", "bo'ladi", "emas", "ning", "yana", "batafsil", "qisqacha"
];

function detectLanguage(text = "", history = []) {
  const lower = text.toLowerCase();
  if (/[\u0400-\u04FF]/.test(text)) return "ru";
  if (/[og]['‘’`]|sh|ch/i.test(lower) && UZ_HINTS.some((w) => lower.includes(w))) return "uz";
  const uzHits = UZ_HINTS.filter((w) => new RegExp(`\\b${w.replace("'", "['‘’]?")}`, "i").test(lower)).length;
  if (uzHits >= 1) return "uz";
  const enHints = /\b(what|how|why|who|when|where|explain|translate|calculate|the|is|are|of|from|to|more|example)\b/i;
  if (enHints.test(lower)) return "en";
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].role === "user") {
      const prevLower = history[i].content.toLowerCase();
      if (UZ_HINTS.some((w) => prevLower.includes(w))) return "uz";
      if (/[\u0400-\u04FF]/.test(history[i].content)) return "ru";
      break;
    }
  }
  return "en";
}

function normalizeText(text = "") {
  return text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/g, " ").trim();
}

function isTooSimilarToHistory(candidate, history = []) {
  const normCandidate = normalizeText(candidate);
  if (!normCandidate) return true;

  const recentAssistant = history
    .filter((m) => m.role === "assistant")
    .slice(-5)
    .map((m) => normalizeText(m.content));

  for (const prev of recentAssistant) {
    if (!prev) continue;
    if (prev === normCandidate) return true;
    const prevWords = new Set(prev.split(" "));
    const candWords = normCandidate.split(" ");
    const overlap = candWords.filter((w) => prevWords.has(w)).length;
    if (candWords.length > 6 && overlap / candWords.length > 0.86) return true;
  }
  return false;
}

function isUsableAiText(text) {
  if (typeof text !== "string") return false;
  const trimmed = text.trim();
  if (trimmed.length < 3) return false;
  const lower = trimmed.toLowerCase();
  const blockedPatterns = [
    "<!doctype", "<html", "429 too many", "rate limit", "queue full",
    "bad gateway", "service unavailable", "cloudflare", "invalid api key",
    "insufficient_quota", "pollinations.ai sponsor"
  ];
  return !blockedPatterns.some((p) => lower.includes(p));
}

function buildSystemPrompt({ user, userWords = [] }) {
  const vocabSample = userWords.slice(0, 15).map((w) => `${w.term} (${w.translation})`).join(", ");
  return [
    "You are an intelligent, helpful, friendly AI assistant inside a web application with JWT/Google Auth, personal Vocabulary learning, and AI Chat.",
    user?.name ? `The user's name is ${user.name}.` : "",
    vocabSample
      ? `The user currently has ${userWords.length} vocabulary words saved, including: ${vocabSample}. Reference them when relevant (for study, examples, or quizzes), and answer any general topic freely.`
      : "",
    "Rules:",
    "1. Answer ANY question the user asks (science, coding, math, history, languages, daily life, advice, writing, etc.) clearly and accurately.",
    "2. Reply in the same language as the user's message (Uzbek, English, Russian, etc.).",
    "3. Never repeat the same generic answer. Build naturally on the conversation history and vary examples and phrasing.",
    "4. Use clear markdown formatting (lists, bold key terms, fenced code blocks for code)."
  ].filter(Boolean).join("\n");
}

// --- LAYER 1: Official Configured LLM Providers ---
async function callGemini({ apiKey, systemPrompt, history, message }) {
  const models = ["gemini-2.5-flash", "gemini-2.0-flash"];
  const contents = [
    ...history.slice(-12).map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }]
    })),
    { role: "user", parts: [{ text: message }] }
  ];

  for (const model of models) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents,
            generationConfig: { temperature: 0.75, maxOutputTokens: 1400 }
          }),
          signal: AbortSignal.timeout(15000)
        }
      );
      if (!res.ok) continue;
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join("\n")?.trim();
      if (isUsableAiText(text)) return { text, source: `gemini:${model}` };
    } catch {
      // Try next model
    }
  }
  return null;
}

async function callOpenAICompatible({ url, apiKey, model, systemPrompt, history, message, extraHeaders = {}, sourceName }) {
  try {
    const messages = [
      { role: "system", content: systemPrompt },
      ...history.slice(-12).map((m) => ({ role: m.role, content: m.content })),
      { role: "user", content: message }
    ];

    const headers = {
      "Content-Type": "application/json",
      ...extraHeaders
    };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.75
      }),
      signal: AbortSignal.timeout(15000)
    });

    if (!res.ok) return null;
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content?.trim();
    if (isUsableAiText(text)) return { text, source: sourceName };
  } catch {
    return null;
  }
  return null;
}

// --- LAYER 2: Keyless Public AI Gateway ---
async function callKeylessGateway({ systemPrompt, history, message }) {
  try {
    const seed = Math.floor(Math.random() * 1_000_000_000);
    const messages = [
      { role: "system", content: systemPrompt },
      ...history.slice(-10).map((m) => ({ role: m.role, content: m.content })),
      { role: "user", content: message }
    ];

    const res = await fetch("https://text.pollinations.ai/openai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "openai",
        messages,
        seed,
        private: true
      }),
      signal: AbortSignal.timeout(12000)
    });

    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") || "";
    let text = "";
    if (contentType.includes("application/json")) {
      const data = await res.json();
      text = data?.choices?.[0]?.message?.content?.trim() || "";
    } else {
      text = (await res.text()).trim();
    }

    if (isUsableAiText(text) && !isTooSimilarToHistory(text, history)) {
      return { text, source: "pollinations-ai" };
    }
  } catch {
    return null;
  }
  return null;
}

// --- LAYER 3A: Safe Recursive-Descent Math Parser (Zero eval) ---
function evaluateMathExpression(rawInput) {
  const normalized = rawInput
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .replace(/,/g, ".")
    .replace(/\s+/g, "");

  const tokens = [];
  let i = 0;
  while (i < normalized.length) {
    const ch = normalized[i];
    if (/[0-9.]/.test(ch)) {
      let numStr = "";
      while (i < normalized.length && /[0-9.]/.test(normalized[i])) {
        numStr += normalized[i++];
      }
      const num = Number(numStr);
      if (Number.isNaN(num)) return null;
      tokens.push({ type: "num", value: num });
    } else if (/[a-zA-Z]/.test(ch)) {
      let ident = "";
      while (i < normalized.length && /[a-zA-Z]/.test(normalized[i])) {
        ident += normalized[i++];
      }
      tokens.push({ type: "ident", value: ident.toLowerCase() });
    } else if ("+-*/%^()".includes(ch)) {
      tokens.push({ type: "op", value: ch });
      i++;
    } else {
      return null;
    }
  }

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseExpr() {
    let left = parseTerm();
    while (peek()?.type === "op" && (peek().value === "+" || peek().value === "-")) {
      const op = consume().value;
      const right = parseTerm();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  function parseTerm() {
    let left = parsePower();
    while (peek()?.type === "op" && ["*", "/", "%"].includes(peek().value)) {
      const op = consume().value;
      const right = parsePower();
      if (op === "*") left *= right;
      else if (op === "/") {
        if (right === 0) throw new Error("ZERO_DIV");
        left /= right;
      } else {
        left %= right;
      }
    }
    return left;
  }

  function parsePower() {
    let base = parseUnary();
    if (peek()?.type === "op" && peek().value === "^") {
      consume();
      const exp = parsePower();
      return Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary() {
    if (peek()?.type === "op" && (peek().value === "+" || peek().value === "-")) {
      const op = consume().value;
      const val = parseUnary();
      return op === "-" ? -val : val;
    }
    return parsePrimary();
  }

  function parsePrimary() {
    const tok = peek();
    if (!tok) throw new Error("SYNTAX");
    if (tok.type === "num") {
      consume();
      return tok.value;
    }
    if (tok.type === "op" && tok.value === "(") {
      consume();
      const val = parseExpr();
      if (peek()?.value !== ")") throw new Error("PAREN");
      consume();
      return val;
    }
    if (tok.type === "ident") {
      consume();
      if (tok.value === "pi") return Math.PI;
      if (tok.value === "e") return Math.E;
      if (peek()?.value !== "(") throw new Error("FUNC");
      consume();
      const arg = parseExpr();
      if (peek()?.value !== ")") throw new Error("PAREN");
      consume();
      const fns = {
        sqrt: Math.sqrt,
        abs: Math.abs,
        sin: Math.sin,
        cos: Math.cos,
        tan: Math.tan,
        log: Math.log10,
        ln: Math.log,
        round: Math.round,
        floor: Math.floor,
        ceil: Math.ceil
      };
      if (!fns[tok.value]) throw new Error("UNKNOWN_FN");
      return fns[tok.value](arg);
    }
    throw new Error("SYNTAX");
  }

  try {
    const result = parseExpr();
    if (pos !== tokens.length || !Number.isFinite(result)) return null;
    return result;
  } catch (err) {
    if (err.message === "ZERO_DIV") return "ZERO_DIV";
    return null;
  }
}

function tryMathAndUnits(message, lang) {
  const clean = message.trim();

  // Percentage: "15% of 240" or "240 ning 15%"
  const pctEn = clean.match(/^(\d+(?:[.,]\d+)?)\s*%\s*(?:of|from)\s*(\d+(?:[.,]\d+)?)$/i);
  const pctUz = clean.match(/^(\d+(?:[.,]\d+)?)\s*ning\s*(\d+(?:[.,]\d+)?)\s*%[iu]?$/i);
  if (pctEn || pctUz) {
    const pct = Number((pctEn ? pctEn[1] : pctUz[2]).replace(",", "."));
    const total = Number((pctEn ? pctEn[2] : pctUz[1]).replace(",", "."));
    const ans = Number(((pct / 100) * total).toFixed(6));
    return lang === "uz"
      ? `**Hisob-kitob:** ${total} ning **${pct}%** qismi = **${ans}**.\n\nFormula: \`(${total} × ${pct}) / 100 = ${ans}\``
      : `**Calculation:** **${pct}%** of ${total} = **${ans}**.\n\nFormula: \`(${total} × ${pct}) / 100 = ${ans}\``;
  }

  // Unit conversions
  const unitMatch = clean.match(/^(-?\d+(?:[.,]\d+)?)\s*(km|miles?|mi|kg|lbs?|lb|c|f|m|ft|gb|mb)\s+(?:to|in|ga)\s+(km|miles?|mi|kg|lbs?|lb|c|f|m|ft|gb|mb)$/i);
  if (unitMatch) {
    const val = Number(unitMatch[1].replace(",", "."));
    const from = unitMatch[2].toLowerCase().replace(/s$/, "");
    const to = unitMatch[3].toLowerCase().replace(/s$/, "");
    const norm = { mile: "mi", lb: "lb" };
    const f = norm[from] || from;
    const t = norm[to] || to;
    const pairs = {
      "km->mi": val * 0.621371,
      "mi->km": val / 0.621371,
      "kg->lb": val * 2.20462,
      "lb->kg": val / 2.20462,
      "c->f": (val * 9) / 5 + 32,
      "f->c": ((val - 32) * 5) / 9,
      "m->ft": val * 3.28084,
      "ft->m": val / 3.28084,
      "gb->mb": val * 1024,
      "mb->gb": val / 1024
    };
    const out = pairs[`${f}->${t}`];
    if (out !== undefined) {
      const rounded = Number(out.toFixed(4));
      return `**${val} ${from.toUpperCase()}** = **${rounded} ${to.toUpperCase()}**`;
    }
  }

  // Pure expression extraction
  const exprCandidate = clean
    .replace(/^(?:hisobla|calculate|what is|nechchi|necha|javobi|=)\s*:?\s*/i, "")
    .replace(/\?+$/, "")
    .trim();

  if (/[0-9]/.test(exprCandidate) && /[+\-*/%^()]|sqrt|sin|cos|tan|log|ln/i.test(exprCandidate)) {
    const res = evaluateMathExpression(exprCandidate);
    if (res === "ZERO_DIV") {
      return lang === "uz"
        ? "Matematik qoidaga ko'ra **0 ga bo'lish mumkin emas**."
        : "Division by zero is undefined in mathematics.";
    }
    if (typeof res === "number") {
      const formatted = Number.isInteger(res) ? res : Number(res.toFixed(6));
      return lang === "uz"
        ? `**Natija:** \`${exprCandidate}\` = **${formatted}**`
        : `**Result:** \`${exprCandidate}\` = **${formatted}**`;
    }
  }
  return null;
}

// --- LAYER 3B: Translation & Dictionary ---
async function translateText(text, sourceLang, targetLang) {
  try {
    const res = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.slice(0, 450))}&langpair=${sourceLang}|${targetLang}`,
      { signal: AbortSignal.timeout(4500) }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const translated = data?.responseData?.translatedText;
    if (translated && !translated.includes("MYMEMORY WARNING")) return translated;
  } catch {
    return null;
  }
  return null;
}

async function lookupEnglishDictionary(word) {
  try {
    const res = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`,
      { signal: AbortSignal.timeout(4000) }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const entry = Array.isArray(data) ? data[0] : null;
    if (!entry) return null;
    const phonetic = entry.phonetic || entry.phonetics?.find((p) => p.text)?.text || "";
    const meanings = (entry.meanings || []).slice(0, 2).map((m) => {
      const def = m.definitions?.[0];
      return {
        partOfSpeech: m.partOfSpeech,
        definition: def?.definition || "",
        example: def?.example || "",
        synonyms: (m.synonyms || []).slice(0, 4)
      };
    });
    return { word: entry.word, phonetic, meanings };
  } catch {
    return null;
  }
}

async function tryTranslationOrDictionary(message, lang) {
  const trimmed = message.trim();

  // Pattern: "... tarjima qil" or "translate ..."
  const uzTransMatch = trimmed.match(/^(?:["“']?)(.+?)(?:["”']?)\s+(?:so'zini|gapini|matnini|ni)?\s*(inglizchaga|o'zbekchaga|ruschaga|ingliz tiliga|o'zbek tiliga|rus tiliga)?\s*tarjima\s*qil/i);
  const enTransMatch = trimmed.match(/^translate\s+(?:["“']?)(.+?)(?:["”']?)\s+(?:to|into)\s+(uzbek|english|russian)/i);
  const whatMeansMatch = trimmed.match(/^(?:["“']?)([a-zA-Z\- ]{2,35})(?:["”']?)\s+(?:nima degani|ma'nosi nima|tarjimasi nima|means|definition)\??$/i);

  if (uzTransMatch || enTransMatch) {
    const phrase = (uzTransMatch ? uzTransMatch[1] : enTransMatch[1]).trim();
    const targetRaw = (uzTransMatch ? uzTransMatch[2] || "uzbek" : enTransMatch[2]).toLowerCase();
    const target = targetRaw.includes("ingliz") || targetRaw.includes("english")
      ? "en"
      : targetRaw.includes("rus") || targetRaw.includes("russian")
        ? "ru"
        : "uz";
    const source = /[\u0400-\u04FF]/.test(phrase) ? "ru" : target === "en" ? "uz" : "en";
    const translated = await translateText(phrase, source, target);
    if (translated) {
      return `**Tarjima (${source.toUpperCase()} → ${target.toUpperCase()}):**\n\n> **Asl matn:** ${phrase}\n> **Tarjima:** ${translated}`;
    }
  }

  if (whatMeansMatch) {
    const word = whatMeansMatch[1].trim();
    const [dict, uzTrans] = await Promise.all([
      lookupEnglishDictionary(word),
      translateText(word, "en", "uz")
    ]);
    if (dict || uzTrans) {
      const parts = [`### "${word}" haqida`];
      if (uzTrans) parts.push(`**O'zbekcha tarjimasi:** ${uzTrans}`);
      if (dict?.phonetic) parts.push(`**Talaffuzi:** \`${dict.phonetic}\``);
      for (const m of dict?.meanings || []) {
        parts.push(`- **${m.partOfSpeech}**: ${m.definition}${m.example ? `\n  *Misol:* "${m.example}"` : ""}`);
        if (m.synonyms?.length) parts.push(`  *Sinonimlar:* ${m.synonyms.join(", ")}`);
      }
      return parts.join("\n\n");
    }
  }

  return null;
}

// --- LAYER 3C: User Vocabulary Tutor ---
function tryVocabularyAssistant(message, userWords = [], lang) {
  const lower = message.toLowerCase();
  const asksVocab = /(lug'at|lugat|so'zlarim|sozlarim|vocabulary|my words|flashcard|test tuz|quiz)/i.test(lower);
  if (!asksVocab) return null;

  if (!userWords.length) {
    return lang === "uz"
      ? "Hozircha shaxsiy lug'atingizda saqlangan so'zlar yo'q. **Lug'at (Vocabulary)** bo'limiga o'tib, **\"Boshlang'ich so'zlarni yuklash\"** tugmasini bosing yoki yangi so'z qo'shing — shundan so'ng men sizga shaxsiy test va misollar tuzib beraman!"
      : "You don't have saved vocabulary words yet. Open the **Vocabulary** tab and add words or load the starter pack, and I can quiz you or generate custom examples!";
  }

  if (/(test|quiz|savol|sinab)/i.test(lower)) {
    const sample = [...userWords].sort(() => Math.random() - 0.5).slice(0, 4);
    const lines = sample.map((w, idx) => `${idx + 1}. **${w.term}** — bu so'zning o'zbekcha ma'nosi nima? *(Maslahat: ${w.category || "General"} bo'limi)*`);
    return `### Shaxsiy Vocabulary Mini-Test\n\nSizning lug'atingizdagi so'zlardan tasodifiy savollar:\n\n${lines.join("\n")}\n\nJavoblaringizni yozing, men tekshirib beraman!`;
  }

  const mastered = userWords.filter((w) => w.mastered).length;
  const recent = userWords.slice(0, 5).map((w) => `- **${w.term}** — ${w.translation}${w.example ? ` (*"${w.example}"*)` : ""}`).join("\n");
  return `### Shaxsiy lug'atingiz holati\n\n- Jami so'zlar: **${userWords.length}**\n- O'zlashtirilgan: **${mastered}**\n- O'rganilmoqda: **${userWords.length - mastered}**\n\n**Oxirgi so'zlaringiz:**\n${recent}`;
}

// --- LAYER 3D: Programming & Tech Helper ---
function tryTechKnowledge(message, lang) {
  const lower = message.toLowerCase();
  const topics = [
    {
      match: /\b(jwt|json web token|access token|refresh token)\b/i,
      uz: `### JWT (JSON Web Token) qanday ishlaydi?\n\nJWT — foydalanuvchi autentifikatsiyasi uchun ishlatiladigan ixcham va raqamli imzolangan token (3 qismdan iborat: \`Header.Payload.Signature\`).\n\n1. **Login:** Server foydalanuvchini tekshirib, qisqa muddatli **Access Token** (masalan, 15 daqiqa) va uzoq muddatli **Refresh Token** (HttpOnly cookie'da) beradi.\n2. **So'rovlar:** Frontend har bir himoyalangan so'rovda \`Authorization: Bearer <accessToken>\` sarlavhasini yuboradi.\n3. **Yangilash:** Access token muddati tugasa, \`/api/auth/refresh\` orqali yangi token olinadi.`,
      en: `### How JWT Works\n\nA JWT consists of \`Header.Payload.Signature\` signed with a server secret.\n\n1. **Login** issues a short-lived **Access Token** and an **HttpOnly Refresh Token**.\n2. **Protected requests** send \`Authorization: Bearer <token>\`.\n3. **Refresh** rotates tokens securely when the access token expires.`
    },
    {
      match: /\b(react|usestate|useeffect|component|jsx)\b/i,
      uz: `### React asoslari bo'yicha qisqa qo'llanma\n\nReact — komponentlarga asoslangan UI kutubxonasi.\n\n\`\`\`jsx\nimport { useState, useEffect } from "react";\n\nfunction Counter() {\n  const [count, setCount] = useState(0);\n\n  useEffect(() => {\n    document.title = \`Hisob: \${count}\`;\n  }, [count]);\n\n  return <button onClick={() => setCount(c => c + 1)}>Bosildi: {count}</button>;\n}\n\`\`\`\n\nAniqroq qaysi React mavzusi (hooks, routing, state, API bilan ishlash) kerak bo'lsa, yozing!`,
      en: `### React Quick Guide\n\nReact builds UIs from reusable components using hooks like \`useState\` and \`useEffect\`.\n\n\`\`\`jsx\nimport { useState } from "react";\n\nexport function Counter() {\n  const [count, setCount] = useState(0);\n  return <button onClick={() => setCount((c) => c + 1)}>Count: {count}</button>;\n}\n\`\`\``
    },
    {
      match: /\b(mongodb|mongoose|database|nosql)\b/i,
      uz: `### MongoDB va Mongoose\n\nMongoDB ma'lumotlarni JSON'ga o'xshash BSON hujjatlarda saqlaydi, Mongoose esa Node.js'da sxema (Schema) va validatsiya beradi:\n\n\`\`\`js\nconst wordSchema = new mongoose.Schema({\n  term: { type: String, required: true },\n  translation: { type: String, required: true }\n}, { timestamps: true });\n\`\`\`\n\nQuery qilish uchun \`Model.find({ user: userId }).sort({ createdAt: -1 })\` ishlatiladi.`,
      en: `### MongoDB & Mongoose\n\nMongoDB stores flexible JSON-like documents, and Mongoose adds schemas, validation, and clean query helpers in Node.js.`
    },
    {
      match: /\b(render|netlify|deploy|github)\b/i,
      uz: `### Loyihani GitHub, Render va Netlify'ga ulash\n\n1. **GitHub:** Kodni \`git push origin main\` orqali repozitoriyga yuklang (\`.env\` fayllari \`.gitignore\` sabab yuklanmaydi).\n2. **Render (Backend):** Web Service yarating, Root Directory = \`backend\`, Build = \`npm install\`, Start = \`npm start\`, va \`MONGO_URI\`, \`ACCESS_SECRET\`, \`REFRESH_SECRET\`, \`GOOGLE_CLIENT_ID\`, \`CLIENT_URL\` env o'zgaruvchilarini kiriting.\n3. **Netlify (Frontend):** Repozitoriyani ulang, Base = \`frontend\`, Build = \`npm run build\`, Publish = \`dist\`, va \`VITE_API_URL\` ga Render URL'ini yozing.\n4. **Google Cloud:** Netlify URL'ini *Authorized JavaScript origins* ro'yxatiga qo'shing.`,
      en: `### Deploying to GitHub, Render & Netlify\n\n1. Push code to **GitHub** (keep \`.env\` ignored).\n2. Deploy \`backend/\` on **Render** with \`MONGO_URI\`, JWT secrets, \`GOOGLE_CLIENT_ID\`, and \`CLIENT_URL\`.\n3. Deploy \`frontend/\` on **Netlify** with \`VITE_API_URL\` pointing to Render and \`VITE_GOOGLE_CLIENT_ID\`.\n4. Add your Netlify domain to Google Cloud OAuth Authorized JavaScript origins.`
    }
  ];

  // Only trigger static tech guide if the prompt is actually asking "how/what/explain" rather than debugging a specific custom code snippet
  const isConceptQuestion = /(nima|qanday|tushuntir|haqida|what is|how does|explain|misol|ulash|deploy)/i.test(lower);
  if (!isConceptQuestion) return null;

  for (const t of topics) {
    if (t.match.test(lower)) {
      return lang === "uz" ? t.uz : t.en;
    }
  }
  return null;
}

// --- LAYER 3E: Live Multi-Language Wikipedia + DuckDuckGo Search ---
function extractSearchTopic(message) {
  return message
    .replace(/[?!.,;:()"]/g, " ")
    .replace(/\b(nima|kim|qayerda|qachon|qanday|nega|haqida|menga|aytib ber|tushuntirib ber|tushuntir|gapirib ber|bilasanmi|bo'lgan|degani|what is|who is|who was|tell me about|explain|where is|when was|how does|define|что такое|кто такой|расскажи про)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function searchWikipedia(wikiLang, query) {
  try {
    const searchRes = await fetch(
      `https://${wikiLang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=2&format=json&origin=*`,
      { signal: AbortSignal.timeout(4500) }
    );
    if (!searchRes.ok) return null;
    const searchData = await searchRes.json();
    const first = searchData?.query?.search?.[0];
    if (!first?.title) return null;

    const extractRes = await fetch(
      `https://${wikiLang}.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=true&explaintext=true&titles=${encodeURIComponent(first.title)}&format=json&origin=*`,
      { signal: AbortSignal.timeout(4500) }
    );
    if (!extractRes.ok) return null;
    const extractData = await extractRes.json();
    const pages = extractData?.query?.pages || {};
    const page = Object.values(pages)[0];
    const extract = page?.extract?.trim();
    if (!extract || extract.length < 40) return null;

    return {
      lang: wikiLang,
      title: page.title || first.title,
      extract: extract.slice(0, 1200)
    };
  } catch {
    return null;
  }
}

async function searchDuckDuckGo(query) {
  try {
    const res = await fetch(
      `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`,
      { signal: AbortSignal.timeout(4000) }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const abstract = data?.AbstractText?.trim();
    if (abstract && abstract.length > 30) {
      return { heading: data.Heading || query, text: abstract };
    }
    return null;
  } catch {
    return null;
  }
}

async function tryLiveKnowledgeSearch(message, lang) {
  const topic = extractSearchTopic(message) || message.trim();
  if (topic.length < 2) return null;

  const wikiOrder = lang === "uz" ? ["uz", "en"] : lang === "ru" ? ["ru", "en"] : ["en", "uz"];

  const [primaryWiki, ddg] = await Promise.all([
    searchWikipedia(wikiOrder[0], topic),
    searchDuckDuckGo(topic)
  ]);

  let wiki = primaryWiki;
  if (!wiki) {
    wiki = await searchWikipedia(wikiOrder[1], topic);
  }

  if (wiki) {
    let summary = wiki.extract;
    if (lang === "uz" && wiki.lang !== "uz") {
      const translated = await translateText(summary.slice(0, 480), wiki.lang, "uz");
      if (translated) {
        summary = `${translated}\n\n*(Asl manba — ${wiki.title})*`;
      }
    }
    return `### ${wiki.title}\n\n${summary}`;
  }

  if (ddg) {
    let text = ddg.text;
    if (lang === "uz") {
      const translated = await translateText(text.slice(0, 480), "en", "uz");
      if (translated) text = translated;
    }
    return `### ${ddg.heading}\n\n${text}`;
  }

  return null;
}

// --- LAYER 3F: Follow-ups, Conversation & Anti-Repeat Synthesizer ---
function getPreviousTopic(history = []) {
  for (let i = history.length - 1; i >= 0; i--) {
    const m = history[i];
    if (m.role === "user" && m.content.trim().length > 6) {
      return extractSearchTopic(m.content) || m.content.trim();
    }
  }
  return "";
}

async function synthesizeDynamicFallback({ message, history, lang, user }) {
  const lower = message.toLowerCase().trim();
  const userName = user?.name ? `, ${user.name.split(" ")[0]}` : "";

  // Greeting
  if (/^(salom|assalom|hi|hello|hey|privet|привет|qalay|qalaysiz)/i.test(lower)) {
    const greetingsUz = [
      `Salom${userName}! Men sizning AI yordamchingizman. Istalgan mavzuda savol berishingiz mumkin: fan, dasturlash, matematika, tarjima, ingliz tili yoki kundalik masalalar. Bugun nimadan boshlaymiz?`,
      `Assalomu alaykum${userName}! Savolingizni yozing — tushuntirish, misol tuzish, hisob-kitob yoki lug'at bo'yicha mashq qilishda yordam berishga tayyorman.`
    ];
    const greetingsEn = [
      `Hello${userName}! Ask me anything — coding, math, translations, vocabulary practice, or general knowledge.`,
      `Hi${userName}! Ready to help with any question or task you have today.`
    ];
    const pool = lang === "uz" ? greetingsUz : greetingsEn;
    return pool.find((g) => !isTooSimilarToHistory(g, history)) || pool[0];
  }

  // Gratitude / Closing
  if (/^(rahmat|raxmat|thanks|thank you|spasibo|спасибо)/i.test(lower)) {
    const replies = lang === "uz"
      ? [
          "Arzimaydi! Yana boshqa savolingiz bo'lsa bemalol yozing.",
          "Doim xizmatdaman! Xohlasangiz yangi mavzu yoki lug'at mashqiga o'tamiz."
        ]
      : [
          "You're welcome! Feel free to ask another question anytime.",
          "Glad to help! Let me know what you'd like to explore next."
        ];
    return replies.find((r) => !isTooSimilarToHistory(r, history)) || replies[0];
  }

  // Follow-up triggers ("yana", "batafsil", "misol ber", "qisqacha")
  const isFollowUp = /^(yana|batafsil|batafsilroq|misol|misol ber|qisqacha|nega|qanday|more|explain more|example|why|how)\??$/i.test(lower);
  const prevTopic = getPreviousTopic(history);

  if (isFollowUp && prevTopic) {
    const deeper = await tryLiveKnowledgeSearch(`${prevTopic} details examples`, lang);
    if (deeper && !isTooSimilarToHistory(deeper, history)) {
      return deeper;
    }
    return lang === "uz"
      ? `**"${prevTopic}"** mavzusini davom ettiramiz:\n\n1. **Amaliy qo'llanishi:** Bu tushunchani real misollar va bosqichma-bosqich qadamlar bilan ko'rib chiqish mumkin.\n2. **Keyingi qadam:** Aniq qaysi jihati bo'yicha (ta'rifi, amaliy misol, kod yoki test) chuqurroq javob kerakligini yozsangiz, aynan o'sha qismni yoritib beraman.`
      : `Continuing on **"${prevTopic}"**:\n\nTell me which angle you want next — a practical example, step-by-step breakdown, or code/exercise.`;
  }

  // Structured helpful analysis when external APIs are offline/unavailable
  const keywords = extractSearchTopic(message) || message;
  const variantsUz = [
    `### "${keywords}" bo'yicha tahlil\n\nSavolingizni ko'rib chiqdim. Bu mavzuni quyidagi uch asosiy jihatdan tushunish eng samarali:\n\n1. **Asosiy mohiyat:** "${keywords}" mavzusida eng muhimi — aniq maqsad va kontekstni belgilab olish.\n2. **Amaliy yondashuv:** Kichik qadamlarga bo'lib sinab ko'rish va natijani tekshirish.\n3. **Qo'shimcha yordam:** Agar aynan qaysi yo'nalish (nazariya, misol, kod, tarjima yoki hisob-kitob) kerakligini aniqlashtirsangiz, darhol aniqroq yechim tayyorlab beraman.`,
    `### "${keywords}" haqida qisqa yo'nalish\n\nBu savolga turlicha yondashish mumkin:\n- **Tezkor yechim:** Mavzuning eng asosiy qismini ajratib olib, amalda sinash.\n- **Chuqurroq tahlil:** Sabab-oqibat zanjirini va real misollarni ko'rib chiqish.\n\nQaysi yo'nalishda davom etishimizni yozing, sizga mos javob beraman!`
  ];
  const variantsEn = [
    `### Exploring "${keywords}"\n\nHere is a structured way to approach your question:\n1. **Core idea:** Clarify the main goal or concept behind "${keywords}".\n2. **Practical step:** Break it down into concrete examples or smaller parts.\n\nIf you'd like code, a calculation, a translation, or a deeper explanation on a specific part, just let me know!`,
    `### Notes on "${keywords}"\n\nWe can tackle this from a practical angle (examples and steps) or a conceptual angle (definitions and principles). Tell me which direction helps you most!`
  ];

  const pool = lang === "uz" ? variantsUz : variantsEn;
  return pool.find((v) => !isTooSimilarToHistory(v, history)) || `${pool[0]}\n\n*(Savol: ${message.slice(0, 80)})*`;
}

export async function generateAiReply({ message, history = [], user, userWords = [], customApiKey = "" }) {
  const lang = detectLanguage(message, history);
  const systemPrompt = buildSystemPrompt({ user, userWords });

  // 1. Official configured API keys (or user-provided optional Gemini/OpenAI key)
  const geminiKey = process.env.GEMINI_API_KEY || (customApiKey?.startsWith("AIza") ? customApiKey : "");
  if (geminiKey) {
    const res = await callGemini({ apiKey: geminiKey, systemPrompt, history, message });
    if (res && !isTooSimilarToHistory(res.text, history)) return res;
  }

  if (process.env.GROQ_API_KEY) {
    const res = await callOpenAICompatible({
      url: "https://api.groq.com/openai/v1/chat/completions",
      apiKey: process.env.GROQ_API_KEY,
      model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
      systemPrompt,
      history,
      message,
      sourceName: "groq"
    });
    if (res && !isTooSimilarToHistory(res.text, history)) return res;
  }

  const openaiKey = process.env.OPENAI_API_KEY || (customApiKey?.startsWith("sk-") && !customApiKey.startsWith("sk-or-") ? customApiKey : "");
  if (openaiKey) {
    const res = await callOpenAICompatible({
      url: process.env.AI_BASE_URL || "https://api.openai.com/v1/chat/completions",
      apiKey: openaiKey,
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      systemPrompt,
      history,
      message,
      sourceName: "openai"
    });
    if (res && !isTooSimilarToHistory(res.text, history)) return res;
  }

  const openrouterKey = process.env.OPENROUTER_API_KEY || (customApiKey?.startsWith("sk-or-") ? customApiKey : "");
  if (openrouterKey) {
    const res = await callOpenAICompatible({
      url: "https://openrouter.ai/api/v1/chat/completions",
      apiKey: openrouterKey,
      model: process.env.OPENROUTER_MODEL || "meta-llama/llama-3.3-70b-instruct:free",
      systemPrompt,
      history,
      message,
      sourceName: "openrouter"
    });
    if (res && !isTooSimilarToHistory(res.text, history)) return res;
  }

  // 2. Deterministic precision tools first for math / personal vocabulary
  const mathReply = tryMathAndUnits(message, lang);
  if (mathReply && !isTooSimilarToHistory(mathReply, history)) {
    return { text: mathReply, source: "math-engine" };
  }

  const vocabReply = tryVocabularyAssistant(message, userWords, lang);
  if (vocabReply && !isTooSimilarToHistory(vocabReply, history)) {
    return { text: vocabReply, source: "vocab-tutor" };
  }

  // 3. Keyless public AI gateway (answers open-ended general questions)
  const gatewayReply = await callKeylessGateway({ systemPrompt, history, message });
  if (gatewayReply) {
    return gatewayReply;
  }

  // 4. Dictionary & Translation live APIs
  const transReply = await tryTranslationOrDictionary(message, lang);
  if (transReply && !isTooSimilarToHistory(transReply, history)) {
    return { text: transReply, source: "dictionary-translator" };
  }

  // 5. Tech knowledge
  const techReply = tryTechKnowledge(message, lang);
  if (techReply && !isTooSimilarToHistory(techReply, history)) {
    return { text: techReply, source: "tech-guide" };
  }

  // 6. Live Multi-Language Wikipedia & DuckDuckGo Search
  const wikiReply = await tryLiveKnowledgeSearch(message, lang);
  if (wikiReply && !isTooSimilarToHistory(wikiReply, history)) {
    return { text: wikiReply, source: "knowledge-search" };
  }

  // 7. Guaranteed non-repeating conversational fallback
  const fallback = await synthesizeDynamicFallback({ message, history, lang, user });
  return { text: fallback, source: "smart-assistant" };
}

export function getAiCapabilities() {
  const configured = [];
  if (process.env.GEMINI_API_KEY) configured.push("Gemini");
  if (process.env.GROQ_API_KEY) configured.push("Groq");
  if (process.env.OPENAI_API_KEY) configured.push("OpenAI");
  if (process.env.OPENROUTER_API_KEY) configured.push("OpenRouter");
  return {
    configuredProviders: configured,
    fallbackEnabled: true,
    mode: configured.length ? `Pro (${configured.join(", ")})` : "Hybrid Multi-Engine (Free AI + Live Knowledge + Math + Translator)"
  };
}

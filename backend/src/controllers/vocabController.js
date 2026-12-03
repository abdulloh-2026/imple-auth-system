import Word from "../models/Word.js";

const LANGUAGE_WORDS = {
  uz: [
    { term: "salom", translation: "Привет / Hello", phonetic: "[saˈlom]", partOfSpeech: "interjection", example: "Salom, qandaysiz?", category: "Daily" },
    { term: "rahmat", translation: "Спасибо / Thank you", phonetic: "[ˈraxmat]", partOfSpeech: "noun", example: "Rahmat, siz juda mehribon ekansiz.", category: "Daily" },
    { term: "kitob", translation: "Книга / Book", phonetic: "[kiˈtɔb]", partOfSpeech: "noun", example: "Bu kitob juda qiziq.", category: "Daily" },
    { term: "uy", translation: "Дом / House", phonetic: "[uːj]", partOfSpeech: "noun", example: "Men uyda o'tiryapman.", category: "Daily" },
    { term: "ish", translation: "Работа / Work", phonetic: "[ɪʃ]", partOfSpeech: "noun", example: "Bugun ko'p ish bor.", category: "Daily" },
    { term: "do'st", translation: "Друг / Friend", phonetic: "[dɵst]", partOfSpeech: "noun", example: "U mening eng yaqin do'stim.", category: "Daily" },
    { term: "o'qimoq", translation: "Читать / To read", phonetic: "[ɵʔiˈmɔq]", partOfSpeech: "verb", example: "Men har kuni kitob o'qiyman.", category: "Daily" },
    { term: "yozmoq", translation: "Писать / To write", phonetic: "[jɔzˈmɔq]", partOfSpeech: "verb", example: "Sizga xat yozmoqchiman.", category: "Daily" },
    { term: "oqimoq", translation: "Учиться / To study", phonetic: "[ɔʔiˈmɔq]", partOfSpeech: "verb", example: "Bolalar maktabda o'qiydi.", category: "Daily" },
    { term: "suyak", translation: "Кость / Bone", phonetic: "[suˈjak]", partOfSpeech: "noun", example: "Bu suyak juda kattalik.", category: "Body" }
  ],
  ru: [
    { term: "привет", translation: "Salom / Hello", phonetic: "[prʲɪˈvʲet]", partOfSpeech: "interjection", example: "Привет, как дела?", category: "Daily" },
    { term: "спасибо", translation: "Rahmat / Thank you", phonetic: "[spɐˈsʲibə]", partOfSpeech: "noun", example: "Спасибо за помощь!", category: "Daily" },
    { term: "книга", translation: "Kitob / Book", phonetic: "[ˈknʲiɡə]", partOfSpeech: "noun", example: "Эта книга очень интересная.", category: "Daily" },
    { term: "дом", translation: "Uy / House", phonetic: "[dom]", partOfSpeech: "noun", example: "Я дома сейчас.", category: "Daily" },
    { term: "работа", translation: "Ish / Work", phonetic: "[rɐˈbotə]", partOfSpeech: "noun", example: "У меня сегодня много работы.", category: "Daily" },
    { term: "друг", translation: "Do'st / Friend", phonetic: "[druk]", partOfSpeech: "noun", example: "Он мой лучший друг.", category: "Daily" },
    { term: "читать", translation: "O'qimoq / To read", phonetic: "[ˈtɕitətʲ]", partOfSpeech: "verb", example: "Я читаю книгу каждый день.", category: "Daily" },
    { term: "писать", translation: "Yozmoq / To write", phonetic: "[pʲɪˈsatʲ]", partOfSpeech: "verb", example: "Я хочу написать тебе письмо.", category: "Daily" },
    { term: "учиться", translation: "O'qimoq (o'rganmoq) / To study", phonetic: "[ʊˈtɕit͡sə]", partOfSpeech: "verb", example: "Дети учатся в школе.", category: "Daily" },
    { term: "кость", translation: "Suyak / Bone", phonetic: "[kosʲtʲ]", partOfSpeech: "noun", example: "Эта кость очень большая.", category: "Body" }
  ],
  en: [
    { term: "hello", translation: "Salom / Привет", phonetic: "/həˈləʊ/", partOfSpeech: "interjection", example: "Hello, how are you?", category: "Daily" },
    { term: "thank you", translation: "Rahmat / Спасибо", phonetic: "/θæŋk juː/", partOfSpeech: "phrase", example: "Thank you for your help!", category: "Daily" },
    { term: "book", translation: "Kitob / Книга", phonetic: "/bʊk/", partOfSpeech: "noun", example: "This book is very interesting.", category: "Daily" },
    { term: "house", translation: "Uy / Дом", phonetic: "/haʊs/", partOfSpeech: "noun", example: "I am at home right now.", category: "Daily" },
    { term: "work", translation: "Ish / Работа", phonetic: "/wɜːrk/", partOfSpeech: "noun", example: "I have a lot of work today.", category: "Daily" },
    { term: "friend", translation: "Do'st / Друг", phonetic: "/frend/", partOfSpeech: "noun", example: "He is my best friend.", category: "Daily" },
    { term: "read", translation: "O'qimoq / Читать", phonetic: "/riːd/", partOfSpeech: "verb", example: "I read a book every day.", category: "Daily" },
    { term: "write", translation: "Yozmoq / Писать", phonetic: "/raɪt/", partOfSpeech: "verb", example: "I want to write you a letter.", category: "Daily" },
    { term: "study", translation: "O'qimoq (o'rganmoq) / Учиться", phonetic: "/ˈstʌdi/", partOfSpeech: "verb", example: "Children study at school.", category: "Daily" },
    { term: "bone", translation: "Suyak / Кость", phonetic: "/boʊn/", partOfSpeech: "noun", example: "This bone is very large.", category: "Body" }
  ]
};

const STARTER_WORDS = [
  {
    term: "resilient",
    translation: "chidamli, moslashuvchan",
    partOfSpeech: "adjective",
    level: "B2",
    category: "Daily",
    phonetic: "/rɪˈzɪl.i.ənt/",
    example: "She is remarkably resilient in the face of challenges."
  },
  {
    term: "implement",
    translation: "amalga oshirmoq, joriy qilmoq",
    partOfSpeech: "verb",
    level: "B2",
    category: "IT & Tech",
    phonetic: "/ˈɪm.plɪ.ment/",
    example: "We will implement JWT authentication on the backend today."
  },
  {
    term: "breakthrough",
    translation: "katta yutuq, kashfiyot",
    partOfSpeech: "noun",
    level: "B2",
    category: "Academic",
    phonetic: "/ˈbreɪk.θruː/",
    example: "Scientists announced a major breakthrough in clean energy."
  },
  {
    term: "collaborate",
    translation: "hamkorlik qilmoq",
    partOfSpeech: "verb",
    level: "B1",
    category: "Business",
    phonetic: "/kəˈlæb.ə.reɪt/",
    example: "Developers and designers collaborate closely on new features."
  },
  {
    term: "consistent",
    translation: "izchil, barqaror",
    partOfSpeech: "adjective",
    level: "B1",
    category: "Daily",
    phonetic: "/kənˈsɪs.tənt/",
    example: "Consistent daily practice is the key to fluency."
  },
  {
    term: "deploy",
    translation: "ishga tushirmoq, joylashtirmoq (serverga)",
    partOfSpeech: "verb",
    level: "B2",
    category: "IT & Tech",
    phonetic: "/dɪˈplɔɪ/",
    example: "We deployed the frontend to Netlify and the API to Render."
  },
  {
    term: "elaborate",
    translation: "batafsil tushuntirmoq",
    partOfSpeech: "verb",
    level: "C1",
    category: "Academic",
    phonetic: "/ɪˈlæb.ə.reɪt/",
    example: "Could you elaborate on how refresh tokens rotate?"
  },
  {
    term: "efficient",
    translation: "samarali, tejamkor",
    partOfSpeech: "adjective",
    level: "B1",
    category: "Business",
    phonetic: "/ɪˈfɪʃ.ənt/",
    example: "Writing clean, modular code makes debugging much more efficient."
  },
  {
    term: "curiosity",
    translation: "qiziquvchanlik, bilimdonlikka intilish",
    partOfSpeech: "noun",
    level: "B1",
    category: "Daily",
    phonetic: "/ˌkjʊə.riˈɒs.ə.ti/",
    example: "Curiosity drives people to ask deeper questions."
  },
  {
    term: "figure out",
    translation: "tushunib yetmoq, yechimini topmoq",
    partOfSpeech: "phrase",
    level: "B1",
    category: "Daily",
    phonetic: "/ˈfɪɡ.ər aʊt/",
    example: "It took a few minutes to figure out the root cause of the bug."
  }
];

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function computeStats(userId) {
  const allWords = await Word.find({ user: userId }).select("mastered category reviewCount correctCount");
  const total = allWords.length;
  const mastered = allWords.filter((w) => w.mastered).length;
  const learning = total - mastered;
  const categories = [...new Set(allWords.map((w) => w.category).filter(Boolean))].sort();
  const totalReviews = allWords.reduce((sum, w) => sum + (w.reviewCount || 0), 0);
  const totalCorrect = allWords.reduce((sum, w) => sum + (w.correctCount || 0), 0);
  const accuracy = totalReviews > 0 ? Math.round((totalCorrect / totalReviews) * 100) : 0;

  return { total, mastered, learning, categories, accuracy };
}

export const listWords = async (req, res) => {
  try {
    const userId = req.userId;
    const { q, category, level, status } = req.query;

    const filter = { user: userId };

    if (q && q.trim()) {
      const regex = new RegExp(escapeRegex(q.trim()), "i");
      filter.$or = [{ term: regex }, { translation: regex }, { example: regex }, { notes: regex }];
    }
    if (category && category !== "all") {
      filter.category = category;
    }
    if (level && level !== "all") {
      filter.level = level;
    }
    if (status === "mastered") {
      filter.mastered = true;
    } else if (status === "learning") {
      filter.mastered = false;
    }

    const [words, stats] = await Promise.all([
      Word.find(filter).sort({ createdAt: -1 }),
      computeStats(userId)
    ]);

    return res.json({ words, stats });
  } catch (error) {
    console.error("List words error:", error);
    return res.status(500).json({ message: "So'zlarni yuklashda xatolik yuz berdi." });
  }
};

export const createWord = async (req, res) => {
  try {
    const userId = req.userId;
    const { term, translation, partOfSpeech, level, category, phonetic, example, notes } = req.body;

    if (!term?.trim() || !translation?.trim()) {
      return res.status(400).json({ message: "So'z (term) va tarjima majburiy." });
    }

    const existing = await Word.findOne({
      user: userId,
      term: new RegExp(`^${escapeRegex(term.trim())}$`, "i")
    });

    if (existing) {
      return res.status(409).json({ message: `"${term.trim()}" so'zi lug'atingizda allaqachon mavjud.` });
    }

    const word = await Word.create({
      user: userId,
      term: term.trim(),
      translation: translation.trim(),
      partOfSpeech: partOfSpeech || "other",
      level: level || "B1",
      category: category?.trim() || "General",
      phonetic: phonetic?.trim() || "",
      example: example?.trim() || "",
      notes: notes?.trim() || ""
    });

    const stats = await computeStats(userId);
    return res.status(201).json({ word, stats });
  } catch (error) {
    console.error("Create word error:", error);
    return res.status(500).json({ message: "So'z qo'shishda xatolik yuz berdi." });
  }
};

export const seedStarterWords = async (req, res) => {
  try {
    const userId = req.userId;
    const existing = await Word.find({ user: userId }).select("term");
    const existingTerms = new Set(existing.map((w) => w.term.toLowerCase()));

    const toInsert = STARTER_WORDS
      .filter((item) => !existingTerms.has(item.term.toLowerCase()))
      .map((item) => ({ ...item, user: userId }));

    if (toInsert.length > 0) {
      await Word.insertMany(toInsert);
    }

    const [words, stats] = await Promise.all([
      Word.find({ user: userId }).sort({ createdAt: -1 }),
      computeStats(userId)
    ]);

    return res.status(201).json({
      addedCount: toInsert.length,
      message: toInsert.length > 0
        ? `${toInsert.length} ta boshlang'ich so'z qo'shildi.`
        : "Barcha boshlang'ich so'zlar allaqachon qo'shilgan.",
      words,
      stats
    });
  } catch (error) {
    console.error("Seed starter words error:", error);
    return res.status(500).json({ message: "Boshlang'ich so'zlarni qo'shishda xatolik." });
  }
};

export const lookupWord = async (req, res) => {
  const raw = (req.query.word || "").trim();
  if (!raw) {
    return res.status(400).json({ message: "So'z kiriting." });
  }

  const result = {
    term: raw,
    translation: "",
    phonetic: "",
    partOfSpeech: "other",
    example: ""
  };

  try {
    const [dictRes, transRes] = await Promise.allSettled([
      fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(raw)}`, {
        signal: AbortSignal.timeout(4500)
      }),
      fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(raw)}&langpair=en|uz`, {
        signal: AbortSignal.timeout(4500)
      })
    ]);

    if (dictRes.status === "fulfilled" && dictRes.value.ok) {
      const data = await dictRes.value.json();
      const entry = Array.isArray(data) ? data[0] : null;
      if (entry) {
        result.phonetic = entry.phonetic || entry.phonetics?.find((p) => p.text)?.text || "";
        const meaning = entry.meanings?.[0];
        if (meaning) {
          const pos = meaning.partOfSpeech?.toLowerCase();
          if (["noun", "verb", "adjective", "adverb"].includes(pos)) {
            result.partOfSpeech = pos;
          }
          const defWithExample = meaning.definitions?.find((d) => d.example) || meaning.definitions?.[0];
          result.example = defWithExample?.example || "";
        }
      }
    }

    if (transRes.status === "fulfilled" && transRes.value.ok) {
      const transData = await transRes.value.json();
      const translated = transData?.responseData?.translatedText;
      if (translated && translated.toLowerCase() !== raw.toLowerCase()) {
        result.translation = translated;
      }
    }
  } catch (error) {
    console.warn("Lookup fallback:", error.message);
  }

  return res.json(result);
};

export const updateWord = async (req, res) => {
  try {
    const userId = req.userId;
    const { id } = req.params;
    const allowed = ["term", "translation", "partOfSpeech", "level", "category", "phonetic", "example", "notes", "mastered"];

    const word = await Word.findOne({ _id: id, user: userId });
    if (!word) {
      return res.status(404).json({ message: "So'z topilmadi." });
    }

    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        word[key] = typeof req.body[key] === "string" ? req.body[key].trim() : req.body[key];
      }
    }

    await word.save();
    const stats = await computeStats(userId);
    return res.json({ word, stats });
  } catch (error) {
    console.error("Update word error:", error);
    return res.status(500).json({ message: "So'zni yangilashda xatolik." });
  }
};

export const reviewWord = async (req, res) => {
  try {
    const userId = req.userId;
    const { id } = req.params;
    const { correct } = req.body;

    const word = await Word.findOne({ _id: id, user: userId });
    if (!word) {
      return res.status(404).json({ message: "So'z topilmadi." });
    }

    word.reviewCount += 1;
    word.lastReviewedAt = new Date();
    if (correct) {
      word.correctCount += 1;
      if (word.correctCount >= 2) {
        word.mastered = true;
      }
    } else {
      word.mastered = false;
    }

    await word.save();
    const stats = await computeStats(userId);
    return res.json({ word, stats });
  } catch (error) {
    console.error("Review word error:", error);
    return res.status(500).json({ message: "Mashq natijasini saqlashda xatolik." });
  }
};

export const deleteWord = async (req, res) => {
  try {
    const userId = req.userId;
    const { id } = req.params;

    const deleted = await Word.findOneAndDelete({ _id: id, user: userId });
    if (!deleted) {
      return res.status(404).json({ message: "So'z topilmadi." });
    }

    const stats = await computeStats(userId);
    return res.json({ message: "So'z o'chirildi.", stats });
  } catch (error) {
    console.error("Delete word error:", error);
    return res.status(500).json({ message: "So'zni o'chirishda xatolik." });
  }
};

export const getWordsByLanguage = async (req, res) => {
  try {
    const userId = req.userId;
    const { lang } = req.params;

    if (!LANGUAGE_WORDS[lang]) {
      return res.status(400).json({ message: "Noto'g'ri til. Mavjud: uz, ru, en" });
    }

    const userWords = await Word.find({ user: userId }).select("term");
    const existingTerms = new Set(userWords.map(w => w.term.toLowerCase()));

    const langWords = LANGUAGE_WORDS[lang]
      .filter(item => !existingTerms.has(item.term.toLowerCase()))
      .slice(0, 10)
      .map((item, index) => ({
        ...item,
        level: "A1",
        _id: `temp-${lang}-${index}`
      }));

    return res.json({
      words: langWords,
      language: lang,
      message: `${langWords.length} ta yangi so'z topildi`
    });
  } catch (error) {
    console.error("Get words by language error:", error);
    return res.status(500).json({ message: "So'zlarni olishda xatolik." });
  }
};

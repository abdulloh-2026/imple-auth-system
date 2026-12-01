import Word from "../models/Word.js";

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

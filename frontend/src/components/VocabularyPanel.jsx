import { useEffect, useState } from "react";
import api from "../services/api";

const EMPTY_FORM = {
  term: "",
  translation: "",
  partOfSpeech: "noun",
  level: "B1",
  category: "General",
  phonetic: "",
  example: "",
  notes: ""
};

const CATEGORIES = ["General", "Daily", "IT & Tech", "Business", "Academic", "Travel"];
const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
const PARTS = ["noun", "verb", "adjective", "adverb", "phrase", "other"];

export default function VocabularyPanel({ onAskAiAboutWord }) {
  const [words, setWords] = useState([]);
  const [stats, setStats] = useState({ total: 0, mastered: 0, learning: 0, categories: [], accuracy: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [lookupBusy, setLookupBusy] = useState(false);
  const [saveBusy, setSaveBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Flashcard mode state
  const [practiceMode, setPracticeMode] = useState(false);
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const fetchWords = async () => {
    try {
      const { data } = await api.get("/api/vocab", {
        params: {
          q: search || undefined,
          category: categoryFilter !== "all" ? categoryFilter : undefined,
          status: statusFilter !== "all" ? statusFilter : undefined
        }
      });
      setWords(data.words || []);
      setStats(data.stats || { total: 0, mastered: 0, learning: 0, categories: [], accuracy: 0 });
    } catch (err) {
      setError(err.response?.data?.message || "Lug'atni yuklashda xatolik.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWords();
  }, [search, categoryFilter, statusFilter]);

  const speakWord = (text) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "en-US";
    utter.rate = 0.92;
    window.speechSynthesis.speak(utter);
  };

  const handleSeed = async () => {
    setError("");
    setNotice("");
    try {
      const { data } = await api.post("/api/vocab/seed");
      setNotice(data.message);
      fetchWords();
    } catch (err) {
      setError(err.response?.data?.message || "Boshlang'ich so'zlarni qo'shishda xatolik.");
    }
  };

  const handleLookup = async () => {
    if (!form.term.trim()) {
      setError("Avval inglizcha so'zni kiriting.");
      return;
    }
    setError("");
    setLookupBusy(true);
    try {
      const { data } = await api.get("/api/vocab/lookup", { params: { word: form.term.trim() } });
      setForm((prev) => ({
        ...prev,
        translation: data.translation || prev.translation,
        phonetic: data.phonetic || prev.phonetic,
        partOfSpeech: data.partOfSpeech || prev.partOfSpeech,
        example: data.example || prev.example
      }));
    } catch {
      setError("Avtomatik qidirishda uzilish bo'ldi, qo'lda kiriting.");
    } finally {
      setLookupBusy(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    setSaveBusy(true);
    try {
      if (editingId) {
        await api.patch(`/api/vocab/${editingId}`, form);
        setNotice("So'z yangilandi!");
      } else {
        await api.post("/api/vocab", form);
        setNotice("Yangi so'z lug'atga qo'shildi!");
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      setShowForm(false);
      fetchWords();
    } catch (err) {
      setError(err.response?.data?.message || "So'zni saqlashda xatolik.");
    } finally {
      setSaveBusy(false);
    }
  };

  const startEdit = (word) => {
    setEditingId(word._id);
    setForm({
      term: word.term,
      translation: word.translation,
      partOfSpeech: word.partOfSpeech || "other",
      level: word.level || "B1",
      category: word.category || "General",
      phonetic: word.phonetic || "",
      example: word.example || "",
      notes: word.notes || ""
    });
    setShowForm(true);
    setError("");
  };

  const toggleMastered = async (word) => {
    try {
      await api.patch(`/api/vocab/${word._id}`, { mastered: !word.mastered });
      fetchWords();
    } catch {
      // Ignore
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/api/vocab/${id}`);
      fetchWords();
    } catch {
      // Ignore
    }
  };

  const startPractice = () => {
    if (words.length === 0) return;
    setCardIndex(0);
    setFlipped(false);
    setPracticeMode(true);
  };

  const submitReview = async (correct) => {
    const current = words[cardIndex];
    if (!current) return;
    try {
      await api.post(`/api/vocab/${current._id}/review`, { correct });
    } catch {
      // Ignore
    }
    setFlipped(false);
    if (cardIndex + 1 < words.length) {
      setCardIndex((i) => i + 1);
    } else {
      setPracticeMode(false);
      setNotice("Flashcard mashqi tugadi! Barakalla!");
      fetchWords();
    }
  };

  return (
    <div className="vocab-wrap">
      <div className="stats-grid">
        <div className="stat-card">
          <span>Jami so'zlar</span>
          <strong>{stats.total}</strong>
        </div>
        <div className="stat-card">
          <span>O'zlashtirilgan</span>
          <strong className="text-green">{stats.mastered}</strong>
        </div>
        <div className="stat-card">
          <span>O'rganilmoqda</span>
          <strong className="text-indigo">{stats.learning}</strong>
        </div>
        <div className="stat-card">
          <span>Mashq aniqligi</span>
          <strong>{stats.accuracy}%</strong>
        </div>
      </div>

      <div className="vocab-toolbar">
        <div className="vocab-filters">
          <input
            type="text"
            className="search-input"
            placeholder="So'z yoki tarjima qidirish..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="all">Barcha bo'limlar</option>
            {[...new Set([...CATEGORIES, ...(stats.categories || [])])].map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">Barcha holat</option>
            <option value="learning">O'rganilmoqda</option>
            <option value="mastered">Yodlangan</option>
          </select>
        </div>

        <div className="vocab-actions">
          <button
            type="button"
            className="secondary-btn compact-btn"
            onClick={handleSeed}
          >
            + Starter (10 so'z)
          </button>
          <button
            type="button"
            className="secondary-btn compact-btn"
            onClick={startPractice}
            disabled={words.length === 0}
          >
            Flashcard Mashq
          </button>
          <button
            type="button"
            className="primary-btn compact-btn"
            onClick={() => {
              setEditingId(null);
              setForm(EMPTY_FORM);
              setShowForm((v) => !v);
              setError("");
            }}
          >
            {showForm ? "Yopish" : "+ Yangi so'z"}
          </button>
        </div>
      </div>

      {notice && <div className="success-message">{notice}</div>}
      {error && <div className="error-message">{error}</div>}

      {practiceMode && words[cardIndex] && (
        <div className="flashcard-panel">
          <div className="flashcard-head">
            <span>
              Karta {cardIndex + 1} / {words.length}
            </span>
            <button
              type="button"
              className="secondary-btn compact-btn"
              onClick={() => {
                setPracticeMode(false);
                fetchWords();
              }}
            >
              Mashqdan chiqish
            </button>
          </div>
          <div
            className={`flashcard ${flipped ? "flipped" : ""}`}
            onClick={() => setFlipped((f) => !f)}
          >
            {!flipped ? (
              <div className="flashcard-face">
                <span className="badge">{words[cardIndex].level} · {words[cardIndex].partOfSpeech}</span>
                <h3>{words[cardIndex].term}</h3>
                {words[cardIndex].phonetic && <p className="phonetic">{words[cardIndex].phonetic}</p>}
                <button
                  type="button"
                  className="speak-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    speakWord(words[cardIndex].term);
                  }}
                >
                  🔊 Tinglash
                </button>
                <small>Tarjimasini ko'rish uchun kartani bosing</small>
              </div>
            ) : (
              <div className="flashcard-face">
                <span className="badge">{words[cardIndex].category}</span>
                <h3>{words[cardIndex].translation}</h3>
                {words[cardIndex].example && <p className="example-line">"{words[cardIndex].example}"</p>}
                <small>Oldingi tomonga qaytish uchun bosing</small>
              </div>
            )}
          </div>
          <div className="flashcard-controls">
            <button type="button" className="secondary-btn" onClick={() => submitReview(false)}>
              Qayta takrorlayman
            </button>
            <button type="button" className="primary-btn" onClick={() => submitReview(true)}>
              Bilaman (To'g'ri)
            </button>
          </div>
        </div>
      )}

      {showForm && (
        <form className="vocab-form-card" onSubmit={handleSubmit}>
          <h3>{editingId ? "So'zni tahrirlash" : "Lug'atga yangi so'z qo'shish"}</h3>
          <div className="form-grid">
            <div className="field-with-btn">
              <label>So'z (English)</label>
              <div className="inline-input-row">
                <input
                  type="text"
                  placeholder="Masalan: resilient"
                  value={form.term}
                  onChange={(e) => setForm({ ...form, term: e.target.value })}
                  required
                />
                <button
                  type="button"
                  className="secondary-btn compact-btn"
                  onClick={handleLookup}
                  disabled={lookupBusy}
                >
                  {lookupBusy ? "Izlanmoqda..." : "Auto-fill"}
                </button>
              </div>
            </div>

            <div>
              <label>Tarjimasi (O'zbekcha)</label>
              <input
                type="text"
                placeholder="Masalan: chidamli, moslashuvchan"
                value={form.translation}
                onChange={(e) => setForm({ ...form, translation: e.target.value })}
                required
              />
            </div>

            <div>
              <label>Turkum</label>
              <select
                value={form.partOfSpeech}
                onChange={(e) => setForm({ ...form, partOfSpeech: e.target.value })}
              >
                {PARTS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            <div>
              <label>Daraja (CEFR)</label>
              <select value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}>
                {LEVELS.map((lv) => (
                  <option key={lv} value={lv}>{lv}</option>
                ))}
              </select>
            </div>

            <div>
              <label>Bo'lim (Category)</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label>Transkripsiya (Phonetic)</label>
              <input
                type="text"
                placeholder="/rɪˈzɪl.i.ənt/"
                value={form.phonetic}
                onChange={(e) => setForm({ ...form, phonetic: e.target.value })}
              />
            </div>
          </div>

          <label>Misol gap (Example)</label>
          <input
            type="text"
            placeholder="She is resilient in difficult times."
            value={form.example}
            onChange={(e) => setForm({ ...form, example: e.target.value })}
          />

          <div className="form-actions">
            <button type="submit" className="primary-btn compact-btn" disabled={saveBusy}>
              {saveBusy ? "Saqlanmoqda..." : editingId ? "Saqlash" : "Qo'shish"}
            </button>
            <button
              type="button"
              className="secondary-btn compact-btn"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
            >
              Bekor qilish
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="empty-state">Lug'at yuklanmoqda...</div>
      ) : words.length === 0 ? (
        <div className="empty-state">
          <h3>Lug'atingiz hozircha bo'sh</h3>
          <p>
            "+ Yangi so'z" tugmasini bosing yoki bir zumda 10 ta foydali so'zdan iborat Starter to'plamini yuklang.
          </p>
          <button type="button" className="primary-btn compact-btn" onClick={handleSeed}>
            10 ta boshlang'ich so'zni yuklash
          </button>
        </div>
      ) : (
        <div className="word-grid">
          {words.map((w) => (
            <article key={w._id} className={`word-card ${w.mastered ? "mastered" : ""}`}>
              <div className="word-card-top">
                <div>
                  <div className="word-title-row">
                    <h3>{w.term}</h3>
                    <button
                      type="button"
                      className="speak-mini"
                      onClick={() => speakWord(w.term)}
                      title="Talaffuzni tinglash"
                    >
                      🔊
                    </button>
                  </div>
                  {w.phonetic && <span className="phonetic">{w.phonetic}</span>}
                </div>
                <div className="word-badges">
                  <span className="badge">{w.level}</span>
                  <span className="badge subtle">{w.partOfSpeech}</span>
                </div>
              </div>

              <p className="word-translation">{w.translation}</p>
              {w.example && <p className="word-example">"{w.example}"</p>}

              <div className="word-card-foot">
                <span className="category-tag">{w.category}</span>
                <div className="word-card-btns">
                  <button
                    type="button"
                    className={`mini-pill ${w.mastered ? "done" : ""}`}
                    onClick={() => toggleMastered(w)}
                  >
                    {w.mastered ? "✓ Yodlangan" : "Yodlash"}
                  </button>
                  <button
                    type="button"
                    className="mini-pill ai"
                    onClick={() =>
                      onAskAiAboutWord?.(
                        `"${w.term}" (${w.translation}) so'zini batafsil tushuntir, sinonimlarini va 3 ta hayotiy misol gap yozib ber.`
                      )
                    }
                  >
                    AI misol
                  </button>
                  <button type="button" className="mini-pill" onClick={() => startEdit(w)}>
                    Tahrir
                  </button>
                  <button type="button" className="mini-pill danger" onClick={() => handleDelete(w._id)}>
                    O'chirish
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

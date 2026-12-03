import { useState, useEffect, useCallback } from "react";
import api from "../services/api";

const SAMPLE_WORDS = {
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
    { term: "suyak", translation: "Кость / Bone (также: суеверие)", phonetic: "[suˈjak]", partOfSpeech: "noun", example: "Bu suyak juda kattalik.", category: "Body" }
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

export default function LearningSession({ language, onComplete, onNextSession }) {
  const [words, setWords] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [masteredWords, setMasteredWords] = useState(new Set());
  const [sessionComplete, setSessionComplete] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const currentWord = words[currentIndex];
  const progress = words.length > 0 ? ((currentIndex + 1) / words.length) * 100 : 0;
  const masteredCount = masteredWords.size;

  useEffect(() => {
    if (language) {
      loadWords();
    }
  }, [language]);

  const loadWords = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const langWords = SAMPLE_WORDS[language] || SAMPLE_WORDS.uz;
      setWords(langWords);
      setCurrentIndex(0);
      setFlipped(false);
      setMasteredWords(new Set());
      setSessionComplete(false);
    } catch (err) {
      setError("So'zlarni yuklashda xatolik yuz berdi.");
    } finally {
      setLoading(false);
    }
  }, [language]);

  const handleFlip = () => {
    if (!flipped) {
      setFlipped(true);
    }
  };

  const handleKnow = () => {
    if (currentWord) {
      setMasteredWords(prev => new Set([...prev, currentWord.term]));
    }
    nextWord();
  };

  const handleDontKnow = () => {
    nextWord();
  };

  const nextWord = () => {
    if (currentIndex + 1 < words.length) {
      setCurrentIndex(prev => prev + 1);
      setFlipped(false);
    } else {
      setSessionComplete(true);
    }
  };

  const speakWord = (text) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const langMap = { uz: "uz-UZ", ru: "ru-RU", en: "en-US" };
    utter.lang = langMap[language] || "en-US";
    utter.rate = 0.9;
    window.speechSynthesis.speak(utter);
  };

  if (loading) {
    return (
      <div className="learning-session" style={{ textAlign: 'center', padding: '60px 20px' }}>
        <div className="empty-badge" style={{ margin: '0 auto 20px', width: '60px', height: '60px', fontSize: '24px' }}>⏳</div>
        <h3 style={{ margin: '0 0 8px', fontSize: '20px' }}>So'zlar tayyorlanmoqda...</h3>
        <p style={{ color: '#6b7489', margin: 0 }}>Iltimos kuting</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="learning-session" style={{ textAlign: 'center', padding: '60px 20px' }}>
        <div className="error-message" style={{ maxWidth: '400px', margin: '0 auto' }}>{error}</div>
        <button className="primary-btn" style={{ marginTop: '16px' }} onClick={loadWords}>Qayta urinib ko'ring</button>
      </div>
    );
  }

  if (sessionComplete) {
    return (
      <div className="learning-session session-complete">
        <div className="session-complete-icon">🎉</div>
        <h2>Tabriklaymiz!</h2>
        <p>{words.length} ta so'zni muvaffaqiyatli o'rgandingiz!</p>
        <p style={{ color: '#059669', fontWeight: '600', marginBottom: '24px' }}>
          {masteredCount} tasini to'g'ri bilib, {words.length - masteredCount} tasini qayta takrorlash kerak.
        </p>
        <div className="session-actions">
          <button className="session-btn success" onClick={onComplete}>
            AI bilan suhbatlashish
          </button>
          <button className="session-btn secondary" onClick={onNextSession}>
            Keyingi 10 ta so'z
          </button>
        </div>
      </div>
    );
  }

  if (!currentWord) {
    return (
      <div className="learning-session" style={{ textAlign: 'center', padding: '60px 20px' }}>
        <h3>So'zlar topilmadi</h3>
      </div>
    );
  }

  return (
    <div className="learning-session">
      <div className="session-header">
        <h2>{language.toUpperCase()} - {currentIndex + 1} / {words.length}</h2>
        <div className="session-progress">
          <div className="learning-progress-bar" style={{ width: '200px' }}>
            <div className="learning-progress-fill" style={{ width: `${progress}%` }}></div>
          </div>
          <span className="learning-progress-text">{Math.round(progress)}%</span>
        </div>
      </div>

      <div
        className={`session-word-card ${flipped ? 'flipped' : ''}`}
        onClick={handleFlip}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleFlip(); }}}
      >
        <div className="word-front">
          <div className="word-term">{currentWord.term}</div>
          {currentWord.phonetic && <div className="word-phonetic">{currentWord.phonetic}</div>}
          <div className="word-part-speech">
            {currentWord.partOfSpeech} · {currentWord.category}
          </div>
          <div className="flip-hint">
            <span>🔄</span>
            <span>Tarjimasini ko'rish uchun bosing</span>
          </div>
        </div>

        <div className="word-back">
          <div className="word-term" style={{ fontSize: '32px' }}>{currentWord.term}</div>
          {currentWord.phonetic && <div className="word-phonetic">{currentWord.phonetic}</div>}
          <div className="word-translation-large">{currentWord.translation}</div>
          {currentWord.example && <div className="word-example-large">"{currentWord.example}"</div>}
          <button
            className="speak-btn"
            onClick={(e) => { e.stopPropagation(); speakWord(currentWord.term); }}
            style={{ marginTop: '16px' }}
          >
            🔊 Tinglash
          </button>
          <div className="flip-hint">
            <span>🔄</span>
            <span>Oldinga qaytish uchun bosing</span>
          </div>
        </div>
      </div>

      {flipped && (
        <div className="session-actions">
          <button
            className="session-btn secondary"
            onClick={handleDontKnow}
            style={{ minWidth: '160px' }}
          >
            Yodlanmadi ❌
          </button>
          <button
            className="session-btn primary"
            onClick={handleKnow}
            style={{ minWidth: '160px' }}
          >
            Yodladim ✓
          </button>
        </div>
      )}

      <div style={{ textAlign: 'center', marginTop: '16px', color: '#9ca3af', fontSize: '13px' }}>
        Kartani bosib tarjimasini ko'ring → So'zni eslab qoldiring → Keyingisiga o'ting
      </div>
    </div>
  );
}
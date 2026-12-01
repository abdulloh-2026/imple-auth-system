# LexiMind AI (JWT Auth + Google OAuth + Vocabulary + AI Chat)

React + Express + MongoDB asosida qurilgan to'liq veb-platforma:
- **JWT Authentication** (Access Token + HttpOnly Refresh Token rotation)
- **Google orqali ro'yxatdan o'tish va kirish** (`googleId` va avatar MongoDB'da saqlanadi, profil sahifasida ko'rinadi)
- **Smart Vocabulary (Lug'at)**: so'zlarni saqlash, Auto-fill (avtomatik tarjima, transkripsiya va misol), talaffuz (Web Speech API), Flashcard mashqlar va progress statistikasi
- **Resilient AI Chat**: suhbat tarixi MongoDB'da saqlanadi, istalgan savolga javob beradi (Matematika, Bilim bazasi, Tarjima, Kodlash, Shaxsiy lug'at testi va AI Gateway), xatolik bermaydi va bir xil javobni qaytarmaydi. Ixtiyoriy ravishda `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENAI_API_KEY` yoki `OPENROUTER_API_KEY` ulash ham mumkin.

---

## 1. Lokal ishga tushirish

```bash
npm install
npm install --prefix backend
npm install --prefix frontend
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:5000`
- Health check: `http://localhost:5000/api/health`

`backend/.env` va `frontend/.env` fayllari `.gitignore` da yashirilgan va GitHub'ga yuklanmaydi.

---

## 2. GitHub, Render va Netlify'ga ulash

### A) GitHub'ga yuklash
```bash
git add .
git commit -m "Add JWT, Google ID profile, Vocabulary, AI Chat and deploy configs"
git push origin main
```

### B) Backendni Render'ga ulash
Repozitoriy ildizida `render.yaml` tayyorlangan.
1. [Render Dashboard](https://dashboard.render.com) -> **New +** -> **Web Service** (yoki **Blueprint**).
2. GitHub repozitoriyingizni tanlang.
3. Sozlamalar:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
4. **Environment Variables** bo'limiga qo'shing:
   - `NODE_ENV` = `production`
   - `MONGO_URI` = MongoDB Atlas ulanish manzilingiz
   - `ACCESS_SECRET` = uzun tasodifiy satr
   - `REFRESH_SECRET` = boshqa uzun tasodifiy satr
   - `GOOGLE_CLIENT_ID` = Google Cloud Client ID
   - `CLIENT_URL` = Netlify frontend URL'ingiz (masalan: `https://sizning-sayt.netlify.app`)
   - *(Ixtiyoriy)* `GEMINI_API_KEY` / `GROQ_API_KEY` / `OPENAI_API_KEY`

> Muhim: MongoDB Atlas -> **Network Access** bo'limida `0.0.0.0/0` ruxsatini yoqing, aks holda Render serveri MongoDB'ga ulana olmaydi.

### C) Frontendni Netlify'ga ulash
Repozitoriy ildizida `netlify.toml` va `frontend/public/_redirects` tayyorlangan.
1. [Netlify](https://app.netlify.com) -> **Add new site** -> **Import an existing project** -> GitHub.
2. Build sozlamalari avtomatik olinadi (`base = "frontend"`, `command = "npm run build"`, `publish = "dist"`).
3. **Environment variables** ga qo'shing:
   - `VITE_API_URL` = Render backend URL'ingiz (masalan: `https://leximind-backend.onrender.com`)
   - `VITE_GOOGLE_CLIENT_ID` = Google Cloud Client ID (backenddagi bilan bir xil)
4. Deploy qiling!

### D) Google Cloud Console sozlamasi
Google OAuth live saytda ishlashi uchun Google Cloud Console -> **APIs & Services** -> **Credentials** -> OAuth 2.0 Client ID -> **Authorized JavaScript origins** ga ikkalasini ham qo'shing:
- `http://localhost:5173`
- `https://sizning-sayt.netlify.app`

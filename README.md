# Simple Auth System

React + Express + MongoDB asosidagi sodda Register / Login / Logout loyihasi.

## Talablar
- Node.js 18 yoki undan yangi
- MongoDB Community Server (local) ishga tushgan bo‘lishi kerak
- npm

## 1. O‘rnatish
Loyiha papkasida terminal oching:

```bash
npm install
npm install --prefix backend
npm install --prefix frontend
```

## 2. Muhit sozlamalari
`backend/.env` va `frontend/.env` fayllari loyiha ichida tayyor. `backend/.env` ichidagi ACCESS_SECRET va REFRESH_SECRET tasodifiy uzun qiymatlar bilan oldindan yaratilgan. Ularni hech kimga yubormang va GitHub'ga yuklamang.

Google Client ID hozirgi Google Cloud loyihangiz uchun qo‘yilgan:
`960004924338-mfbo5qoslnnd6dq3namf280qsan2lun2.apps.googleusercontent.com`

Agar boshqa Google OAuth Client yaratsangiz, `backend/.env` dagi `GOOGLE_CLIENT_ID` va `frontend/.env` dagi `VITE_GOOGLE_CLIENT_ID` qiymatlarini bir xil yangi Client ID bilan almashtiring.

Google Cloud sozlamalari:
- OAuth Client turi: Web application
- Authorized JavaScript origins: `http://localhost:5173`
- Audience: External
- Testing holatida o‘zingizning Google emailingiz Test users ichida bo‘lishi kerak.

## 3. MongoDB
MongoDB Server kompyuteringizda o‘rnatilgan va ishlayotgan bo‘lishi kerak. Standart manzil:
`mongodb://127.0.0.1:27017/simple_auth`

Agar backend `ECONNREFUSED 127.0.0.1:27017` desa, MongoDB server ishga tushmagan yoki o‘rnatilmagan.

## 4. Ishga tushirish
Loyiha asosiy papkasida:

```bash
npm run dev
```

Frontend: http://localhost:5173
Backend: http://localhost:5000
Health check: http://localhost:5000/api/health

## 5. Nimalar ishlatilgan?
- `bcryptjs`: parollarni hash qilish va tekshirish.
- `jsonwebtoken`: Access Token va Refresh Token.
- `cookie-parser`: backendda cookie o‘qish.
- HttpOnly Cookie: Refresh Tokenni JavaScriptdan yashirish.
- `dotenv`: maxfiy sozlamalarni `.env` dan olish.
- Refresh Token Rotation: yangilashda eski tokenni yangisiga almashtirish.
- `google-auth-library`: Google ID Tokenni backendda tekshirish.

Access Token 15 daqiqa, Refresh Token 7 kun. Access Token faqat frontend xotirasida saqlanadi; localStorage/sessionStorage ishlatilmaydi.

## 6. API
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/google`
- `POST /api/auth/refresh`
- `POST /api/auth/logout`
- `GET /api/auth/me`

## Eslatma
Bu o‘rganish uchun mo‘ljallangan local demo. Productionga joylashdan oldin HTTPS, cookie domain/sameSite sozlamalari, rate limiting, email verification va xavfsizlik tekshiruvlarini alohida ko‘rib chiqish kerak.

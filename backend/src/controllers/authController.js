import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";

import User from "../models/User.js";

import {
  createAccessToken,
  createRefreshToken,
  hashToken,
  refreshCookieOptions
} from "../utils/tokens.js";

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

function formatUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    googleId: user.googleId || null,
    avatar: user.avatar || null,
    authProvider: user.authProvider,
    createdAt: user.createdAt
  };
}

async function issueSession(user, res) {
  const accessToken = createAccessToken(user);
  const refreshToken = createRefreshToken(user);

  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

  res.cookie("refreshToken", refreshToken, refreshCookieOptions());

  return {
    accessToken,
    user: formatUser(user)
  };
}

// REGISTER
export const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Barcha maydonlarni to'ldiring."
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Parol kamida 6 ta belgidan iborat bo'lsin."
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(409).json({
        message: "Bu email allaqachon ro'yxatdan o'tgan."
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      authProvider: "local"
    });

    const session = await issueSession(user, res);

    return res.status(201).json({
      message: "Ro'yxatdan o'tish muvaffaqiyatli!",
      ...session
    });
  } catch (error) {
    console.error("Register error:", error);
    return res.status(500).json({
      message: "Register jarayonida xatolik yuz berdi."
    });
  }
};

// LOGIN
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email va parolni kiriting."
      });
    }

    const user = await User.findOne({
      email: email.toLowerCase().trim()
    });

    if (!user) {
      return res.status(401).json({
        message: "Email yoki parol noto'g'ri."
      });
    }

    if (!user.password) {
      return res.status(401).json({
        message: "Bu hisob Google orqali yaratilgan. Google bilan kiring."
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        message: "Email yoki parol noto'g'ri."
      });
    }

    const session = await issueSession(user, res);

    return res.json({
      message: "Login muvaffaqiyatli!",
      ...session
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({
      message: "Login jarayonida xatolik yuz berdi."
    });
  }
};

// GOOGLE LOGIN / REGISTER
export const googleLogin = async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({
        message: "Google credential yuborilmadi."
      });
    }

    if (!process.env.GOOGLE_CLIENT_ID) {
      return res.status(500).json({
        message: "GOOGLE_CLIENT_ID serverda sozlanmagan."
      });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();

    if (!payload || !payload.email || !payload.email_verified || !payload.sub) {
      return res.status(401).json({
        message: "Google hisobini tasdiqlab bo'lmadi."
      });
    }

    const email = payload.email.toLowerCase().trim();
    const googleId = payload.sub;

    let user = await User.findOne({
      $or: [{ googleId }, { email }]
    });

    if (!user) {
      user = await User.create({
        name: payload.name || email.split("@")[0],
        email,
        googleId,
        avatar: payload.picture || null,
        authProvider: "google"
      });
    } else {
      user.googleId = googleId;
      if (payload.picture && !user.avatar) {
        user.avatar = payload.picture;
      }
      if (!user.name && payload.name) {
        user.name = payload.name;
      }
    }

    const session = await issueSession(user, res);

    return res.json({
      message: "Google orqali kirish muvaffaqiyatli!",
      ...session
    });
  } catch (error) {
    console.error("Google auth error:", error);
    return res.status(401).json({
      message: error.message || "Google orqali kirishda xatolik yuz berdi."
    });
  }
};

// REFRESH TOKEN
export const refresh = async (req, res) => {
  try {
    const refreshToken = req.cookies?.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({
        message: "Refresh token topilmadi."
      });
    }

    const decoded = jwt.verify(refreshToken, process.env.REFRESH_SECRET);
    const userId = decoded.sub || decoded.userId;

    const user = await User.findById(userId);

    if (!user || user.refreshTokenHash !== hashToken(refreshToken)) {
      return res.status(401).json({
        message: "Refresh token yaroqsiz."
      });
    }

    const session = await issueSession(user, res);
    return res.json(session);
  } catch (error) {
    console.error("Refresh error:", error);
    return res.status(401).json({
      message: "Sessiya muddati tugagan. Qayta login qiling."
    });
  }
};

// LOGOUT
export const logout = async (req, res) => {
  const cookieOpts = refreshCookieOptions();
  try {
    const refreshToken = req.cookies?.refreshToken;

    if (refreshToken) {
      const decoded = jwt.verify(refreshToken, process.env.REFRESH_SECRET);
      const userId = decoded.sub || decoded.userId;
      if (userId) {
        await User.findByIdAndUpdate(userId, { refreshTokenHash: null });
      }
    }
  } catch (error) {
    console.error("Logout error:", error);
  }

  res.clearCookie("refreshToken", cookieOpts);
  return res.json({
    message: "Logout muvaffaqiyatli!"
  });
};

// CURRENT USER
export const me = async (req, res) => {
  try {
    const userId = req.userId || req.user?.userId;
    const user = await User.findById(userId).select("-password -refreshTokenHash");

    if (!user) {
      return res.status(404).json({
        message: "Foydalanuvchi topilmadi."
      });
    }

    return res.json({
      user: formatUser(user)
    });
  } catch (error) {
    console.error("Me error:", error);
    return res.status(500).json({
      message: "Server xatoligi."
    });
  }
};

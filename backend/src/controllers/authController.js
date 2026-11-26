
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

const googleClient = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID
);

// REGISTER
export const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Barcha maydonlarni to'ldiring."
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({
      email: normalizedEmail
    });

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

    const accessToken = createAccessToken(user);
    const refreshToken = createRefreshToken(user);

    user.refreshTokenHash = hashToken(refreshToken);
    await user.save();

    res.cookie("refreshToken", refreshToken, refreshCookieOptions);

    return res.status(201).json({
      message: "Ro'yxatdan o'tish muvaffaqiyatli!",
      accessToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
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

    if (!user || !user.password) {
      return res.status(401).json({
        message: "Email yoki parol noto'g'ri."
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(401).json({
        message: "Email yoki parol noto'g'ri."
      });
    }

    const accessToken = createAccessToken(user);
    const refreshToken = createRefreshToken(user);

    user.refreshTokenHash = hashToken(refreshToken);
    await user.save();

    res.cookie("refreshToken", refreshToken, refreshCookieOptions);

    return res.json({
      message: "Login muvaffaqiyatli!",
      accessToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });

  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      message: "Login jarayonida xatolik yuz berdi."
    });
  }
};

// GOOGLE LOGIN
export const googleLogin = async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({
        message: "Google credential yuborilmadi."
      });
    }

    if (!process.env.GOOGLE_CLIENT_ID) {
      throw new Error("GOOGLE_CLIENT_ID .env faylida topilmadi.");
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();

    if (!payload || !payload.email || !payload.email_verified) {
      return res.status(401).json({
        message: "Google hisobini tasdiqlab bo'lmadi."
      });
    }

    const email = payload.email.toLowerCase().trim();

    let user = await User.findOne({ email });

    if (!user) {
      user = await User.create({
        name: payload.name || "Google User",
        email,
        googleId: payload.sub,
        authProvider: "google"
      });
    } else {
      user.googleId = payload.sub;

      if (!user.name && payload.name) {
        user.name = payload.name;
      }

      await user.save();
    }

    const accessToken = createAccessToken(user);
    const refreshToken = createRefreshToken(user);

    user.refreshTokenHash = hashToken(refreshToken);
    await user.save();

    res.cookie("refreshToken", refreshToken, refreshCookieOptions);

    return res.json({
      message: "Google orqali kirish muvaffaqiyatli!",
      accessToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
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

    const decoded = jwt.verify(
      refreshToken,
      process.env.REFRESH_SECRET
    );

    const user = await User.findById(decoded.userId);

    if (!user || user.refreshTokenHash !== hashToken(refreshToken)) {
      return res.status(401).json({
        message: "Refresh token yaroqsiz."
      });
    }

    const accessToken = createAccessToken(user);
    const newRefreshToken = createRefreshToken(user);

    user.refreshTokenHash = hashToken(newRefreshToken);
    await user.save();

    res.cookie(
      "refreshToken",
      newRefreshToken,
      refreshCookieOptions
    );

    return res.json({
      accessToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });

  } catch (error) {
    console.error("Refresh error:", error);

    return res.status(401).json({
      message: "Sessiya muddati tugagan. Qayta login qiling."
    });
  }
};

// LOGOUT
export const logout = async (req, res) => {
  try {
    const refreshToken = req.cookies?.refreshToken;

    if (refreshToken) {
      const decoded = jwt.verify(
        refreshToken,
        process.env.REFRESH_SECRET
      );

      await User.findByIdAndUpdate(decoded.userId, {
        refreshTokenHash: null
      });
    }

    res.clearCookie("refreshToken", refreshCookieOptions);

    return res.json({
      message: "Logout muvaffaqiyatli!"
    });

  } catch (error) {
    console.error("Logout error:", error);

    res.clearCookie("refreshToken", refreshCookieOptions);

    return res.json({
      message: "Logout amalga oshirildi."
    });
  }
};

// CURRENT USER
export const me = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select("-password -refreshTokenHash");

    if (!user) {
      return res.status(404).json({
        message: "Foydalanuvchi topilmadi."
      });
    }

    return res.json({
      user
    });

  } catch (error) {
    console.error("Me error:", error);

    return res.status(500).json({
      message: "Server xatoligi."
    });
  }
};

import jwt from "jsonwebtoken";
import crypto from "crypto";

export function createAccessToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      email: user.email,
      googleId: user.googleId || null
    },
    process.env.ACCESS_SECRET,
    { expiresIn: process.env.ACCESS_EXPIRES || "15m" }
  );
}

export function createRefreshToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), type: "refresh" },
    process.env.REFRESH_SECRET,
    { expiresIn: process.env.REFRESH_EXPIRES || "7d" }
  );
}

export function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function refreshCookieOptions() {
  const production = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: production,
    sameSite: production ? "none" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/api/auth"
  };
}

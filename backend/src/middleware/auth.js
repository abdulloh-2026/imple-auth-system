import jwt from "jsonwebtoken";

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Login talab qilinadi" });

  try {
    const payload = jwt.verify(token, process.env.ACCESS_SECRET);
    req.userId = payload.sub;
    req.user = { userId: payload.sub, email: payload.email };
    next();
  } catch {
    return res.status(401).json({ message: "Access token yaroqsiz yoki muddati tugagan" });
  }
}

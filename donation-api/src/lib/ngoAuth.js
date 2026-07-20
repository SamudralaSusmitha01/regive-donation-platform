import jwt from "jsonwebtoken";

// Same lightweight pattern as admin auth: a signed JWT, no refresh tokens or
// password-reset flow. Good enough for real per-NGO login without building
// out a full session system.
const JWT_SECRET = process.env.NGO_JWT_SECRET || "dev-only-ngo-secret-change-me";
const TOKEN_EXPIRY = "12h";

export function signNgoToken(ngo) {
  return jwt.sign({ ngoId: ngo.id, email: ngo.email }, JWT_SECRET, { expiresIn: TOKEN_EXPIRY });
}

/** Verifies a raw token string, throws if invalid/expired. Used where the token can't travel as an Authorization header (e.g. EventSource, which only supports plain GET). */
export function verifyNgoToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

/**
 * Verifies the bearer token and attaches req.ngo = { ngoId, email }.
 * Use on routes that should only be callable by a logged-in NGO.
 */
export function requireNgoAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: "Missing or invalid session. Please log in again." });
  }

  try {
    req.ngo = jwt.verify(token, JWT_SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ error: "Missing or invalid session. Please log in again." });
  }
}

/**
 * Use after requireNgoAuth on routes keyed by :ngoId, to make sure an NGO
 * can only act on its own data.
 */
export function requireOwnNgo(paramName = "ngoId") {
  return (req, res, next) => {
    if (req.ngo.ngoId !== req.params[paramName]) {
      return res.status(403).json({ error: "You don't have access to this organization's data" });
    }
    next();
  };
}

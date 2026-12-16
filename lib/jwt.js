import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "teamflow_session";

function getJwtSecret() {
  const secret =
    process.env.JWT_SECRET || "teamflow-dev-secret-change-in-production";
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export async function verifySessionToken(token) {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    return payload;
  } catch {
    return null;
  }
}

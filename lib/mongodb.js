import dns from "node:dns";
import mongoose from "mongoose";

const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/teamflow";

let cached = global.mongooseCache;

if (!cached) {
  cached = global.mongooseCache = { conn: null, promise: null };
}

function ensureSrvDnsServers() {
  if (!MONGODB_URI.startsWith("mongodb+srv://")) return;

  const servers = dns.getServers();
  const isLoopbackOnly =
    servers.length === 0 ||
    servers.every((s) => s === "127.0.0.1" || s === "::1");

  if (isLoopbackOnly) {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
  }
}

export async function connectDB() {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    ensureSrvDnsServers();
    cached.promise = mongoose
      .connect(MONGODB_URI, {
        bufferCommands: false,
      })
      .then((mongooseInstance) => mongooseInstance);
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    throw err;
  }

  return cached.conn;
}

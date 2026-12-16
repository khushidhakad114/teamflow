import dns from "node:dns";
import dnsPromises from "node:dns/promises";
import mongoose from "mongoose";

let cached = global.mongooseCache;

if (!cached) {
  cached = global.mongooseCache = { conn: null, promise: null };
}

function getMongoUri() {
  const uri = process.env.MONGODB_URI?.trim();
  if (uri) return uri;

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "MONGODB_URI environment variable is not configured in production."
    );
  }

  return "mongodb://127.0.0.1:27017/teamflow";
}

function isLoopbackOnly(servers) {
  return (
    servers.length === 0 ||
    servers.every((s) => s === "127.0.0.1" || s === "::1")
  );
}

function ensureSrvDnsServers(uri, forcePublic = false) {
  if (!uri.startsWith("mongodb+srv://")) return;

  if (forcePublic || isLoopbackOnly(dns.getServers())) {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
  }
  if (forcePublic || isLoopbackOnly(dnsPromises.getServers())) {
    dnsPromises.setServers(["8.8.8.8", "1.1.1.1"]);
  }
}

export async function connectDB() {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const uri = getMongoUri();
    ensureSrvDnsServers(uri);
    const options = {
      bufferCommands: false,
      serverSelectionTimeoutMS: 10000,
    };

    cached.promise = mongoose.connect(uri, options).catch((err) => {
      if (err?.syscall === "querySrv" && uri.startsWith("mongodb+srv://")) {
        ensureSrvDnsServers(uri, true);
        return mongoose.connect(uri, options);
      }
      throw err;
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    throw err;
  }

  return cached.conn;
}

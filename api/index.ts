import type { IncomingMessage, ServerResponse } from "http";
import mongoose from "mongoose";
import app from "../src/app";
import config from "../src/app/config";
import { runSeeds } from "../src/app/utils/seed";

// Serverless entry: connect to MongoDB once per warm instance, then hand requests to Express.
let ready: Promise<void> | null = null;

const init = async () => {
  await mongoose.connect(config.database_url as string);
  await runSeeds();
};

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    ready ??= init();
    await ready;
  } catch (err) {
    ready = null; // retry on next request
    console.error("Startup failed", err);
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ success: false, message: "Server is not ready" }));
    return;
  }
  return app(req as any, res as any);
}

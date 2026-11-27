const { createClient } = require("redis");

const client = createClient({
  password: process.env.REDIS_PASSWORD || undefined,

  socket: {
    host: process.env.REDIS_HOST || "localhost",
    port: Number(process.env.REDIS_PORT || 6379),

    reconnectStrategy: (retries) => {
      return Math.min(retries * 100, 3000);
    }
  }
});

client.on("error", (error) => {
  console.error("Redis error:", error.message);
});

async function connectRedis() {
  await client.connect();
  console.log("Connected to Redis");
}

module.exports = { client, connectRedis };
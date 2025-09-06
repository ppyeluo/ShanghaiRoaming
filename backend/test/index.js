const Redis = require("ioredis");
const redis = new Redis(); // 默认连接 localhost:6379

async function test() {
  await redis.set("hello", "world");
  console.log(await redis.get("hello")); // 输出 "world"
}

test();
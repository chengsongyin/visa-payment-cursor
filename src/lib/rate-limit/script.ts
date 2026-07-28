/**
 * Lua script embedded for reliable bundling in Next.js (Node runtime).
 * Source of truth mirror: ./rate_limiter.lua (freeCodeCamp Redis+Lua pattern).
 */
export const RATE_LIMIT_LUA = `
local key = KEYS[1]
local limit = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local current = redis.call("get", key)

if current and tonumber(current) >= limit then
  return 0
else
  if current then
    redis.call("incr", key)
  else
    redis.call("set", key, 1, "EX", window)
  end
  return 1
end
`.trim();

-- Fixed-window counter rate limiter (atomic via Redis EVAL).
-- KEYS[1] = bucket key (e.g. rl:ip:203.0.113.10)
-- ARGV[1] = max requests in the window
-- ARGV[2] = window length in seconds
-- Returns: 1 allowed, 0 blocked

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

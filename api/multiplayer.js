const MAX_BODY_BYTES = 8192;
const MAX_PEERS = 32;
const MAX_ROOMS = 100;

const SYNC_SCRIPT = `
local peersKey = KEYS[1]
local chatKey = KEYS[2]
local seqKey = KEYS[3]
local roomsKey = KEYS[4]
local now = tonumber(ARGV[1])
local room = ARGV[2]
local id = ARGV[3]
local cursor = tonumber(ARGV[4]) or 0
local leaving = ARGV[5] == '1'
local poseJson = ARGV[6]
local messagesJson = ARGV[7]

redis.call('ZREMRANGEBYSCORE', roomsKey, '-inf', now - 60)
if not redis.call('ZSCORE', roomsKey, room) and redis.call('ZCARD', roomsKey) >= tonumber(ARGV[8]) then
  return '{"error":"room_limit"}'
end
redis.call('ZADD', roomsKey, now, room)

local entries = redis.call('HGETALL', peersKey)
local activeCount = 0
local currentChat = 0
local currentAlive = false
local peerRows = {}
for i = 1, #entries, 2 do
  local peerId = entries[i]
  local ok, peer = pcall(cjson.decode, entries[i + 1])
  if ok and type(peer) == 'table' and tonumber(peer.seen) and now - tonumber(peer.seen) <= 8 and type(peer.pose) == 'table' then
    activeCount = activeCount + 1
    if peerId == id then
      currentAlive = true
      currentChat = tonumber(peer.chat) or 0
    else
      table.insert(peerRows, cjson.encode({id = peerId, pose = peer.pose}))
    end
  else
    redis.call('HDEL', peersKey, peerId)
  end
end

if leaving then
  redis.call('HDEL', peersKey, id)
else
  local pose = cjson.decode(poseJson)
  if pose.active and not currentAlive and activeCount >= tonumber(ARGV[9]) then
    return '{"error":"room_full"}'
  end
  if pose.active then
    local messages = cjson.decode(messagesJson)
    if now - currentChat >= 0.5 then
      for _, message in ipairs(messages) do
        if type(message) == 'table' and message.kind == 'chat' and type(message.text) == 'string' then
          local seq = redis.call('INCR', seqKey)
          local record = cjson.encode({seq = seq, id = id, message = {kind = 'chat', text = string.sub(message.text, 1, 300)}})
          redis.call('ZADD', chatKey, seq, record)
          local count = redis.call('ZCARD', chatKey)
          if count > 100 then redis.call('ZREMRANGEBYRANK', chatKey, 0, count - 101) end
          currentChat = now
          break
        end
      end
    end
    redis.call('HSET', peersKey, id, cjson.encode({pose = pose, seen = now, chat = currentChat}))
  else
    redis.call('HDEL', peersKey, id)
  end
end

local messageRows = {}
local storedMessages = redis.call('ZRANGEBYSCORE', chatKey, '(' .. tostring(cursor), '+inf')
for _, value in ipairs(storedMessages) do
  local ok, message = pcall(cjson.decode, value)
  if ok and type(message) == 'table' and message.id ~= id then
    table.insert(messageRows, value)
  end
end
local latest = tonumber(redis.call('GET', seqKey)) or 0

redis.call('EXPIRE', peersKey, 60)
redis.call('EXPIRE', chatKey, 60)
redis.call('EXPIRE', seqKey, 604800)
redis.call('EXPIRE', roomsKey, 120)
return '{"peers":[' .. table.concat(peerRows, ',') .. '],"messages":[' .. table.concat(messageRows, ',') .. '],"cursor":' .. tostring(latest) .. '}'
`;

function reply(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.end(JSON.stringify(body));
}

function parseBody(req) {
  if (req.body !== undefined) {
    const body = typeof req.body === 'string' || Buffer.isBuffer(req.body)
      ? req.body.toString()
      : JSON.stringify(req.body);
    if (Buffer.byteLength(body) > MAX_BODY_BYTES) throw new RangeError('Body too large');
    return JSON.parse(body);
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new RangeError('Body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString()));
      } catch (error) {
        reject(error);
      }
    });
    req.on('error', reject);
  });
}

function validId(value, pattern) {
  return typeof value === 'string' && pattern.test(value);
}

function truncateUtf8(text, maxBytes) {
  let result = '';
  let size = 0;
  for (const character of text) {
    const characterSize = Buffer.byteLength(character);
    if (size + characterSize > maxBytes) break;
    result += character;
    size += characterSize;
  }
  return result;
}

function validate(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const {room, id} = body;
  if (!validId(room, /^[a-zA-Z0-9_-]{1,40}$/) || !validId(id, /^[a-zA-Z0-9-]{1,40}$/)) return null;
  if (body.leave === true) return {room, id, leave: true, cursor: 0, pose: {}, messages: []};

  const pose = body.pose;
  if (!pose || typeof pose !== 'object' || Array.isArray(pose)) return null;
  if (![pose.x, pose.y, pose.z, pose.ry].every(value => Number.isFinite(value) && Math.abs(value) < 10000)) return null;
  if (pose.gravity !== 1 && pose.gravity !== -1) return null;
  if (!validId(pose.charId, /^[a-zA-Z0-9_-]{1,40}$/) || !validId(pose.realm, /^[a-zA-Z0-9_-]{1,40}$/)) return null;
  if (pose.mount !== null && !validId(pose.mount, /^[a-zA-Z0-9 _-]{1,40}$/)) return null;
  if (typeof pose.active !== 'boolean' || typeof pose.parachute !== 'boolean') return null;

  const cursor = Number.isSafeInteger(body.cursor) && body.cursor >= 0 ? body.cursor : 0;
  const messages = Array.isArray(body.messages)
    ? body.messages.slice(0, 8)
      .filter(message => message && message.kind === 'chat' && typeof message.text === 'string')
      .map(message => ({kind: 'chat', text: truncateUtf8(message.text, 300)}))
    : [];
  return {
    room,
    id,
    leave: false,
    cursor,
    pose: {
      kind: 'pose',
      x: pose.x,
      y: pose.y,
      z: pose.z,
      ry: pose.ry,
      gravity: pose.gravity,
      charId: pose.charId,
      mount: pose.mount,
      parachute: pose.parachute,
      realm: pose.realm,
      active: pose.active
    },
    messages
  };
}

module.exports = async function multiplayer(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return reply(res, 405, {error: 'method_not_allowed'});
  }

  const origin = req.headers.origin;
  const host = req.headers.host;
  if (origin && host) {
    try {
      if (new URL(origin).host.toLowerCase() !== host.toLowerCase()) return reply(res, 403, {error: 'origin_not_allowed'});
    } catch {
      return reply(res, 403, {error: 'origin_not_allowed'});
    }
  }

  const length = Number(req.headers['content-length']);
  if (Number.isFinite(length) && length > MAX_BODY_BYTES) return reply(res, 413, {error: 'request_too_large'});

  let input;
  try {
    input = validate(await parseBody(req));
  } catch (error) {
    return reply(res, error instanceof RangeError ? 413 : 400, {error: 'invalid_request'});
  }
  if (!input) return reply(res, 400, {error: 'invalid_request'});

  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!redisUrl || !redisToken) return reply(res, 503, {error: 'multiplayer_storage_not_configured'});

  let baseUrl;
  try {
    const parsed = new URL(redisUrl);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.pathname !== '/' || parsed.search || parsed.hash) {
      throw new Error('Invalid URL');
    }
    baseUrl = parsed.href.replace(/\/+$/, '');
  } catch {
    return reply(res, 503, {error: 'multiplayer_storage_not_configured'});
  }

  const environment = process.env.VERCEL_ENV === 'preview' ? 'preview' : 'production';
  const prefix = 'weird-world:' + environment + ':3d:v2:' + input.room + ':';
  const now = Date.now() / 1000;
  const command = [
    'EVAL', SYNC_SCRIPT, 4,
    prefix + 'peers', prefix + 'chat', prefix + 'sequence', 'weird-world:' + environment + ':3d:v2:active-rooms',
    now, input.room, input.id, input.cursor, input.leave ? 1 : 0,
    JSON.stringify(input.pose), JSON.stringify(input.messages), MAX_ROOMS, MAX_PEERS
  ];

  try {
    const response = await fetch(baseUrl + '/pipeline', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + redisToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify([command]),
      signal: AbortSignal.timeout(4500)
    });
    if (!response.ok) throw new Error('Redis request failed');
    const results = await response.json();
    const result = Array.isArray(results) && results[0] && results[0].result;
    if (typeof result !== 'string') throw new Error('Unexpected Redis response');
    const data = JSON.parse(result);
    if (data.error === 'room_full') return reply(res, 409, {error: 'room_full'});
    if (data.error === 'room_limit') return reply(res, 429, {error: 'room_limit'});
    if (!Array.isArray(data.peers) || !Array.isArray(data.messages) || !Number.isSafeInteger(data.cursor)) {
      throw new Error('Invalid multiplayer state');
    }
    return reply(res, 200, data);
  } catch (error) {
    console.error('Vercel multiplayer storage request failed:', error.name || 'Error');
    return reply(res, 503, {error: 'multiplayer_storage_unavailable'});
  }
};

/**
 * `npm run dev:ai-stub`: a local stand-in for freellmapi on :3001, for
 * working on the interface without provider keys. It speaks the same
 * protocol, but its reviews are assembled by fixed rules — it is not an AI.
 * Point the server at it with:
 *
 *   FREELMAPI_BASE_URL=http://localhost:3001/v1
 *   FREELMAPI_API_KEY=freellmapi-dev-stub
 */
import { startFakeGateway } from '../server/testing/fakeGateway.js';

const gateway = await startFakeGateway({
  port: Number(process.env.STUB_PORT) || 3001,
  apiKey: process.env.STUB_API_KEY ?? 'freellmapi-dev-stub',
  chunkDelayMs: Number(process.env.STUB_CHUNK_DELAY_MS) || 45,
  chunkSize: 14
});

for (const fault of (process.env.STUB_FAULTS ?? '').split(',').filter(Boolean)) {
  if (fault === 'rate_limited') gateway.enqueue({ kind: 'rate_limited', retryAfterSeconds: 3 });
  else if (fault === 'exhausted')
    gateway.enqueue({ kind: 'rate_limited', retryAfterSeconds: 300 });
  else if (fault === 'upstream_error' || fault === 'drop' || fault === 'garbage') {
    gateway.enqueue({ kind: fault });
  }
}

console.log(`Gateway giả lập freellmapi đang chạy tại ${gateway.url}`);
console.log(
  `Khoá: ${gateway.apiKey} — nhận xét ở đây là văn mẫu theo quy tắc, không phải AI thật.`
);

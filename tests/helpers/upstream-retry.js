// CUIScan / CUIFirma / ANAF are free third-party services that now and then
// answer one request with an HTML page (HTTP 200, not JSON), a 429 or a 5xx.
// A single such answer used to fail the whole Tests workflow.
//
// This only waits and asks again. It never skips: if the service is still down
// after the last attempt the error is rethrown and the test fails, and any
// other error (including a failed assertion) is rethrown at once.
const UPSTREAM_ERROR = /non-JSON response|error: (408|429|5\d\d)|fetch failed|ETIMEDOUT|ECONNRESET|EAI_AGAIN|aborted|timed? ?out/i;

export const isUpstreamError = (err) => UPSTREAM_ERROR.test(String(err?.message ?? err));

export async function withUpstreamRetry(fn, {
  delaysMs = [5000, 15000, 30000],
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  log = console.warn,
} = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (attempt >= delaysMs.length || !isUpstreamError(err)) throw err;
      log(`upstream: ${err.message} - retry ${attempt + 1}/${delaysMs.length} in ${delaysMs[attempt]} ms`);
      await sleep(delaysMs[attempt]);
    }
  }
}

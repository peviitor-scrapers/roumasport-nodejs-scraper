import { jest } from '@jest/globals';
import { withUpstreamRetry } from '../helpers/upstream-retry.js';

const NON_JSON = 'CUIScan returned a non-JSON response (HTTP 200) - service likely down';

describe('withUpstreamRetry', () => {
  const setup = () => ({ delaysMs: [1, 2], sleep: jest.fn(async () => {}), log: jest.fn() });

  it('asks again after a non-JSON answer and returns the later result', async () => {
    const opts = setup();
    const fn = jest.fn().mockRejectedValueOnce(new Error(NON_JSON)).mockResolvedValue({ inactive: false });
    await expect(withUpstreamRetry(fn, opts)).resolves.toEqual({ inactive: false });
    expect(fn).toHaveBeenCalledTimes(2);
    expect(opts.sleep).toHaveBeenCalledWith(1);
  });

  it('still fails when the service stays down', async () => {
    const opts = setup();
    const fn = jest.fn().mockRejectedValue(new Error(NON_JSON));
    await expect(withUpstreamRetry(fn, opts)).rejects.toThrow(NON_JSON);
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it.each([
    'CUIScan returned no data',
    'CUIScan API error: 404',
    'expect(received).toBe(expected)',
  ])('does not retry "%s"', async (message) => {
    const opts = setup();
    const fn = jest.fn().mockRejectedValue(new Error(message));
    await expect(withUpstreamRetry(fn, opts)).rejects.toThrow(message);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(opts.sleep).not.toHaveBeenCalled();
  });
});

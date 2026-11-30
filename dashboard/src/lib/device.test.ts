import { beforeEach, describe, expect, it } from 'vitest';
import { browserFingerprint, deviceHeader, deviceId } from './device';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function clearCookie() {
  document.cookie = 'tpx_did=; Max-Age=0; Path=/';
}

describe('deviceId', () => {
  beforeEach(() => {
    localStorage.clear();
    clearCookie();
  });

  it('makes one ID and keeps it', () => {
    const id = deviceId();
    expect(id).toMatch(UUID);
    expect(deviceId()).toBe(id);
    expect(localStorage.getItem('tpx_device')).toBe(id);
    expect(document.cookie).toContain(`tpx_did=${id}`);
  });

  it('comes back from the cookie when storage is cleared, and from storage when the cookie is', () => {
    const id = deviceId();
    localStorage.clear();
    expect(deviceId()).toBe(id);
    clearCookie();
    expect(deviceId()).toBe(id);
    expect(document.cookie).toContain(`tpx_did=${id}`);
  });

  it('ignores a stored value that is not an ID', () => {
    localStorage.setItem('tpx_device', 'not-an-id');
    expect(deviceId()).toMatch(UUID);
  });
});

describe('deviceHeader', () => {
  it('is "<id>.<sha-256>" and stable across calls', async () => {
    const value = await deviceHeader();
    const [id, fp] = value.split('.');
    expect(id).toMatch(UUID);
    expect(fp).toMatch(/^[0-9a-f]{64}$/);
    expect(await browserFingerprint()).toBe(fp);
    expect(await deviceHeader()).toBe(value);
  });
});

import { urlBase64ToUint8Array } from './push-device.service';

describe('urlBase64ToUint8Array', () => {
  it('decodes URL-safe base64 without padding', () => {
    // "hi?>" → standard base64 "aGk/Pg==" → URL-safe "aGk_Pg"
    expect(Array.from(urlBase64ToUint8Array('aGk_Pg'))).toEqual([104, 105, 63, 62]);
  });

  it('gives a 65-byte key for a real VAPID public key length', () => {
    const key = 'B' + 'A'.repeat(86); // 87 chars of URL-safe base64 = 65 bytes
    expect(urlBase64ToUint8Array(key).length).toBe(65);
  });
});

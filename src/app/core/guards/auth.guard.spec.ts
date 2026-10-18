import { safeReturnUrl } from './auth.guard';

describe('safeReturnUrl', () => {
  it('keeps same-site paths with their query', () => {
    expect(safeReturnUrl('/go?app=verdiq&module=submissions')).toBe('/go?app=verdiq&module=submissions');
  });

  it('refuses anything that could leave the console', () => {
    for (const bad of ['https://evil.test', '//evil.test/x', '/\\evil.test', 'javascript:alert(1)', '', null, undefined]) {
      expect(safeReturnUrl(bad)).toBe('/');
    }
  });
});

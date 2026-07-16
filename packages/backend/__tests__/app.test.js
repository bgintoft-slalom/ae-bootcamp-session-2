const {
  isValidItemName,
  parseItemId,
  isValidDueDate,
  normalizeSortOption,
} = require('../src/app');

describe('Item validation helpers', () => {
  describe('isValidItemName', () => {
    it('returns true for non-empty strings', () => {
      expect(isValidItemName('Task name')).toBe(true);
    });

    it('returns false for empty, whitespace, or non-string values', () => {
      expect(isValidItemName('')).toBe(false);
      expect(isValidItemName('   ')).toBe(false);
      expect(isValidItemName(undefined)).toBe(false);
      expect(isValidItemName(null)).toBe(false);
      expect(isValidItemName(10)).toBe(false);
    });
  });

  describe('parseItemId', () => {
    it('parses valid numeric ids', () => {
      expect(parseItemId('12')).toBe(12);
      expect(parseItemId('007')).toBe(7);
    });

    it('returns null for invalid ids', () => {
      expect(parseItemId('abc')).toBeNull();
      expect(parseItemId(undefined)).toBeNull();
    });
  });

  describe('isValidDueDate', () => {
    it('returns true for valid YYYY-MM-DD dates and empty values', () => {
      expect(isValidDueDate('2026-08-25')).toBe(true);
      expect(isValidDueDate('')).toBe(true);
      expect(isValidDueDate(null)).toBe(true);
      expect(isValidDueDate(undefined)).toBe(true);
    });

    it('returns false for malformed date values', () => {
      expect(isValidDueDate('08-25-2026')).toBe(false);
      expect(isValidDueDate('not-a-date')).toBe(false);
      expect(isValidDueDate(123)).toBe(false);
    });

    it('returns false for impossible calendar dates that Date would silently roll over', () => {
      expect(isValidDueDate('2026-02-31')).toBe(false);
      expect(isValidDueDate('2026-13-01')).toBe(false);
      expect(isValidDueDate('2026-04-31')).toBe(false);
    });

    it('returns true for a valid leap day', () => {
      expect(isValidDueDate('2028-02-29')).toBe(true);
    });

    it('returns false for a non-leap-year Feb 29', () => {
      expect(isValidDueDate('2026-02-29')).toBe(false);
    });
  });

  describe('normalizeSortOption', () => {
    it('accepts known sort options', () => {
      expect(normalizeSortOption('default')).toBe('default');
      expect(normalizeSortOption('dueDateAsc')).toBe('dueDateAsc');
      expect(normalizeSortOption('createdAtDesc')).toBe('createdAtDesc');
      expect(normalizeSortOption('nameAsc')).toBe('nameAsc');
    });

    it('defaults to default when option is unknown', () => {
      expect(normalizeSortOption('custom')).toBe('default');
      expect(normalizeSortOption(undefined)).toBe('default');
    });
  });
});
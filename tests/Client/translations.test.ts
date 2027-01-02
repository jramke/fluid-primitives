import { describe, expect, test } from 'vitest';
import { fillPlaceholders } from '../../Resources/Private/Client';

describe('translations', () => {
    test('fills a placeholder with its value as written, and leaves one without a value in place', () => {
        expect(fillPlaceholders('%a%-%a%-%b%-%c%', { a: 1, b: 'x$&', c: undefined })).toBe(
            '1-1-x$&-'
        );
        expect(fillPlaceholders('100% of %missing%', {})).toBe('100% of %missing%');
    });
});

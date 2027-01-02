import type { PlaceholderValues } from 'html-primitives';

/**
 * Replaces every `%name%` in `text` with the value of `name`. A placeholder without a value is left
 * as written, so a typo stays visible.
 *
 * @param text - The text with its placeholders.
 * @param values - The values by placeholder name.
 * @example
 * fillPlaceholders('Preview of %fileName%', { fileName: 'a.png' }); // 'Preview of a.png'
 */
export function fillPlaceholders(text: string, values: PlaceholderValues): string {
    return text.replace(/%(\w+)%/g, (placeholder, name: string) =>
        name in values ? String(values[name] ?? '') : placeholder
    );
}

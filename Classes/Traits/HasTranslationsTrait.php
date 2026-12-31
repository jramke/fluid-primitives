<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Traits;

use Jramke\FluidPrimitives\Service\TranslatorService;
use Jramke\FluidPrimitives\Utility\Typed;
use Psr\Http\Message\ServerRequestInterface;

/**
 * Shared by Context classes that expose a `translations` prop overridable per-instance, merged over
 * localized defaults resolved through {@see TranslatorService}.
 *
 * The abstract methods below are this trait's explicit contract with whatever class uses it - `get()`
 * and `getRequest()` are already satisfied by extending `AbstractComponentContext`; `getTranslator()`
 * additionally needs a one-line implementation returning the using class's own constructor-injected
 * `TranslatorService`, since a trait cannot receive its own dependency-injected instance.
 */
trait HasTranslationsTrait
{
    abstract protected function getTranslator(): TranslatorService;

    abstract public function get(string $key): mixed;

    abstract public function getRequest(): ServerRequestInterface;

    /**
     * An override of a translation with one text per case replaces the cases it names, a single text
     * replaces all of them.
     *
     * @param array<string, string|array<string, string>> $translationKeysByPropertyName Maps the returned
     *   array's keys to their locallang translation key, e.g. ['triggerLabel' => 'combobox.triggerLabel'],
     *   or to one key per case, e.g. ['triggerLabel' => ['idle' => '...', 'copied' => '...']].
     */
    protected function translationsWithDefaults(array $translationKeysByPropertyName): array
    {
        $overrides = Typed::arrayOrNull($this->get('translations')) ?? [];

        $translate = fn(string $key): ?string => $this->getTranslator()->translate($key, $this->getRequest());

        $translations = [];
        foreach ($translationKeysByPropertyName as $propertyName => $translationKey) {
            $translations[$propertyName] = is_array($translationKey)
                ? array_map($translate, $translationKey)
                : $translate($translationKey);
        }

        // @mago-expect analysis:mixed-assignment
        foreach ($overrides as $propertyName => $override) {
            // @mago-expect analysis:mixed-assignment
            $default = $translations[$propertyName] ?? null;
            $translations[$propertyName] = is_array($default) && is_array($override)
                ? array_merge($default, $override)
                : $override;
        }

        return $translations;
    }

    /**
     * The text of one case, for the first render. The client picks it the same way: a single text covers
     * every case, and `other` the ones without a text of their own.
     */
    protected function translationOfCase(mixed $translation, string $case): string
    {
        if (is_array($translation)) {
            // @mago-expect analysis:mixed-assignment
            $translation = $translation[$case] ?? $translation['other'] ?? null;
        }

        return Typed::string($translation);
    }
}

<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Service;

use Jramke\FluidPrimitives\Contexts\ComponentContextInterface;
use Jramke\FluidPrimitives\Utility\EnumUtility;
use Jramke\FluidPrimitives\Utility\FirstStateRule;
use Jramke\FluidPrimitives\Utility\Typed;

/**
 * The state a part has before the client hydrates it, such as `hidden` for the content of a closed
 * accordion item. It comes from the contract of html-primitives, whose rules are made from the Zag.js
 * machines, so a primitive does not repeat their logic. `npm run first-state` copies the rules.
 *
 * @internal
 *
 * @phpstan-import-type When from FirstStateRule
 * @phpstan-type Rule array{value?: string, off?: string, when?: When, oneOf?: list<array{value: string, when: When}>}
 * @phpstan-type Contract array<string, array{defaults?: array<string, mixed>, parts: array<string, array<string, Rule>>}>
 */
final class FirstStateService
{
    /** @var Contract|null */
    private static ?array $contract = null;

    /**
     * @param ComponentContextInterface|null $context `null` for a part outside of its root
     * @param string $component The camelCase base name.
     * @param array<string, mixed> $item The value of the item and its other arguments: `disabled`, …
     * @return array<string, string|bool|null> By attribute, `null` for one the state leaves out
     */
    public static function getAttributes(
        ?ComponentContextInterface $context,
        string $component,
        string $part,
        array $item,
    ): array {
        $rules = self::contract()[$component]['parts'][$part] ?? [];

        $defaults = self::contract()[$component]['defaults'] ?? [];
        // as in a template: a context can compute a prop with a `getX()`
        $get = static fn(string $name): mixed => EnumUtility::normalize(
            $context instanceof \ArrayAccess ? $context[$name] : $context?->get($name),
        );
        // `open` is the prop `open`, else `defaultOpen`, else what the machine takes for a prop nobody passes
        $prop = static fn(string $name): mixed => (
            $get($name) ?? $get('default' . ucfirst($name)) ?? $defaults[$name] ?? $defaults['default' .
            ucfirst($name)] ?? null
        );

        $attributes = [];
        foreach ($rules as $name => $rule) {
            $attributes[$name] = $rule['off'] ?? null;
            foreach ($rule['oneOf'] ?? [$rule] as $option) {
                if (FirstStateRule::isOn($option['when'] ?? [], $prop, $item)) {
                    $attributes[$name] = $option['value'] ?? true;
                    break;
                }
            }
        }

        // the one value the contract leaves to the server
        if (($attributes['hidden'] ?? null) === true && Typed::bool($get('hiddenUntilFound'))) {
            $attributes['hidden'] = 'until-found';
        }

        return $attributes;
    }

    /**
     * @return Contract
     */
    private static function contract(): array
    {
        if (self::$contract === null) {
            /** @var Contract $contract */
            $contract = json_decode(
                (string)file_get_contents(__DIR__ . '/../../Resources/Private/Contract/first-state.json'),
                associative: true,
                flags: JSON_THROW_ON_ERROR,
            );
            self::$contract = $contract;
        }

        return self::$contract;
    }
}

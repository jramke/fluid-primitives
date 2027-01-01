<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Types;

/**
 * The `.d.ts` file with the props of components, as the `HydrationProps` of `fluid-primitives`. Prettier leaves it
 * alone, so that it only differs from a new one when a prop changed.
 */
final readonly class TypesFile
{
    /** @param array<string, array<string, array{type: string, optional: bool}>> $components by mount name */
    public static function render(array $components): string
    {
        ksort($components);
        $props = TypeScriptTypes::object(array_map(static fn(array $component): array => [
            'type' => TypeScriptTypes::object($component),
            'optional' => false,
        ], $components));
        $interface = str_replace("\n", replace: "\n    ", subject: "interface HydrationProps {$props}");

        return <<<TS
        // Written by `vendor/bin/typo3 ui:types`, which overwrites every change.
        // prettier-ignore
        import 'fluid-primitives';

        // prettier-ignore
        declare module 'fluid-primitives' {
            {$interface}
        }

        TS;
    }
}

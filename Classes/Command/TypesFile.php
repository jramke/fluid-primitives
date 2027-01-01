<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Command;

/**
 * The `.d.ts` file of {@see ComponentTypesCommand}: a TypeScript namespace per PHP namespace for the
 * classes, and the components in the `HydrationProps` of `fluid-primitives`.
 */
final readonly class TypesFile
{
    private const string HASH = 'Hash: ';

    /**
     * @param array<string, array<string, array{type: string, optional: bool}>> $components by mount name
     * @param array<class-string, string> $classes
     */
    public static function render(array $components, array $classes): string
    {
        $blocks = ["export {};\n"];
        if ($classes !== []) {
            $blocks[] = self::block('declare global', self::namespaces($classes));
        }
        if ($components !== []) {
            $props = [];
            foreach ($components as $name => $component) {
                $props[$name] = ['type' => TypeScriptSyntax::object($component), 'optional' => false];
            }
            $blocks[] = self::block(
                "declare module 'fluid-primitives'",
                'interface HydrationProps ' . TypeScriptSyntax::object($props) . "\n",
            );
        }
        $body = implode("\n", $blocks);

        return (
            "// Written by `vendor/bin/typo3 ui:types`, which overwrites every change.\n// " .
            self::HASH .
            hash('xxh128', $body) .
            "\n\n" .
            $body
        );
    }

    /** The hash of what was generated: a formatter can change the rest of the file, `--check` still knows it. */
    public static function hashOf(string $file): ?string
    {
        return preg_match('/' . self::HASH . '(\w+)/', $file, $matches) === 1 ? $matches[1] : null;
    }

    /** @param array<class-string, string> $classes */
    private static function namespaces(array $classes): string
    {
        $types = [];
        foreach ($classes as $class => $type) {
            $name = TypeScriptSyntax::nameOf($class);
            $lastDot = strrpos($name, needle: '.');
            $namespace = $lastDot === false ? '' : substr($name, offset: 0, length: $lastDot);
            $types[$namespace][] =
                'type ' . ($lastDot === false ? $name : substr($name, $lastDot + 1)) . " = {$type};\n";
        }

        $blocks = [];
        foreach ($types as $namespace => $declarations) {
            $content = implode('', $declarations);
            $blocks[] = $namespace === '' ? $content : self::block('namespace ' . $namespace, $content);
        }

        return implode('', $blocks);
    }

    private static function block(string $head, string $content): string
    {
        $indented = preg_replace('/^(?=.)/m', replacement: '    ', subject: $content);

        return "{$head} {\n{$indented}}\n";
    }
}

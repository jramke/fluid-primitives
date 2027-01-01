<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Command;

use ReflectionEnum;
use ReflectionEnumBackedCase;
use UnitEnum;

/** How {@see TypeScriptTypes} and {@see TypesFile} spell things in TypeScript. */
final readonly class TypeScriptSyntax
{
    /** What only the running page knows the shape of. */
    public const string ANY = 'any';

    /** The name a class has in TypeScript, `App.Dto.Coordinates` for `App\Dto\Coordinates`. */
    public static function nameOf(string $class): string
    {
        return str_replace('\\', replace: '.', subject: $class);
    }

    /** From `globalThis`, as a namespace such as `Acme.Acme.Dto` has an `Acme` of its own. */
    public static function reference(string $class): string
    {
        return 'globalThis.' . self::nameOf($class);
    }

    /** @param array<array-key, array{type: string, optional: bool}> $properties */
    public static function object(array $properties): string
    {
        $lines = '';
        foreach ($properties as $name => $property) {
            $name = (string)$name;
            $key = preg_match('/^[a-z_$][\w$]*$/i', $name) === 1 ? $name : self::quote($name);
            $lines .= "\n" . $key . ($property['optional'] ? '?' : '') . ': ' . $property['type'] . ';';
        }

        return $lines === '' ? '{}' : '{' . str_replace("\n", replace: "\n    ", subject: $lines) . "\n}";
    }

    /** @param list<array{type: string, optional: bool}> $items */
    public static function tuple(array $items): string
    {
        $types = array_map(
            static fn(array $item): string => self::grouped($item['type']) . ($item['optional'] ? '?' : ''),
            $items,
        );

        return '[' . implode(', ', $types) . ']';
    }

    /**
     * The values of an enum, or the names of one without values.
     *
     * @param ReflectionEnum<UnitEnum> $enum
     */
    public static function enum(ReflectionEnum $enum): string
    {
        $literals = [];
        foreach ($enum->getCases() as $case) {
            $value = $case instanceof ReflectionEnumBackedCase ? $case->getBackingValue() : $case->getName();
            $literals[] = is_string($value) ? self::quote($value) : (string)$value;
        }

        return $literals === [] ? 'never' : implode(' | ', $literals);
    }

    /** A type that something follows, such as `[]`. */
    public static function grouped(string $type): string
    {
        return str_contains($type, ' | ') ? "({$type})" : $type;
    }

    public static function quote(string $text): string
    {
        $json = json_encode($text, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);

        return (
            "'" . str_replace(['\\"', "'"], replace: ['"', "\\'"], subject: substr($json, offset: 1, length: -1)) . "'"
        );
    }
}

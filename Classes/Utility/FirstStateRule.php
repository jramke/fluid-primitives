<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Utility;

/**
 * Whether a condition of the contract of html-primitives holds for the props of a component and the
 * arguments of an item. The docs of html-primitives describe every kind of condition.
 *
 * @internal
 *
 * @phpstan-type Condition array{any?: list<array<string, mixed>>, all?: list<array<string, mixed>>, item?: string, prop?: string, length?: string, valueIn?: string, is?: string|int|float|false, not?: bool, above?: string|int|float, atLeast?: string|int|float, below?: string|int|float, atMost?: string|int|float}
 * @phpstan-type When array{any?: list<Condition>, all?: list<Condition>}
 */
final class FirstStateRule
{
    private const array COMPARISONS = ['above', 'atLeast', 'below', 'atMost'];

    /**
     * @param When $when
     * @param \Closure(string): mixed $prop
     * @param array<string, mixed> $item
     */
    public static function isOn(array $when, \Closure $prop, array $item): bool
    {
        // the first condition that holds decides `any`, the first that does not decides `all`
        $isAny = array_key_exists('any', $when);
        foreach ($when['any'] ?? $when['all'] ?? [] as $condition) {
            if (self::holds($condition, $prop, $item) === $isAny) {
                return $isAny;
            }
        }

        return !$isAny;
    }

    /**
     * @param Condition $condition
     * @param \Closure(string): mixed $prop
     * @param array<string, mixed> $item
     */
    private static function holds(array $condition, \Closure $prop, array $item): bool
    {
        if (array_key_exists('any', $condition) || array_key_exists('all', $condition)) {
            /** @var When $group */
            $group = $condition;
            return self::isOn($group, $prop, $item);
        }

        foreach (self::COMPARISONS as $operator) {
            if (array_key_exists($operator, $condition)) {
                return self::compares($operator, $condition, $prop, $item);
            }
        }

        if (array_key_exists('valueIn', $condition)) {
            $holds =
                ($item['value'] ?? null) !== null &&
                in_array(
                    Typed::string($item['value']),
                    array_map(Typed::string(...), (array)$prop($condition['valueIn'])),
                    strict: true,
                );

            return $holds !== ($condition['not'] ?? false);
        }

        // an item that does not say takes the prop, if the condition names one
        // @mago-expect analysis:mixed-assignment
        $value =
            $item[$condition['item'] ?? ''] ??
            (array_key_exists('prop', $condition) ? $prop($condition['prop']) : null);
        $holds = array_key_exists('is', $condition)
            ? $value === $condition['is']
            : !in_array($value, [null, false, '', []], strict: true);

        return $holds !== ($condition['not'] ?? false);
    }

    /**
     * @param Condition $condition
     * @param \Closure(string): mixed $prop
     * @param array<string, mixed> $item
     */
    private static function compares(string $operator, array $condition, \Closure $prop, array $item): bool
    {
        // @mago-expect analysis:mixed-assignment
        $value = match (true) {
            array_key_exists('length', $condition) => $prop($condition['length']),
            array_key_exists('prop', $condition) => $prop($condition['prop']),
            default => $item[$condition['item'] ?? ''] ?? null,
        };
        if (array_key_exists('length', $condition)) {
            // in UTF-16 units, as JavaScript counts: an emoji is two
            $value = is_array($value)
                ? count($value)
                : intdiv(strlen((string)mb_convert_encoding(Typed::string($value), 'UTF-16LE', 'UTF-8')), 2);
        }
        // the name of a prop, or a number
        $limit = $condition[$operator] ?? null;
        // @mago-expect analysis:mixed-assignment
        $limit = is_string($limit) ? $prop($limit) : $limit;

        return (
            is_numeric($value) &&
            is_numeric($limit) &&
            match ($operator) {
                'above' => $value > $limit,
                'atLeast' => $value >= $limit,
                'below' => $value < $limit,
                default => $value <= $limit,
            }
        );
    }
}

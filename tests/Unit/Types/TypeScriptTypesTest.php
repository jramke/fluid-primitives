<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Tests\Unit\Types;

use DateTimeImmutable;
use Jramke\FluidPrimitives\Enum\Orientation;
use Jramke\FluidPrimitives\Exception\ExceptionInterface;
use Jramke\FluidPrimitives\Tests\Fixtures\ClientTypesDto\Coordinates;
use Jramke\FluidPrimitives\Tests\Fixtures\ClientTypesDto\Store;
use Jramke\FluidPrimitives\Tests\Fixtures\ClientTypesDto\UndocumentedPayload;
use Jramke\FluidPrimitives\Tests\Fixtures\PrivateStateObject;
use Jramke\FluidPrimitives\Tests\TestCase;
use Jramke\FluidPrimitives\Types\TypeScriptTypes;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\Test;
use Random\IntervalBoundary;

final class TypeScriptTypesTest extends TestCase
{
    /** @return iterable<string, array{string, string}> */
    public static function types(): iterable
    {
        yield "Fluid's own names" => ['boolean|integer|double', 'boolean | number'];
        yield 'nullable' => ['?string', 'string | null'];
        // the shape of each is only known at runtime, or there is none
        foreach ([
            'mixed',
            'array',
            '?array',
            'object',
            'iterable',
            'countable',
            'array|string[]',
            'callable',
            DateTimeImmutable::class,
            'DateTimeInterface|string',
            'string|App\\NotInstalled',
            ExceptionInterface::class,
            UndocumentedPayload::class,
            PrivateStateObject::class,
        ] as $type) {
            yield $type => [$type, 'any'];
        }

        // JSON writes an array for a list and for what `T[]` promises, an object for string keys, and either for ints
        yield 'T[]' => ['string[]', 'string[]'];
        yield 'list of a union' => ['list<string|int>', '(number | string)[]'];
        yield 'nested list' => ['float[][]', 'number[][]'];
        yield 'map' => ['array<string, int>', 'Record<string, number>'];
        yield 'int keys' => ['array<int, string>', 'Record<number, string>'];
        yield 'tuple' => ['array{string, int|null}', '[string, number | null]'];
        yield 'list with an optional item' => [
            'array{0?: int, 1: string}',
            <<<'TS'
            {
                "0"?: number;
                "1": string;
            }
            TS,
        ];
        yield 'shape' => [
            "array{id: int, 'say \"hi\"': int, 'data-x'?: array{a: bool}}",
            <<<'TS'
            {
                "data-x"?: {
                    a: boolean;
                };
                id: number;
                "say \"hi\"": number;
            }
            TS,
        ];

        yield 'enum' => [Orientation::class, '"horizontal" | "vertical"'];
        yield 'enum without values' => [
            IntervalBoundary::class,
            '"ClosedOpen" | "ClosedClosed" | "OpenClosed" | "OpenOpen"',
        ];
        yield 'class with jsonSerialize()' => [
            '\\' . Coordinates::class,
            <<<'TS'
            {
                label?: string;
                lat: number;
                lng: number;
            }
            TS,
        ];
        // `openedOn` is a class of PHP, the one of `badge` is not installed, and `parent` is a Store again
        yield 'class with public properties' => [
            Store::class,
            <<<'TS'
            {
                name: string;
                phone: string | null;
                openOn: ("mo" | "Sunday's")[];
                position: {
                    label?: string;
                    lat: number;
                    lng: number;
                };
                openedOn: any;
                badge: any;
                parent: any;
            }
            TS,
        ];
    }

    #[Test]
    #[DataProvider('types')]
    public function writesWhatTheValueIsAsJson(string $type, string $expected): void
    {
        $this->assertSame($expected, (new TypeScriptTypes())->typeOf($type));
    }
}

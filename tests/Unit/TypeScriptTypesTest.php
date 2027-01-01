<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Tests\Unit;

use DateTimeImmutable;
use Jramke\FluidPrimitives\Command\TypeScriptTypes;
use Jramke\FluidPrimitives\Enum\Orientation;
use Jramke\FluidPrimitives\Exception\ExceptionInterface;
use Jramke\FluidPrimitives\Tests\Fixtures\ClientTypesDto\Coordinates;
use Jramke\FluidPrimitives\Tests\Fixtures\ClientTypesDto\Counter;
use Jramke\FluidPrimitives\Tests\Fixtures\ClientTypesDto\Labels;
use Jramke\FluidPrimitives\Tests\Fixtures\ClientTypesDto\UndocumentedPayload;
use Jramke\FluidPrimitives\Tests\Fixtures\ClientTypesDto\Uninstalled;
use Jramke\FluidPrimitives\Tests\Fixtures\PrivateStateObject;
use Jramke\FluidPrimitives\Tests\TestCase;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\Test;
use Random\IntervalBoundary;

final class TypeScriptTypesTest extends TestCase
{
    private const string COORDINATES = 'globalThis.Jramke.FluidPrimitives.Tests.Fixtures.ClientTypesDto.Coordinates';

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
            Uninstalled::class,
        ] as $type) {
            yield $type => [$type, 'any'];
        }

        // JSON writes an array for a list and for what `T[]` promises, an object for string keys, and either for ints
        yield 'T[]' => ['string[]', 'string[]'];
        yield 'list of a union' => ['list<string|int>', '(number | string)[]'];
        yield 'nested list' => ['float[][]', 'number[][]'];
        yield 'map' => ['array<string, int>', '{ [key: string]: number }'];
        yield 'int keys' => ['array<int, string>', '{ [key: number]: string }'];
        yield 'tuple' => ['array{string, int|null}', '[string, (number | null)]'];
        yield 'shape' => [
            "array{id: int, 'say \"hi\"': int, 'data-x'?: array{a: bool}}",
            "{\n    'data-x'?: {\n        a: boolean;\n    };\n    id: number;\n    'say \"hi\"': number;\n}",
        ];

        yield 'class' => [Coordinates::class . '[]', self::COORDINATES . '[]'];
        yield 'class in a docblock with a leading backslash' => ['\\' . Coordinates::class, self::COORDINATES];
    }

    #[Test]
    #[DataProvider('types')]
    public function writesWhatTheValueIsAsJson(string $type, string $expected): void
    {
        $this->assertSame($expected, (new TypeScriptTypes())->typeOf($type));
    }

    /** @return iterable<string, array{class-string, string}> */
    public static function classes(): iterable
    {
        yield 'what a documented jsonSerialize() returns' => [Labels::class, '{ [key: string]: string }'];
        yield 'a jsonSerialize() that says nothing' => [UndocumentedPayload::class, 'any'];
        yield 'the public properties' => [
            Counter::class,
            "{\n    count: number | null;\n    flags: { [key: string]: boolean };\n    untyped: any;\n}",
        ];
        yield 'the values of an enum' => [Orientation::class, "'horizontal' | 'vertical'"];
        yield 'the names of an enum without values' => [
            IntervalBoundary::class,
            "'ClosedOpen' | 'ClosedClosed' | 'OpenClosed' | 'OpenOpen'",
        ];
        // what an implementation sends is only known at runtime
        yield 'an interface' => [ExceptionInterface::class, 'any'];
        yield 'only private state' => [PrivateStateObject::class, 'any'];
    }

    /** @param class-string $class */
    #[Test]
    #[DataProvider('classes')]
    public function writesTheShapeAnObjectHasAsJson(string $class, string $expected): void
    {
        $types = new TypeScriptTypes();
        $types->typeOf($class);

        $this->assertSame($expected, $types->getClasses()[$class]);
    }
}

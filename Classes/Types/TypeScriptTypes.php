<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Types;

use Jramke\FluidPrimitives\Domain\Dto\ListCollection;
use JsonSerializable;
use ReflectionClass;
use ReflectionEnum;
use ReflectionEnumBackedCase;
use ReflectionEnumUnitCase;
use ReflectionMethod;
use ReflectionProperty;
use Reflector;
use Symfony\Component\TypeInfo\Exception\ExceptionInterface as TypeInfoException;
use Symfony\Component\TypeInfo\Type;
use Symfony\Component\TypeInfo\Type\ArrayShapeType;
use Symfony\Component\TypeInfo\Type\BuiltinType;
use Symfony\Component\TypeInfo\Type\CollectionType;
use Symfony\Component\TypeInfo\Type\GenericType;
use Symfony\Component\TypeInfo\Type\ObjectType;
use Symfony\Component\TypeInfo\Type\UnionType;
use Symfony\Component\TypeInfo\Type\WrappingTypeInterface;
use Symfony\Component\TypeInfo\TypeIdentifier;
use Symfony\Component\TypeInfo\TypeResolver\TypeResolver;

/**
 * Writes what a value of a PHP type is as JSON in TypeScript, as
 * {@see \Jramke\FluidPrimitives\Service\Component\ClientPropValueResolver} sends it: an enum is its value, a
 * `JsonSerializable` object what it returns, any other object its public properties. What PHP does not say is `any`.
 */
// @mago-expect lint:kan-defect
final class TypeScriptTypes
{
    private const string ANY = 'any';

    private readonly TypeResolver $typeResolver;

    /** @var list<class-string> */
    private array $surroundingClasses = [];

    public function __construct()
    {
        $this->typeResolver = TypeResolver::create();
    }

    /** @param string|Reflector $type what an `ui:prop type` takes, or a method or property, whose docblock counts */
    public function typeOf(string|Reflector $type, bool $withoutNull = false): string
    {
        try {
            return $this->write($this->typeResolver->resolve($type), $withoutNull);
        } catch (TypeInfoException) {
            // neither a declared type nor a docblock, or a class that does not exist
            return self::ANY;
        }
    }

    /** @param array<array-key, array{type: string, optional: bool}> $properties */
    public static function object(array $properties): string
    {
        $lines = '';
        foreach ($properties as $name => $property) {
            $key = preg_match('/^[a-z_$][\w$]*$/i', (string)$name) === 1 ? $name : self::literal((string)$name);
            $lines .= "\n" . $key . ($property['optional'] ? '?' : '') . ': ' . $property['type'] . ';';
        }

        return $lines === '' ? '{}' : '{' . str_replace("\n", replace: "\n    ", subject: $lines) . "\n}";
    }

    private function write(Type $type, bool $withoutNull = false): string
    {
        return match (true) {
            $type instanceof UnionType => $this->union($type, $withoutNull),
            $type instanceof ArrayShapeType => $this->arrayShape($type),
            $type instanceof CollectionType => $this->collection($type),
            $type instanceof WrappingTypeInterface => $this->write($type->getWrappedType()),
            $type instanceof ObjectType => $this->class($type->getClassName()),
            $type instanceof BuiltinType => match ($type->getTypeIdentifier()) {
                TypeIdentifier::INT, TypeIdentifier::FLOAT => 'number',
                TypeIdentifier::STRING => 'string',
                TypeIdentifier::BOOL => 'boolean',
                TypeIdentifier::TRUE => 'true',
                TypeIdentifier::FALSE => 'false',
                TypeIdentifier::NULL => 'null',
                default => self::ANY,
            },
            default => self::ANY,
        };
    }

    private function union(UnionType $union, bool $withoutNull): string
    {
        $types = array_map(
            $this->write(...),
            array_filter(
                $union->getTypes(),
                static fn(Type $type): bool => !$type->isIdentifiedBy(TypeIdentifier::NULL),
            ),
        );
        if (in_array(self::ANY, $types, strict: true)) {
            return self::ANY;
        }

        return implode(' | ', [...array_unique($types), ...($union->isNullable() && !$withoutNull ? ['null'] : [])]);
    }

    private function arrayShape(ArrayShapeType $type): string
    {
        $shape = array_map(fn(array $item): array => [
            'type' => $this->write($item['type']),
            'optional' => $item['optional'],
        ], $type->getShape());
        // a list that leaves out an item is an object in JSON
        if (!array_is_list($shape) || in_array(true, array_column($shape, 'optional'), strict: true)) {
            return self::object($shape);
        }

        return '[' . implode(', ', array_column($shape, 'type')) . ']';
    }

    private function collection(CollectionType $type): string
    {
        // a class that can be iterated is a collection for type-info too, JSON has the object
        $base = $type->getWrappedType();
        $base = $base instanceof GenericType ? $base->getWrappedType() : $base;
        if ($base instanceof ObjectType) {
            return $this->class($base->getClassName());
        }

        $value = $this->write($type->getCollectionValueType());
        if ($value === self::ANY) {
            return self::ANY;
        }

        return match ((string)$type->getCollectionKeyType()) {
            'string' => "Record<string, {$value}>",
            // JSON has an array or an object, depending on the keys. A `list<T>` is always an array.
            'int' => $type->isList() ? $this->grouped($value) . '[]' : "Record<number, {$value}>",
            default => $this->grouped($value) . '[]',
        };
    }

    private function class(string $class): string
    {
        if ($class === ListCollection::class) {
            return "import('fluid-primitives').CollectionWire<any>";
        }
        if (enum_exists($class)) {
            return implode(' | ', array_map(static fn(ReflectionEnumUnitCase $case): string => self::literal(
                $case instanceof ReflectionEnumBackedCase ? $case->getBackingValue() : $case->getName(),
            ), (new ReflectionEnum($class))->getCases()));
        }
        // an interface or a class of PHP such as `DateTime`
        if (!class_exists($class) || (new ReflectionClass($class))->isInternal()) {
            return self::ANY;
        }
        // a class that contains itself
        if (in_array($class, $this->surroundingClasses, strict: true)) {
            return self::ANY;
        }

        $inside = clone $this;
        $inside->surroundingClasses[] = $class;
        if (is_subclass_of($class, JsonSerializable::class)) {
            return $inside->typeOf(new ReflectionMethod($class, 'jsonSerialize'));
        }

        $properties = [];
        foreach ((new ReflectionClass($class))->getProperties(ReflectionProperty::IS_PUBLIC) as $property) {
            if ($property->isStatic()) {
                continue;
            }
            $properties[$property->getName()] = ['type' => $inside->typeOf($property), 'optional' => false];
        }

        return $properties === [] ? self::ANY : self::object($properties);
    }

    private static function literal(string|int $value): string
    {
        return json_encode($value, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    }

    /** A type that something follows, such as `[]`. */
    private function grouped(string $type): string
    {
        return str_contains($type, ' | ') ? "({$type})" : $type;
    }
}

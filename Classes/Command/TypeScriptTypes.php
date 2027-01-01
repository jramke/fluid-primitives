<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Command;

use Error;
use Jramke\FluidPrimitives\Domain\Dto\ListCollection;
use ReflectionClass;
use ReflectionEnum;
use ReflectionMethod;
use Reflector;
use Symfony\Component\TypeInfo\Exception\ExceptionInterface as TypeInfoException;
use Symfony\Component\TypeInfo\Type;
use Symfony\Component\TypeInfo\Type\ArrayShapeType;
use Symfony\Component\TypeInfo\Type\BuiltinType;
use Symfony\Component\TypeInfo\Type\CollectionType;
use Symfony\Component\TypeInfo\Type\ObjectType;
use Symfony\Component\TypeInfo\Type\UnionType;
use Symfony\Component\TypeInfo\Type\WrappingTypeInterface;
use Symfony\Component\TypeInfo\TypeIdentifier;
use Symfony\Component\TypeInfo\TypeResolver\TypeResolver;

/**
 * Writes the TypeScript type of what a value of a PHP type is as JSON, by the rule
 * {@see \Jramke\FluidPrimitives\Service\Component\ClientPropValueResolver} applies to the values: an enum is
 * its value, a `JsonSerializable` object what it returns, any other object its public properties. What PHP does
 * not say is `any`. A class is written by name, and its own type collected, so create one instance per run.
 */
// @mago-expect lint:kan-defect
final class TypeScriptTypes
{
    private readonly TypeResolver $typeResolver;

    /** @var array<class-string, string> */
    private array $classes = [];

    /** @var list<string> */
    private array $untyped = [];

    public function __construct()
    {
        $this->typeResolver = TypeResolver::create();
    }

    /**
     * @param string|Reflector $type what an `ui:prop type` takes, or a method or property, whose docblock counts
     * @param bool $withoutNull for a prop that is left out instead of `null`
     */
    public function typeOf(string|Reflector $type, bool $withoutNull = false): string
    {
        try {
            // Fluid's `countable` is no PHP type but the name of an interface
            $resolved = $this->typeResolver->resolve($type === 'countable' ? 'mixed' : $type);

            // @mago-expect analysis:avoid-catching-error
        } catch (TypeInfoException|Error) {
            // neither a declared type nor a docblock, or a class of a package that is not installed
            return TypeScriptSyntax::ANY;
        }

        return $this->write($resolved, $withoutNull);
    }

    /**
     * The type of every class, enum and interface the types referred to, by class name.
     *
     * @return array<class-string, string>
     */
    public function getClasses(): array
    {
        ksort($this->classes);

        return $this->classes;
    }

    /**
     * The classes, and the properties of classes, that became `any`.
     *
     * @return list<string>
     */
    public function getUntyped(): array
    {
        return [...array_keys($this->classes, TypeScriptSyntax::ANY, strict: true), ...$this->untyped];
    }

    private function write(Type $type, bool $withoutNull = false): string
    {
        return match (true) {
            $type instanceof UnionType => $this->union($type, $withoutNull),
            $type instanceof ArrayShapeType => $this->arrayShape($type),
            $type instanceof CollectionType => $this->collection($type),
            $type instanceof WrappingTypeInterface => $this->write($type->getWrappedType()),
            $type instanceof ObjectType => $this->reference($type->getClassName()),
            $type instanceof BuiltinType => $this->builtin($type->getTypeIdentifier()),
            default => TypeScriptSyntax::ANY,
        };
    }

    private function builtin(TypeIdentifier $type): string
    {
        return match ($type) {
            TypeIdentifier::INT, TypeIdentifier::FLOAT => 'number',
            TypeIdentifier::STRING => 'string',
            TypeIdentifier::BOOL => 'boolean',
            TypeIdentifier::TRUE => 'true',
            TypeIdentifier::FALSE => 'false',
            TypeIdentifier::NULL => 'null',
            default => TypeScriptSyntax::ANY,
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
        if (in_array(TypeScriptSyntax::ANY, $types, strict: true)) {
            return TypeScriptSyntax::ANY;
        }

        return implode(' | ', [...array_unique($types), ...($union->isNullable() && !$withoutNull ? ['null'] : [])]);
    }

    private function arrayShape(ArrayShapeType $type): string
    {
        $shape = array_map(fn(array $item): array => [
            'type' => $this->write($item['type']),
            'optional' => $item['optional'],
        ], $type->getShape());

        return array_is_list($shape) ? TypeScriptSyntax::tuple($shape) : TypeScriptSyntax::object($shape);
    }

    private function collection(CollectionType $type): string
    {
        // a class that can be iterated is a collection for type-info too, JSON has the object
        $class = $this->classIn($type);
        if ($class !== null) {
            return $this->reference($class);
        }

        $value = $this->write($type->getCollectionValueType());
        if ($value === TypeScriptSyntax::ANY) {
            return TypeScriptSyntax::ANY;
        }

        return match ((string)$type->getCollectionKeyType()) {
            'string' => "{ [key: string]: {$value} }",
            // JSON has an array or an object, depending on the keys. A `list<T>` is always an array.
            'int' => $type->isList() ? TypeScriptSyntax::grouped($value) . '[]' : "{ [key: number]: {$value} }",
            default => TypeScriptSyntax::grouped($value) . '[]',
        };
    }

    /** @return class-string|null */
    private function classIn(Type $type): ?string
    {
        while ($type instanceof WrappingTypeInterface) {
            $type = $type->getWrappedType();
        }

        return $type instanceof ObjectType ? $type->getClassName() : null;
    }

    private function reference(string $class): string
    {
        // a class of PHP such as `DateTime` has no type of its own, and its name can be one of TypeScript (`Iterator`)
        if (!JsonShape::isDeclared($class)) {
            return TypeScriptSyntax::ANY;
        }
        if (!array_key_exists($class, $this->classes)) {
            // it has a name before it has a type, as a class can refer to itself
            $this->classes[$class] = TypeScriptSyntax::ANY;
            $this->classes[$class] = $this->shape($class);
        }

        return TypeScriptSyntax::reference($class);
    }

    /** @param class-string $class */
    private function shape(string $class): string
    {
        if ($class === ListCollection::class) {
            return "import('fluid-primitives').CollectionWire<any>";
        }
        if (enum_exists($class)) {
            return TypeScriptSyntax::enum(new ReflectionEnum($class));
        }

        $shape = JsonShape::of(new ReflectionClass($class));
        if ($shape instanceof ReflectionMethod) {
            return $this->typeOf($shape);
        }

        $properties = [];
        foreach ($shape as $name => $property) {
            $type = $this->typeOf($property);
            $properties[$name] = ['type' => $type, 'optional' => false];
            if ($type === TypeScriptSyntax::ANY) {
                $this->untyped[] = sprintf('%s: %s', $class, $name);
            }
        }

        return $properties === [] ? TypeScriptSyntax::ANY : TypeScriptSyntax::object($properties);
    }
}

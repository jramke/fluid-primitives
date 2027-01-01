<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Command;

use Error;
use JsonSerializable;
use ReflectionClass;
use ReflectionMethod;
use ReflectionProperty;

/**
 * Where the type of an object as JSON comes from, by the rule
 * {@see \Jramke\FluidPrimitives\Service\Component\ClientPropValueResolver} applies to the values.
 */
final readonly class JsonShape
{
    /**
     * The `jsonSerialize()` of a class that has one, else its public properties. None when only the running page
     * knows them: for an interface, and for a class of PHP such as `DateTime`.
     *
     * @param ReflectionClass<object> $class
     * @return ReflectionMethod|array<string, ReflectionProperty>
     */
    public static function of(ReflectionClass $class): ReflectionMethod|array
    {
        if ($class->implementsInterface(JsonSerializable::class)) {
            return $class->getMethod('jsonSerialize');
        }

        $properties = [];
        foreach ($class->getProperties(ReflectionProperty::IS_PUBLIC) as $property) {
            if ($property->isStatic()) {
                continue;
            }
            $properties[$property->getName()] = $property;
        }

        return $properties;
    }

    /**
     * Whether a class, interface or enum exists. One that extends a class of a package that is not installed is an
     * error for the autoloader.
     *
     * @phpstan-assert-if-true class-string $class
     */
    public static function isLoadable(string $class): bool
    {
        try {
            return class_exists($class) || interface_exists($class);

            // @mago-expect analysis:avoid-catching-error
        } catch (Error) {
            return false;
        }
    }

    /**
     * Whether it is a class of a project or a package and not one of PHP, which has no shape as JSON.
     *
     * @phpstan-assert-if-true class-string $class
     */
    public static function isDeclared(string $class): bool
    {
        return self::isLoadable($class) && (enum_exists($class) || !(new ReflectionClass($class))->isInternal());
    }
}

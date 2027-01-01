<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Command;

use Jramke\FluidPrimitives\Attributes\ExposeToClient;
use Jramke\FluidPrimitives\Service\PackageResolver;
use ReflectionClass;
use Symfony\Component\Finder\Finder;

/**
 * The classes, interfaces and enums with an `#[ExposeToClient]` of their own, in the `Classes/` folders of
 * the packages that are part of the project.
 */
final readonly class ExposedClassFinder
{
    private const string DECLARATION = '(?:^|\]\s*)(?:(?:final|abstract|readonly)\s+)*(?:class|interface|enum)\s+(\w+)';

    public function __construct(
        private PackageResolver $packageResolver,
    ) {}

    /** @return list<class-string> */
    public function find(): array
    {
        $directories = $this->packageResolver->getLocalClassesDirectories();

        return $directories === [] ? [] : self::findIn($directories);
    }

    /**
     * @param non-empty-list<string> $directories
     * @return list<class-string>
     */
    public static function findIn(array $directories): array
    {
        $classes = [];
        // loads no class without the attribute, such as a context that only has it on its getters
        $files = Finder::create()
            ->files()
            ->in($directories)
            ->name('*.php')
            ->contains('/^#\[[\s\S]*?\bExposeToClient\b[\s\S]*?' . self::DECLARATION . '/m')
            ->sortByName();
        foreach ($files as $file) {
            $class = self::classOf($file->getContents());
            if ($class !== null && (new ReflectionClass($class))->getAttributes(ExposeToClient::class) !== []) {
                $classes[] = $class;
            }
        }

        return $classes;
    }

    /**
     * The class a PSR-4 file declares.
     *
     * @return class-string|null
     */
    private static function classOf(string $code): ?string
    {
        if (preg_match('/' . self::DECLARATION . '/m', $code, $class) !== 1) {
            return null;
        }
        $namespace = preg_match('/^namespace\s+([\w\\\\]+)/m', $code, $matches) === 1 ? $matches[1] . '\\' : '';
        $name = $namespace . $class[1];

        return JsonShape::isLoadable($name) ? $name : null;
    }
}

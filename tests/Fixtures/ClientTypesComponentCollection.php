<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Tests\Fixtures;

use Jramke\FluidPrimitives\Component\AbstractComponentCollection;
use TYPO3Fluid\Fluid\View\TemplatePaths;

/**
 * The components of a project `ui:types` runs in: some with client props of their own, some that only wrap a primitive.
 */
final class ClientTypesComponentCollection extends AbstractComponentCollection
{
    public function getTemplatePaths(): TemplatePaths
    {
        $templatePaths = new TemplatePaths();
        $templatePaths->setTemplateRootPaths([__DIR__ . '/ClientTypes']);
        return $templatePaths;
    }

    /** @return list<string> */
    #[\Override]
    public function getContextNamespaces(): array
    {
        return ['Jramke\\FluidPrimitives\\Tests\\Fixtures\\ClientTypesContexts'];
    }
}

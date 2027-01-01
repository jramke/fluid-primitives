<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Attributes;

use Attribute;

/**
 * On a method: the client gets what it returns, as a prop of the component of the context. Only for a
 * public method without required parameters, in a class extending AbstractComponentContext.
 *
 * On a class, interface or enum: `ui:types` writes its TypeScript type, such as for the response of an
 * action. A class a client prop refers to needs none. `name` and `excludeIfNull` are for a method.
 */
#[Attribute(Attribute::TARGET_METHOD | Attribute::TARGET_CLASS)]
class ExposeToClient
{
    public function __construct(
        public ?string $name = null,
        public bool $excludeIfNull = false,
    ) {}
}

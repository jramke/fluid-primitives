<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\ViewHelpers;

/**
 *
 * The old name of [`ui:part`](./part), with the same arguments. Replace `ui:ref(` with `ui:part(` in your templates: `ui:ref` is removed in 2.0.
 *
 */
final class RefViewHelper extends PartViewHelper
{
    #[\Override]
    public function render(): string|array
    {
        trigger_error('ui:ref is deprecated, use ui:part with the same arguments.', E_USER_DEPRECATED);

        return parent::render();
    }
}

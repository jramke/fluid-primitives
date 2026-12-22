<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Contexts;

use Jramke\FluidPrimitives\Traits\HasPopupTypeTrait;
use Jramke\FluidPrimitives\Utility\Typed;

class MenuContext extends AbstractComponentContext
{
    use HasPopupTypeTrait;

    /**
     * State for a `menu.trigger`/`menu.contextTrigger`, derived from the root's `defaultOpen`/
     * `defaultTriggerValue` - the same values a menu with a single trigger (`$value === null`)
     * or multiple triggers (`$value` identifies this one) will also compute client-side once
     * hydrated, so first paint doesn't flash a wrong `aria-expanded`/`data-state`.
     */
    public function getTriggerState(?string $value = null): object
    {
        $open = Typed::bool($this->get('defaultOpen'));
        $current = $value !== null && $this->get('defaultTriggerValue') === $value;

        return (object)[
            'expanded' => $value === null ? $open : $open && $current,
            'current' => $current,
            'state' => $open ? 'open' : 'closed',
        ];
    }
}

<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Contexts;

use Jramke\FluidPrimitives\Attributes\ExposeToClient;
use Jramke\FluidPrimitives\Enum\DatePickerView;
use Jramke\FluidPrimitives\Service\TranslatorService;
use Jramke\FluidPrimitives\Traits\HasEmptyValueInputTrait;
use Jramke\FluidPrimitives\Traits\HasTranslationsTrait;
use Jramke\FluidPrimitives\Utility\DateUtility;
use Jramke\FluidPrimitives\Utility\Typed;

// Every public method is a getter a template or the client reads by name, so there is nothing to split off.
// @mago-expect lint:too-many-methods
// @mago-expect lint:cyclomatic-complexity
class DatePickerContext extends AbstractComponentContext
{
    use HasEmptyValueInputTrait;
    use HasTranslationsTrait;

    /**
     * The ids of the labels in the language file, which are the keys the client builds its
     * translations from.
     */
    private const array TRANSLATIONS = [
        'clearTrigger',
        'monthSelect',
        'yearSelect',
        'content',
        'weekColumnHeader',
        'triggerOpen',
        'triggerClose',
        'previousTriggerDay',
        'previousTriggerMonth',
        'previousTriggerYear',
        'nextTriggerDay',
        'nextTriggerMonth',
        'nextTriggerYear',
        'viewTriggerToDay',
        'viewTriggerToMonth',
        'viewTriggerToYear',
        'viewTriggerDay',
        'viewTriggerMonth',
        'viewTriggerYear',
        'presetTrigger',
        'weekNumberCell',
        'dayCell',
        'dayCellSelected',
        'dayCellRangeStart',
        'dayCellRangeEnd',
        'dayCellInRange',
        'dayCellUnavailable',
        'placeholderDay',
        'placeholderMonth',
        'placeholderYear',
    ];

    public function __construct(
        private readonly TranslatorService $translator,
    ) {}

    protected function getTranslator(): TranslatorService
    {
        return $this->translator;
    }

    // The machine opens an `inline` date picker whatever `defaultOpen` says, so the server renders
    // the same state and the calendar does not flash hidden until hydration.
    public function getOpen(): bool
    {
        return Typed::bool($this->get('inline')) || Typed::bool($this->get('defaultOpen'));
    }

    public function getState(): string
    {
        return $this->getOpen() ? 'open' : 'closed';
    }

    public function getEmpty(): bool
    {
        return $this->getDefaultValue() === null;
    }

    /**
     * The view the calendar starts in: `defaultView`, kept between `minView` and `maxView` like the
     * machine does.
     */
    public function getInitialView(): string
    {
        return $this->clampView($this->viewIndex(Typed::stringOrNull($this->get('defaultView'))) ?? 0);
    }

    /**
     * The trigger of a view leads to the next larger one, and is disabled where there is none.
     */
    public function isViewTriggerDisabled(string $view): bool
    {
        return Typed::bool($this->get('disabled')) || $this->clampView(($this->viewIndex($view) ?? 0) + 1) === $view;
    }

    private function clampView(int $index): string
    {
        $views = DatePickerView::cases();
        $min = $this->viewIndex(Typed::stringOrNull($this->get('minView'))) ?? 0;
        $max = $this->viewIndex(Typed::stringOrNull($this->get('maxView'))) ?? (count($views) - 1);

        return $views[min(max($index, $min), $max)]->value;
    }

    private function viewIndex(?string $view): ?int
    {
        $index = array_search(DatePickerView::tryFrom($view ?? ''), DatePickerView::cases(), strict: true);

        return $index === false ? null : $index;
    }

    public function getPreviousDisabled(): bool
    {
        return $this->isOutsideRange($this->getFirstVisibleDay()->modify('-1 day'));
    }

    public function getNextDisabled(): bool
    {
        $months = max(1, Typed::intOrNull($this->get('numOfMonths')) ?? 1);

        return $this->isOutsideRange($this->getFirstVisibleDay()->modify("+{$months} months"));
    }

    private function isOutsideRange(\DateTimeImmutable $day): bool
    {
        $date = $day->format('Y-m-d');
        $min = $this->getMin();
        $max = $this->getMax();

        return Typed::bool($this->get('disabled')) || $min !== null && $date < $min || $max !== null && $date > $max;
    }

    /**
     * The first day of the month the calendar opens in, picked like the machine does: the focused date, else
     * the first selected one, else today, kept between `min` and `max`.
     */
    private function getFirstVisibleDay(): \DateTimeImmutable
    {
        /** @var list<string> $selected */
        $selected = $this->getDefaultValue() ?? [];
        sort($selected);
        $timeZone = Typed::stringOrNull($this->get('timeZone')) ?: 'UTC';
        $date =
            $this->getDefaultFocusedValue() ?? $selected[0] ?? (new \DateTimeImmutable(
                'now',
                new \DateTimeZone($timeZone),
            ))->format('Y-m-d');
        $min = $this->getMin();
        $max = $this->getMax();
        // ISO dates sort like the days they name
        if ($min !== null && $date < $min) {
            $date = $min;
        }
        if ($max !== null && $date > $max) {
            $date = $max;
        }

        return (new \DateTimeImmutable($date))->modify('first day of this month');
    }

    // excludeIfNull: without an own locale the site language applies, and without one of those
    // Zag falls back to its own default.
    #[ExposeToClient(excludeIfNull: true)]
    public function getLocale(): ?string
    {
        return Typed::stringOrNull($this->get('locale')) ?: Typed::stringOrNull($this->getGlobals()->get('locale'));
    }

    #[ExposeToClient(excludeIfNull: true)]
    /**
     * ISO dates (`Y-m-d`), always as a list: the machine takes a list for every selection mode.
     * Accepts what a Field bound to an object hands over - a `DateTimeInterface`, a list of them or
     * date strings - and drops anything else.
     *
     * @return list<string>|null
     */
    public function getDefaultValue(): ?array
    {
        // A Field sets `defaultValue` on the context without Fluid checking its type, so it can be any
        // shape handled below.
        // @mago-expect analysis:mixed-assignment
        $defaultValue = $this->get('defaultValue');

        $dates = [];
        // @mago-expect analysis:mixed-assignment
        foreach (is_array($defaultValue) ? $defaultValue : [$defaultValue] as $date) {
            $isoDate = DateUtility::toIsoDate($date);
            if ($isoDate !== null) {
                $dates[] = $isoDate;
            }
        }

        return $dates === [] ? null : $dates;
    }

    // `min`, `max` and `defaultFocusedValue` take an ISO date string or a `DateTimeInterface`, but the
    // client only gets the ISO date.
    #[ExposeToClient(excludeIfNull: true)]
    public function getMin(): ?string
    {
        return DateUtility::toIsoDate($this->get('min'));
    }

    #[ExposeToClient(excludeIfNull: true)]
    public function getMax(): ?string
    {
        return DateUtility::toIsoDate($this->get('max'));
    }

    #[ExposeToClient(excludeIfNull: true)]
    public function getDefaultFocusedValue(): ?string
    {
        return DateUtility::toIsoDate($this->get('defaultFocusedValue'));
    }

    /**
     * What the hidden inputs submit, one entry per date. An empty date picker renders the empty-value
     * input instead (see `HasEmptyValueInputTrait`).
     *
     * @return list<string>
     */
    public function getHiddenInputValues(): array
    {
        /** @var list<string>|null $dates */
        $dates = $this->getDefaultValue();

        return $dates === null ? [] : array_map(DateUtility::toW3cMidnight(...), $dates);
    }

    // The client builds the same W3C date-time for a date picked later, see `getHiddenInputValues()`.
    #[ExposeToClient]
    public function getServerTimeZone(): string
    {
        return date_default_timezone_get();
    }

    #[ExposeToClient]
    /**
     * Every label as a text, with `%placeholders%` for what only the client knows (the date of a day
     * cell, ...): Zag builds most of its labels as functions of the date or the view, which can't
     * be sent to the client as they are.
     *
     * @return array{
     *     clearTrigger: string,
     *     monthSelect: string,
     *     yearSelect: string,
     *     content: string,
     *     weekColumnHeader: string,
     *     triggerOpen: string,
     *     triggerClose: string,
     *     previousTriggerDay: string,
     *     previousTriggerMonth: string,
     *     previousTriggerYear: string,
     *     nextTriggerDay: string,
     *     nextTriggerMonth: string,
     *     nextTriggerYear: string,
     *     viewTriggerToDay: string,
     *     viewTriggerToMonth: string,
     *     viewTriggerToYear: string,
     *     viewTriggerDay: string,
     *     viewTriggerMonth: string,
     *     viewTriggerYear: string,
     *     presetTrigger: string,
     *     weekNumberCell: string,
     *     dayCell: string,
     *     dayCellSelected: string,
     *     dayCellRangeStart: string,
     *     dayCellRangeEnd: string,
     *     dayCellInRange: string,
     *     dayCellUnavailable: string,
     *     placeholderDay: string,
     *     placeholderMonth: string,
     *     placeholderYear: string,
     * }
     */
    public function getTranslations(): array
    {
        return $this->translationsWithDefaults(array_combine(self::TRANSLATIONS, array_map(
            static fn(string $key): string => 'datePicker.' . $key,
            self::TRANSLATIONS,
        )));
    }
}

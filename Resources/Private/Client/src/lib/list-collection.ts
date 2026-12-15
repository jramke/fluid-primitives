import { toListCollection } from 'html-primitives';

// The wire shape of the PHP `ListCollection`, which tests/Fixtures/list-collection.json pins down for both.
export const getListCollectionFromHydrationData = toListCollection;

// Applies the props of a part to its element, from html-primitives: it refuses `children`, which
// Zag would write with innerHTML, and a text control keeps what the user typed.
export { spreadProps, spreadTextControlProps } from 'html-primitives';

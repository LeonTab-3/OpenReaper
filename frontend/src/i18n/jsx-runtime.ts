/**
 * React's own runtime, with the page's words in your language. A file uses it with the comment
 * "@jsxImportSource @/i18n" at its top. What people said or typed is left alone with translate="no".
 */
import * as react from 'react/jsx-runtime';
import type { ElementType, Key } from 'react';
import { isGerman, piece } from './translate';

export { Fragment } from 'react/jsx-runtime';
export type { JSX } from 'react/jsx-runtime';

type Props = Record<string, unknown>;
const SPOKEN = ['aria-label', 'placeholder', 'title', 'alt'];
const word = (x: unknown): unknown => (typeof x === 'string' ? piece(x) : x);

function local(type: ElementType, props: Props): Props {
  if (!isGerman() || (typeof type !== 'string' && type !== react.Fragment) || type === 'style' || props.translate === 'no') return props;
  const named = Object.fromEntries(SPOKEN.filter((k) => typeof props[k] === 'string').map((k) => [k, word(props[k])]));
  const { children } = props;
  const inside = children === undefined ? {} : { children: Array.isArray(children) ? children.map(word) : word(children) };
  return { ...props, ...named, ...inside };
}

export const jsx = (type: ElementType, props: Props, key?: Key) => react.jsx(type, local(type, props), key);
export const jsxs = (type: ElementType, props: Props, key?: Key) => react.jsxs(type, local(type, props), key);

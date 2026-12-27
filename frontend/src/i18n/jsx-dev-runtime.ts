/** What Vite's development build and the tests use instead of jsx-runtime.ts. */
import type { ElementType, Key } from 'react';
import { jsx, jsxs } from './jsx-runtime';

export { Fragment } from './jsx-runtime';
export type { JSX } from './jsx-runtime';

export const jsxDEV = (type: ElementType, props: Record<string, unknown>, key?: Key, isStatic?: boolean) => (isStatic ? jsxs : jsx)(type, props, key);

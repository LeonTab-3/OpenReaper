import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { hideKeyboardOnTap } from './keyboard';

class FakeElement {
  constructor(private readonly insideControl: boolean) {}
  closest = () => (this.insideControl ? this : null);
}
class FakeInput extends FakeElement {
  blur = vi.fn();
}
let page: EventTarget & { activeElement?: unknown };
let box: FakeInput;
let stop: () => void;

beforeEach(() => {
  box = new FakeInput(true);
  page = Object.assign(new EventTarget(), { activeElement: box });
  vi.stubGlobal('document', page);
  vi.stubGlobal('Element', FakeElement);
  vi.stubGlobal('HTMLInputElement', FakeInput);
  vi.stubGlobal('HTMLTextAreaElement', class {});
  stop = hideKeyboardOnTap();
});
afterEach(() => (stop(), vi.unstubAllGlobals()));

const tap = (target: FakeElement) => page.dispatchEvent(Object.defineProperty(new Event('pointerdown'), 'target', { value: target }));

test('a tap beside the text box puts the keyboard away', () => {
  tap(new FakeElement(false));
  expect(box.blur).toHaveBeenCalledOnce();
});

test('a tap on a button or a text box keeps it', () => {
  tap(new FakeElement(true));
  expect(box.blur).not.toHaveBeenCalled();
});

test('nothing happens when you are not typing, or after it was stopped', () => {
  page.activeElement = new FakeElement(false);
  expect(() => tap(new FakeElement(false))).not.toThrow();
  page.activeElement = box;
  stop();
  tap(new FakeElement(false));
  expect(box.blur).not.toHaveBeenCalled();
});

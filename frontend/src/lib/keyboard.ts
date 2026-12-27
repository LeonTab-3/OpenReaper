const CONTROLS = 'button,a,input,textarea,select,label,summary,[role=button],[contenteditable]';

/** The iPhone app has no bar with a "done" button above the keyboard: a tap beside the text box puts it away. Returns how to stop. */
export function hideKeyboardOnTap(): () => void {
  const onTap = (e: Event) => {
    if (e.target instanceof Element && e.target.closest(CONTROLS)) return; // the layout must not jump under your finger
    const box = document.activeElement;
    if (box instanceof HTMLInputElement || box instanceof HTMLTextAreaElement) box.blur();
  };
  document.addEventListener('pointerdown', onTap);
  return () => document.removeEventListener('pointerdown', onTap);
}

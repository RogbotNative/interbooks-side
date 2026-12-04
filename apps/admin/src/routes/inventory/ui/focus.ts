/** Moves focus to a field by id; for a fieldset (a checkbox group), to its first box. */
export function focusField(id: string): void {
  const element = document.getElementById(id);
  if (element instanceof HTMLFieldSetElement) {
    element.querySelector<HTMLInputElement>('input')?.focus();
  } else {
    element?.focus();
  }
}

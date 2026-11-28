// Press-feedback markers (parity T13): the stylesheet's :active rule paints the
// press; these handlers mirror it into a data-pressed attribute for pointer and
// keyboard presses too, so the pressed state is measurable on the element.
type Targeted = { currentTarget: HTMLElement };

export function pressDown(e: Targeted): void {
  e.currentTarget.setAttribute("data-pressed", "true");
}

export function pressUp(e: Targeted): void {
  e.currentTarget.removeAttribute("data-pressed");
}

export function pressKey(e: Targeted & { key: string }, pressed: boolean): void {
  if (e.key === " " || e.key === "Enter") {
    if (pressed) pressDown(e);
    else pressUp(e);
  }
}

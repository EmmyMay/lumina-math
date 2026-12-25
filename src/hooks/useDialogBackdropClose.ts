import { useCallback, useRef, type MouseEvent, type PointerEvent, type RefObject } from 'react';

function isBackdropHit(
  dialog: HTMLDialogElement,
  target: EventTarget | null,
  clientX: number,
  clientY: number
): boolean {
  if (target !== dialog) return false;
  const rect = dialog.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return true;
  if (clientX === 0 && clientY === 0) return true;
  const insideDialogBox =
    rect.top <= clientY &&
    clientY <= rect.bottom &&
    rect.left <= clientX &&
    clientX <= rect.right;
  return !insideDialogBox;
}

/**
 * Safe light-dismiss handler for modal `<dialog>` elements.
 * Tracks whether pointerdown started on the `::backdrop` itself so dragging
 * a text selection outside the modal never accidentally closes it.
 */
export function useDialogBackdropClose(
  dialogRef: RefObject<HTMLDialogElement | null>,
  onClose: () => void
) {
  const startedOnBackdropRef = useRef(false);

  const onPointerDown = useCallback(
    (e: PointerEvent<HTMLDialogElement>) => {
      const dialog = dialogRef.current;
      if (!dialog) {
        startedOnBackdropRef.current = false;
        return;
      }
      startedOnBackdropRef.current = isBackdropHit(dialog, e.target, e.clientX, e.clientY);
    },
    [dialogRef]
  );

  const onClick = useCallback(
    (e: MouseEvent<HTMLDialogElement>) => {
      const dialog = dialogRef.current;
      const startedOnBackdrop = startedOnBackdropRef.current;
      startedOnBackdropRef.current = false;
      if (!dialog || !startedOnBackdrop) return;
      if (isBackdropHit(dialog, e.target, e.clientX, e.clientY)) {
        onClose();
      }
    },
    [dialogRef, onClose]
  );

  return { onPointerDown, onClick };
}

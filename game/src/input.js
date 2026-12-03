// LETTERFORGE — keyboard and button input. Letters type straight onto the
// rack, Enter forges, Backspace takes a letter back, Escape pauses. The
// letter keys always win: P, R and M are letters first, so Shuffle, Pause
// and Mute live on buttons (and Escape), never on letter keys.

export function createInput(callbacks) {
  function onKey(event) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (/^[a-zA-Z]$/.test(key)) {
      callbacks.onLetter(key.toUpperCase());
      event.preventDefault();
    } else if (key === 'Enter') {
      callbacks.onConfirm();
      event.preventDefault();
    } else if (key === 'Backspace' || key === 'Delete') {
      callbacks.onBackspace();
      event.preventDefault();
    } else if (key === 'Escape') {
      callbacks.onEscape();
      event.preventDefault();
    } else if (key === ' ' && callbacks.onSpace) {
      callbacks.onSpace();
      event.preventDefault();
    }
  }

  document.addEventListener('keydown', onKey);
  return {
    detach() {
      document.removeEventListener('keydown', onKey);
    },
  };
}

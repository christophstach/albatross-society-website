// jsdom exposes HTMLDialogElement but doesn't implement the modal methods.
export function stubDialog(dialog: HTMLDialogElement) {
  dialog.showModal = () => {
    dialog.open = true;
  };
  dialog.close = () => {
    dialog.open = false;
  };
}

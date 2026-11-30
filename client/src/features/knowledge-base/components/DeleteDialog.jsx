import { useEffect, useState } from "react";
import { Dialog } from "../../../components/ui/Dialog";
import { Button } from "../../../components/ui/Button";
import { Spinner } from "../../../components/ui/Spinner";

export function DeleteDialog({ document, onClose, onConfirm }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    setDeleting(false);
    setError(null);
  }, [document]);

  const confirm = async () => {
    setDeleting(true);
    try {
      await onConfirm(document);
    } catch (err) {
      setError(err.message ?? "Could not delete the document.");
      setDeleting(false);
    }
  };

  return (
    <Dialog open={!!document} onClose={onClose} title="Delete document?">
      <p className="text-sm leading-relaxed text-ink-muted">
        <span className="font-medium text-ink">{document?.name}</span> will be permanently removed from your
        knowledge base, including its stored file and search index. The assistant will no longer use it in answers.
      </p>
      {error && <p className="mt-3 text-xs text-danger-600">{error}</p>}
      <div className="mt-5 flex justify-end gap-2">
        <Button onClick={onClose} autoFocus>
          Cancel
        </Button>
        <Button
          onClick={confirm}
          disabled={deleting}
          className="border-transparent bg-danger-600 text-white hover:bg-danger-600/90"
        >
          {deleting && <Spinner className="size-3.5" />}
          Delete
        </Button>
      </div>
    </Dialog>
  );
}

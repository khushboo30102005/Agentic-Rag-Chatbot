import { useEffect, useRef, useState } from "react";
import { Dialog } from "../../../components/ui/Dialog";
import { Button } from "../../../components/ui/Button";
import { Spinner } from "../../../components/ui/Spinner";

/** Edits the name without its extension; the server keeps the extension. */
export function RenameDialog({ document, onClose, onSubmit }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!document) return;
    const ext = document.extension ?? "";
    setValue(document.name.toLowerCase().endsWith(ext) ? document.name.slice(0, -ext.length) : document.name);
    setError(null);
    setSaving(false);
    requestAnimationFrame(() => inputRef.current?.select());
  }, [document]);

  const submit = async (e) => {
    e.preventDefault();
    const name = value.trim();
    if (!name) return setError("Name cannot be empty.");
    setSaving(true);
    try {
      await onSubmit(document, name);
    } catch (err) {
      setError(err.message ?? "Could not rename the document.");
      setSaving(false);
    }
  };

  return (
    <Dialog open={!!document} onClose={onClose} title="Rename document">
      <form id="rename-form" onSubmit={submit} noValidate>
        <label htmlFor="rename-input" className="mb-1.5 block text-xs font-medium text-ink-muted">
          Name
        </label>
        <div className="flex items-center rounded-md border border-line bg-surface focus-within:border-accent-400 focus-within:ring-3 focus-within:ring-accent-100">
          <input
            id="rename-input"
            ref={inputRef}
            value={value}
            maxLength={190}
            onChange={(e) => {
              setValue(e.target.value);
              setError(null);
            }}
            aria-invalid={!!error}
            aria-describedby={error ? "rename-error" : undefined}
            className="h-9 min-w-0 flex-1 bg-transparent px-3 text-sm outline-none"
          />
          <span className="pr-3 font-mono text-xs text-ink-faint">{document?.extension}</span>
        </div>
        {error && (
          <p id="rename-error" className="mt-1.5 text-xs text-danger-600">
            {error}
          </p>
        )}
      </form>
      <div className="mt-5 flex justify-end gap-2">
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" form="rename-form" variant="primary" disabled={saving}>
          {saving && <Spinner className="size-3.5" />}
          Save
        </Button>
      </div>
    </Dialog>
  );
}

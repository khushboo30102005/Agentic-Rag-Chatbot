import { useEffect, useState } from "react";
import { Download, FileQuestion } from "lucide-react";
import { fetchDocumentFile } from "../../../services/documentService";
import { isCanceled } from "../../../services/apiClient";
import { MarkdownContent } from "../../../components/markdown/MarkdownContent";
import { Button } from "../../../components/ui/Button";
import { Spinner } from "../../../components/ui/Spinner";
import { TEXT_PREVIEW_TYPES } from "../../../config/files";

const MAX_TEXT_CHARS = 200_000;
const MAX_CSV_ROWS = 200;

/** Minimal RFC 4180 CSV parser (quotes, escaped quotes, CRLF) for preview only. */
function parseCsv(text, maxRows) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length && rows.length < maxRows; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') (field += '"'), i++;
      else if (c === '"') inQuotes = false;
      else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") row.push(field), (field = "");
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if ((field || row.length) && rows.length < maxRows) rows.push([...row, field]);
  return rows;
}

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function DocumentPreview({ document: doc }) {
  const [state, setState] = useState({ loading: true });

  useEffect(() => {
    const controller = new AbortController();
    let objectUrl;
    setState({ loading: true });
    fetchDocumentFile(doc.id, { signal: controller.signal })
      .then(async (blob) => {
        if (TEXT_PREVIEW_TYPES.has(doc.fileType)) {
          const text = await blob.text();
          setState({ loading: false, blob, text: text.slice(0, MAX_TEXT_CHARS), truncated: text.length > MAX_TEXT_CHARS });
        } else if (doc.fileType === "pdf") {
          objectUrl = URL.createObjectURL(new Blob([blob], { type: "application/pdf" }));
          setState({ loading: false, blob, pdfUrl: objectUrl });
        } else {
          setState({ loading: false, blob });
        }
      })
      .catch((err) => !isCanceled(err) && setState({ loading: false, error: err.message }));
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [doc.id, doc.fileType]);

  if (state.loading) {
    return (
      <div className="flex h-64 items-center justify-center text-ink-faint">
        <Spinner />
      </div>
    );
  }

  if (state.error) {
    return (
      <div className="rounded-lg border border-line bg-subtle p-4 text-[0.8125rem] text-ink-muted">
        Preview unavailable: {state.error}
      </div>
    );
  }

  const download = (
    <Button size="sm" onClick={() => downloadBlob(state.blob, doc.name)}>
      <Download className="size-3.5" strokeWidth={1.75} />
      Download
    </Button>
  );

  if (state.pdfUrl) {
    return (
      <div className="flex h-full flex-col gap-3">
        <div className="flex justify-end">{download}</div>
        <iframe title={`Preview of ${doc.name}`} src={state.pdfUrl} className="min-h-[60vh] w-full flex-1 rounded-lg border border-line" />
      </div>
    );
  }

  if (state.text != null) {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-ink-faint">{state.truncated ? "Showing the first 200,000 characters." : "Full document"}</p>
          {download}
        </div>
        <div className="rounded-lg border border-line bg-surface p-4">
          {doc.fileType === "md" ? (
            <MarkdownContent>{state.text}</MarkdownContent>
          ) : doc.fileType === "csv" ? (
            <CsvTable text={state.text} />
          ) : (
            <pre className="scroll-quiet overflow-x-auto font-mono text-xs leading-6 whitespace-pre-wrap text-ink">{state.text}</pre>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center rounded-lg border border-dashed border-line-strong px-6 py-12 text-center">
      <FileQuestion className="mb-3 size-6 text-ink-faint" strokeWidth={1.5} />
      <p className="text-sm font-medium text-ink">No inline preview for {doc.fileType.toUpperCase()} files</p>
      <p className="mt-1 max-w-xs text-[0.8125rem] text-ink-muted">
        Download the original to view it. Extracted text will appear here once the document is processed.
      </p>
      <div className="mt-4">{download}</div>
    </div>
  );
}

function CsvTable({ text }) {
  const rows = parseCsv(text, MAX_CSV_ROWS + 1);
  const [head, ...body] = rows;
  if (!head) return <p className="text-[0.8125rem] text-ink-muted">This file is empty.</p>;
  return (
    <div className="scroll-quiet -m-4 overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="bg-subtle">
          <tr>
            {head.map((h, i) => (
              <th key={i} className="border-b border-line px-3 py-2 font-medium whitespace-nowrap text-ink-muted">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {body.slice(0, MAX_CSV_ROWS).map((r, i) => (
            <tr key={i}>
              {head.map((_, j) => (
                <td key={j} className="px-3 py-2 whitespace-nowrap text-ink">
                  {r[j]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {body.length > MAX_CSV_ROWS && <p className="px-3 py-2 text-xs text-ink-faint">Showing the first {MAX_CSV_ROWS} rows.</p>}
    </div>
  );
}

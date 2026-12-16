"use client";

import { useRef, useState } from "react";
import Card from "@/components/ui/Card";
import { Select } from "@/components/ui/Fields";
import Modal from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { importContentAction } from "@/server/actions/admin";

export default function ImportExport({ guides }) {
  const [guideSlug, setGuideSlug] = useState("");
  const [preview, setPreview] = useState(null);
  const [payload, setPayload] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);
  const { toast } = useToast();

  function downloadExport() {
    const url = guideSlug ? `/api/admin/export?guide=${encodeURIComponent(guideSlug)}` : "/api/admin/export";
    window.location.href = url;
  }

  async function readFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast("File must be 5 MB or smaller.", "warning");
      return;
    }
    try {
      const parsed = JSON.parse(await file.text());
      setPayload(parsed);
      const result = await importContentAction({ payload: parsed, preview: true });
      if (result.ok) setPreview(result.data);
      else toast(result.error, "warning");
    } catch {
      toast("The file is not valid JSON.", "warning");
    }
  }

  async function applyImport() {
    setBusy(true);
    const result = await importContentAction({ payload, preview: false });
    setBusy(false);
    setConfirmOpen(false);
    if (result.ok) {
      setPreview(result.data);
      toast("Import applied.", "success");
    } else {
      toast(result.error, "warning");
    }
  }

  return (
    <div className="mt-7 grid gap-4 lg:grid-cols-2">
      <Card>
        <h2 className="font-heading text-text text-xl font-semibold">Export</h2>
        <p className="text-muted mt-2 text-sm">Download guides, sections, questions and cheatsheets as JSON.</p>
        <label className="text-muted mt-5 block text-sm">
          Guide
          <Select className="mt-2" value={guideSlug} onChange={(event) => setGuideSlug(event.target.value)}>
            <option value="">All content</option>
            {guides.map((guide) => <option key={guide.slug} value={guide.slug}>{guide.title}</option>)}
          </Select>
        </label>
        <button type="button" onClick={downloadExport} className="bg-accent text-accent-contrast mt-5 h-11 rounded-sm px-4 text-sm">Download JSON</button>
      </Card>
      <Card>
        <h2 className="font-heading text-text text-xl font-semibold">Import</h2>
        <p className="text-muted mt-2 text-sm">Upload a JSON export up to 5 MB.</p>
        <input ref={fileRef} type="file" accept="application/json,.json" onChange={readFile} className="border-border mt-5 block w-full rounded-sm border p-2 text-sm" />
        {preview ? (
          <div className="mt-5">
            <div className="grid grid-cols-2 gap-2 text-sm">
              <span className="text-muted">Sections created</span><strong>{preview.created.sections}</strong>
              <span className="text-muted">Questions created</span><strong>{preview.created.questions}</strong>
              <span className="text-muted">Updated</span><strong>{preview.updated}</strong>
              <span className="text-muted">Unchanged</span><strong>{preview.unchanged}</strong>
            </div>
            {preview.errors?.length ? (
              <ul className="text-danger mt-4 space-y-1 text-xs">
                {preview.errors.map((error, index) => <li key={index}>{error.path}: {error.message}</li>)}
              </ul>
            ) : (
              <button type="button" onClick={() => setConfirmOpen(true)} className="bg-accent text-accent-contrast mt-5 h-11 rounded-sm px-4 text-sm">Review and apply</button>
            )}
          </div>
        ) : null}
      </Card>
      <Modal open={confirmOpen} onClose={() => setConfirmOpen(false)} title="Apply import" description="Existing items with matching IDs will be updated. No content will be deleted.">
        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => setConfirmOpen(false)} className="border-border h-11 rounded-sm border px-4 text-sm">Cancel</button>
          <button type="button" onClick={applyImport} disabled={busy} className="bg-accent text-accent-contrast h-11 rounded-sm px-4 text-sm disabled:opacity-60">{busy ? "Applying..." : "Apply import"}</button>
        </div>
      </Modal>
    </div>
  );
}

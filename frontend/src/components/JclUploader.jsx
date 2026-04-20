import { useMemo, useState } from 'react';
import { jobApi } from '../api/jobApi';

export default function JclUploader({ onImported }) {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState('');

  const accepted = useMemo(() => ['.jcl', '.txt'], []);

  function onPick(f) {
    setError('');
    if (!f) return;

    const lower = f.name.toLowerCase();
    const valid = accepted.some((ext) => lower.endsWith(ext));
    if (!valid) {
      setError('Please upload a .jcl or .txt file.');
      setFile(null);
      setPreview('');
      return;
    }

    setFile(f);
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const steps = text
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => /^\/\/[A-Z0-9]+\s+EXEC/i.test(l))
        .map((l) => l.slice(2).split(/\s+/)[0]);
      setPreview(`Found ${steps.length} job steps${steps.length ? ` - ${steps.join(', ')}` : ''}`);
    };
    reader.readAsText(f);
  }

  async function importFile() {
    if (!file) return;
    setLoading(true);
    setError('');
    try {
      await jobApi.importJcl(file);
      setFile(null);
      setPreview('Imported successfully.');
      onImported?.();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Import failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="card-panel space-y-3">
      <h3 className="font-display text-lg font-bold">JCL Uploader</h3>

      <label
        className="flex min-h-28 cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-[var(--line)] bg-[var(--bg-muted)] px-3 py-6 text-sm text-[var(--text-soft)]"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          onPick(e.dataTransfer.files?.[0]);
        }}
      >
        <input
          type="file"
          className="hidden"
          accept=".jcl,.txt"
          onChange={(e) => onPick(e.target.files?.[0])}
        />
        <span>{file ? `Selected: ${file.name}` : 'Drop .jcl file here or click to browse'}</span>
      </label>

      {preview && <p className="text-sm text-[var(--text-soft)]">{preview}</p>}
      {error && <p className="text-sm text-rose-600 dark:text-rose-300">{error}</p>}

      <button
        disabled={!file || loading}
        onClick={importFile}
        className="rounded-lg bg-[var(--brand)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
        type="button"
      >
        {loading ? 'Importing...' : 'Confirm Import'}
      </button>
    </section>
  );
}

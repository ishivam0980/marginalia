import ThemeSwitcher from "./ThemeSwitcher";

const SWATCHES = [
  { name: "bg", cls: "bg-bg" },
  { name: "surface", cls: "bg-surface" },
  { name: "surface-2", cls: "bg-surface-2" },
  { name: "accent", cls: "bg-accent" },
  { name: "border", cls: "bg-border" },
  { name: "success", cls: "bg-success" },
  { name: "warning", cls: "bg-warning" },
  { name: "danger", cls: "bg-danger" },
];

export default function DesignCheckPage() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-6 py-10">
      <header className="border-border flex flex-col gap-4 border-b pb-6">
        <p className="text-muted font-mono text-xs tracking-widest uppercase">
          Phase 0 — Design System Check
        </p>
        <h1 className="font-heading text-4xl font-semibold tracking-tight">
          Interview Guides Hub
        </h1>
        <ThemeSwitcher />
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-2xl font-semibold">Typography Scale</h2>
        <h3 className="font-heading text-xl font-medium">Heading 3 — Fraunces</h3>
        <h4 className="font-heading text-lg font-medium">Heading 4 — Editorial Hierarchy</h4>
        <p className="text-text max-w-2xl text-base leading-relaxed">
          Body text in Literata. Designed for long-form technical reading with comfortable line
          height, warm contrast, and hairline borders.
        </p>
        <p className="text-muted text-sm">Muted secondary text for metadata and timestamps.</p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-2xl font-semibold">Color Swatches</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {SWATCHES.map((s) => (
            <div
              key={s.name}
              className="border-border bg-surface flex items-center gap-3 rounded-sm border p-3"
            >
              <span className={`border-border h-6 w-6 rounded-sm border ${s.cls}`} />
              <span className="font-mono text-xs">{s.name}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-2xl font-semibold">Code Block</h2>
        <pre className="bg-code-bg text-code-text border-border overflow-x-auto rounded-sm border p-4 font-mono text-sm">
          <code>{`const debounce = (fn, ms = 200) => {\n  let timer;\n  return (...args) => {\n    clearTimeout(timer);\n    timer = setTimeout(() => fn(...args), ms);\n  };\n};`}</code>
        </pre>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-2xl font-semibold">Components</h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className="bg-accent text-accent-contrast rounded-sm px-4 py-2 text-sm font-medium"
          >
            Primary Action
          </button>
          <button
            type="button"
            className="bg-surface border-border text-text hover:bg-surface-2 rounded-sm border px-4 py-2 text-sm font-medium"
          >
            Secondary Action
          </button>
        </div>
        <article className="bg-surface border-border rounded-sm border p-5">
          <h3 className="font-heading text-lg font-semibold">
            Sample Question Card: Event Loop Microtasks
          </h3>
          <p className="text-muted mt-2 text-sm">
            Microtasks (Promise callbacks, queueMicrotask) drain completely before the next
            macrotask (setTimeout) runs.
          </p>
        </article>
      </section>
    </main>
  );
}

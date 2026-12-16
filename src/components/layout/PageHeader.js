export default function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <header className="border-border mb-8 flex flex-col gap-5 border-b pb-8 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-3xl">
        {eyebrow ? (
          <p className="text-muted font-mono mb-3 text-xs tracking-[0.18em] uppercase">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="font-heading text-text text-4xl font-semibold tracking-tight sm:text-5xl">
          {title}
        </h1>
        {description ? (
          <p className="text-muted mt-4 max-w-2xl text-base leading-7">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </header>
  );
}

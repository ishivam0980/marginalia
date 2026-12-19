export default function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <header className="border-border mb-6 flex flex-col gap-4 border-b pb-5 sm:mb-8 sm:flex-row sm:items-end sm:justify-between sm:gap-5 sm:pb-8">
      <div className="max-w-3xl">
        {eyebrow ? (
          <p className="text-muted font-mono mb-2 text-xs tracking-[0.18em] uppercase sm:mb-3">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="font-heading text-text text-3xl font-semibold tracking-tight sm:text-5xl">
          {title}
        </h1>
        {description ? (
          <p className="text-muted mt-2.5 max-w-2xl text-sm leading-6 sm:mt-4 sm:text-base sm:leading-7">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </header>
  );
}

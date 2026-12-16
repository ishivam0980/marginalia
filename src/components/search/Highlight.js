export default function Highlight({ text, query, offsets }) {
  const value = String(text || "");
  if (!query && !offsets?.length) return value;
  if (offsets?.length) {
    const parts = [];
    let cursor = 0;
    for (const [start, end] of offsets) {
      if (start > cursor) parts.push(value.slice(cursor, start));
      parts.push(<mark key={`${start}-${end}`} className="bg-warning/35 text-text rounded-sm px-0.5">{value.slice(start, end)}</mark>);
      cursor = end;
    }
    if (cursor < value.length) parts.push(value.slice(cursor));
    return <>{parts}</>;
  }
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(${escaped})`, "ig");
  const pieces = value.split(regex);
  return pieces.map((piece, index) =>
    piece.toLowerCase() === query.toLowerCase()
      ? <mark key={index} className="bg-warning/35 text-text rounded-sm px-0.5">{piece}</mark>
      : piece
  );
}

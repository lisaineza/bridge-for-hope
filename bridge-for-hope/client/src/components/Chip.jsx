import { toneFor } from '../lib/format.js';

export default function Chip({ status, children }) {
  return (
    <span className="chip" data-tone={toneFor(status)}>
      {children ?? status?.replace(/_/g, ' ')}
    </span>
  );
}

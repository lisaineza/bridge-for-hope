export default function Notice({ tone = 'info', title, children, details }) {
  return (
    <div className="notice" data-tone={tone} role={tone === 'error' ? 'alert' : 'status'}>
      {title ? <strong>{title}</strong> : null}
      {title && children ? ' ' : null}
      {children}
      {details?.length ? (
        <ul>
          {details.map((detail) => (
            <li key={`${detail.field}-${detail.message}`}>
              {detail.field}: {detail.message}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

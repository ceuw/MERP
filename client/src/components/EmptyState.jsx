export default function EmptyState({ title = 'Nothing here yet', description, action }) {
  return (
    <div className="card px-6 py-10 text-center">
      <p className="text-base font-medium text-[var(--text)]">{title}</p>
      {description && <p className="mt-2 text-sm text-[var(--muted)] max-w-sm mx-auto">{description}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

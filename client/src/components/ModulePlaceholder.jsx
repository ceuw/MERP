import PageHeader from './PageHeader.jsx';
import EmptyState from './EmptyState.jsx';

export default function ModulePlaceholder({ title, subtitle, icon: Icon, nextStep }) {
  return (
    <div>
      <PageHeader title={title} subtitle={subtitle} />
      <EmptyState
        title={`${title} is being set up`}
        description={
          nextStep ||
          `This module is part of the Dial-Up Closet ERP roadmap and will be built next. The layout is ready so you can see how it fits.`
        }
        action={
          Icon ? (
            <div className="w-12 h-12 rounded-2xl bg-[var(--surface-muted)] border border-[var(--border)] flex items-center justify-center text-[var(--muted)]">
              <Icon size={22} />
            </div>
          ) : null
        }
      />
    </div>
  );
}

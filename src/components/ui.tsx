import React from 'react';

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'gold';
  size?: 'sm' | 'md' | 'lg';
  full?: boolean;
};

export function Button({ variant = 'primary', size = 'md', full, className, ...props }: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';
  const sizes = { sm: 'px-4 py-2 text-xs', md: 'px-5 py-2.5 text-sm', lg: 'px-7 py-3.5 text-base' };
  const variants = {
    primary: 'bg-ink text-ivory hover:bg-ink-soft shadow-sm',
    secondary: 'bg-white text-ink border border-sand hover:bg-cream',
    ghost: 'text-ink-soft hover:bg-cream',
    danger: 'bg-rose text-white hover:opacity-90',
    gold: 'bg-gold text-white hover:bg-[#b08f63] shadow-sm',
  };
  return <button className={cn(base, sizes[size], variants[variant], full && 'w-full', className)} {...props} />;
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        'w-full rounded-xl border border-sand bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70',
        'focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20',
        props.className,
      )}
    />
  );
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cn(
        'w-full rounded-xl border border-sand bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70',
        'focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20',
        props.className,
      )}
    />
  );
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={cn(
        'w-full rounded-xl border border-sand bg-white px-3.5 py-2.5 text-sm text-ink',
        'focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20',
        props.className,
      )}
    />
  );
}

export function Label({ children }: { children: React.ReactNode }) {
  return <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{children}</label>;
}

export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('rounded-2xl border border-sand bg-white shadow-[0_1px_3px_rgba(34,28,23,0.04)]', className)}>{children}</div>;
}

export function Badge({ children, tone = 'sand' }: { children: React.ReactNode; tone?: 'sand' | 'green' | 'amber' | 'rose' | 'gold' | 'ink' }) {
  const tones = {
    sand: 'bg-cream text-ink-soft',
    green: 'bg-[#eaf1e2] text-sage',
    amber: 'bg-[#fbf0d9] text-[#9a6b1f]',
    rose: 'bg-[#fbeceb] text-rose',
    gold: 'bg-gold/15 text-[#8a6a3d]',
    ink: 'bg-ink text-ivory',
  };
  return <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide', tones[tone])}>{children}</span>;
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink/45 backdrop-blur-sm" onClick={onClose} />
      <div className={cn('relative w-full rounded-2xl bg-white shadow-xl fade-in', wide ? 'max-w-3xl' : 'max-w-lg')}>
        <div className="flex items-center justify-between border-b border-sand px-5 py-4">
          <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
          <button onClick={onClose} className="rounded-full p-1.5 text-muted hover:bg-cream hover:text-ink" aria-label="Kapat">✕</button>
        </div>
        <div className="max-h-[76vh] overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

export function SectionTitle({ eyebrow, title, sub }: { eyebrow?: string; title: string; sub?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      {eyebrow && <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold">{eyebrow}</p>}
      <h2 className="mt-3 font-display text-3xl font-semibold leading-tight text-ink sm:text-4xl">{title}</h2>
      {sub && <p className="mt-3 text-sm leading-relaxed text-ink-soft sm:text-base">{sub}</p>}
    </div>
  );
}

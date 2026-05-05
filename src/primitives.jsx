// Reusable UI primitives — buttons, modals, chips, avatars, icons
const { useState, useEffect, useRef, useMemo } = React;

// ── Icons (simple inline SVG) ─────────────────────────────
const Icon = ({ name, size = 16, className = '' }) => {
  const s = size;
  const stroke = 'currentColor';
  const paths = {
    dashboard:  <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></g>,
    contacts:   <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="7" r="2.5"/><path d="M15 14c2.5 0 5 1.6 5 4"/></g>,
    pipeline:   <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="4" height="16" rx="1"/><rect x="10" y="4" width="4" height="10" rx="1"/><rect x="17" y="4" width="4" height="13" rx="1"/></g>,
    surveys:    <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></g>,
    search:     <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></g>,
    plus:       <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round"><path d="M12 5v14M5 12h14"/></g>,
    x:          <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round"><path d="m6 6 12 12M18 6 6 18"/></g>,
    chevron:    <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="m9 6 6 6-6 6"/></g>,
    chevronDown:<g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></g>,
    phone:      <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z"/></g>,
    mail:       <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></g>,
    calendar:   <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 9h18M8 3v4M16 3v4"/></g>,
    note:       <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h12l4 4v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M16 4v4h4M7 13h10M7 17h7"/></g>,
    visit:      <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s7-7 7-13a7 7 0 1 0-14 0c0 6 7 13 7 13z"/><circle cx="12" cy="9" r="2.5"/></g>,
    edit:       <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3z"/></g>,
    filter:     <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5h16l-6 8v6l-4-2v-4L4 5z"/></g>,
    alert:      <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4 2 20h20L12 4z"/><path d="M12 10v5M12 18v.01"/></g>,
    check:      <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5 9-11"/></g>,
    dot:        <g fill={stroke}><circle cx="12" cy="12" r="3"/></g>,
    drag:       <g fill={stroke}><circle cx="9" cy="6" r="1.3"/><circle cx="9" cy="12" r="1.3"/><circle cx="9" cy="18" r="1.3"/><circle cx="15" cy="6" r="1.3"/><circle cx="15" cy="12" r="1.3"/><circle cx="15" cy="18" r="1.3"/></g>,
    archive:    <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8M10 12h4"/></g>,
    download:   <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v12m0 0-4-4m4 4 4-4M4 20h16"/></g>,
    upload:     <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v13M8 7l4-4 4 4M4 20h16"/></g>,
    paperclip:  <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21.44 11.05 12 20.49a7 7 0 0 1-9.9-9.9l9.44-9.44a4.5 4.5 0 0 1 6.36 6.36L8.6 17a2 2 0 0 1-2.83-2.83l7.5-7.5"/></g>,
    eye:        <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></g>,
    bars:       <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round"><path d="M4 18v-7M10 18v-12M16 18v-9M22 18v-5"/></g>,
    tag:        <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3h8l10 10-8 8L3 11V3z"/><circle cx="7.5" cy="7.5" r="1.2" fill={stroke}/></g>,
    logout:     <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 8 6 12l4 4M6 12h12"/></g>,
    menu:       <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></g>,
    funnel:     <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5h16l-6 8v6l-4-2v-4L4 5z"/></g>,
    install:    <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14.7 6.3 17 4l3 3-2.3 2.3M14.7 6.3l-9 9a2 2 0 0 0 0 2.8l.2.2a2 2 0 0 0 2.8 0l9-9M14.7 6.3l3 3"/></g>,
    training:   <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M2 9 12 4l10 5-10 5L2 9z"/><path d="M6 11v5a6 6 0 0 0 12 0v-5"/></g>,
    projects:   <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/><path d="M3 11h18"/></g>,
    contracts:  <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><polyline points="14,3 14,8 19,8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="12" y2="17"/></g>,
  };
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" className={className}>
      {paths[name] || null}
    </svg>
  );
};

// ── Avatar with initials ──────────────────────────────────
const Avatar = ({ seller, size = 26, ring = false }) => {
  if (!seller) return null;
  const fs = Math.round(size * 0.42);
  return (
    <div
      className="inline-flex items-center justify-center rounded-full font-semibold text-white shrink-0"
      style={{
        width: size, height: size, fontSize: fs,
        background: seller.color,
        boxShadow: ring ? `0 0 0 2px #0D0D14, 0 0 0 3px ${seller.color}55` : 'none'
      }}
      title={seller.name}
    >
      {seller.initials}
    </div>
  );
};

// ── Buttons ───────────────────────────────────────────────
const Button = ({ children, onClick, variant = 'ghost', size = 'md', icon, type='button', disabled=false, className='' }) => {
  const pads = size === 'sm' ? 'px-2.5 py-1.5 text-[12px]' : size === 'lg' ? 'px-4 py-2.5 text-[14px]' : 'px-3 py-2 text-[13px]';
  const base = 'inline-flex items-center gap-1.5 rounded-lg font-medium transition-colors focus-ring disabled:opacity-40 disabled:cursor-not-allowed';
  const variants = {
    primary: 'bg-purple2 text-white hover:bg-[#8B4DF2]',
    green:   'bg-green2 text-white hover:bg-[#2AC18F]',
    blue:    'bg-blue2 text-white hover:bg-[#5896F5]',
    ghost:   'text-ink hover:bg-[#1f1f33] border border-transparent',
    outline: 'text-ink hover:bg-[#1f1f33] hairline',
    danger:  'text-[#EF4444] hover:bg-[#2a1a1f] hairline',
  };
  return (
    <button type={type} onClick={onClick} disabled={disabled}
      className={`${base} ${pads} ${variants[variant]} ${className}`}>
      {icon && <Icon name={icon} size={size === 'sm' ? 13 : 14} />}
      {children}
    </button>
  );
};

// ── Chip / Badge ──────────────────────────────────────────
const Chip = ({ children, color = '#8888AA', tint = true, className = '' }) => (
  <span
    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium ${className}`}
    style={{
      color: tint ? color : '#E8E8F0',
      background: tint ? color + '18' : 'transparent',
      border: tint ? `0.5px solid ${color}40` : '0.5px solid #2A2A45',
    }}
  >
    {children}
  </span>
);

// ── Stage chip ────────────────────────────────────────────
const StageChip = ({ stageId }) => {
  const s = window.CRMData.stageById(stageId);
  if (!s) return null;
  return <Chip color={s.color}>{s.label}</Chip>;
};

// ── Progress bar ──────────────────────────────────────────
const Progress = ({ value, color = '#7C3AED', bg = '#2A2A45', height = 4 }) => (
  <div className="rounded-full overflow-hidden" style={{ background: bg, height }}>
    <div style={{ width: Math.max(0, Math.min(100, value)) + '%', background: color, height: '100%' }}/>
  </div>
);

// ── Stage dot-bar (pipeline progress indicator) ───────────
const StageDots = ({ stageId }) => {
  const stages = window.CRMData.STAGES.filter(s => s.id !== 'lost' && s.id !== 'won');
  const curIdx = stages.findIndex(s => s.id === stageId);
  const won = stageId === 'won';
  const lost = stageId === 'lost';
  return (
    <div className="flex items-center gap-1">
      {stages.map((s, i) => {
        const active = won || (!lost && i <= curIdx);
        const color = lost ? '#EF4444' : (won ? '#10B981' : (active ? '#7C3AED' : '#2A2A45'));
        return <div key={s.id} className="h-1 rounded-full flex-1 min-w-[14px]" style={{ background: color }}/>;
      })}
    </div>
  );
};

// ── Modal ─────────────────────────────────────────────────
const Modal = ({ open, onClose, title, subtitle, children, width = 'max-w-2xl', footer }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-auto p-6" style={{ background: 'rgba(5,5,12,0.75)' }}
         onClick={onClose}>
      <div className={`${width} w-full bg-panel rounded-xl hairline fade-in my-auto`} onClick={(e)=>e.stopPropagation()}>
        <div className="flex items-start justify-between px-5 py-4 hairline-b">
          <div>
            <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>
            {subtitle && <p className="text-[12px] text-muted mt-0.5">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="text-muted hover:text-ink p-1 -mr-1 rounded"><Icon name="x" size={18}/></button>
        </div>
        <div className="px-5 py-4">{children}</div>
        {footer && <div className="px-5 py-3 hairline-t flex items-center justify-end gap-2 bg-[#10101c] rounded-b-xl">{footer}</div>}
      </div>
    </div>
  );
};

// ── Form primitives ───────────────────────────────────────
const inputCls = 'w-full bg-[#0D0D14] hairline rounded-lg px-3 py-2 text-[13px] text-ink placeholder-[#6a6a88] focus-ring';

const Field = ({ label, hint, required, children, className='' }) => (
  <label className={`block ${className}`}>
    <span className="text-[11px] font-medium text-muted uppercase tracking-wider flex items-center gap-1 mb-1.5">
      {label}{required && <span className="text-purple2">*</span>}
    </span>
    {children}
    {hint && <span className="text-[11px] text-muted mt-1 block">{hint}</span>}
  </label>
);

const TextInput = ({ value, onChange, placeholder, type='text', ...rest }) => (
  <input type={type} value={value ?? ''} onChange={(e)=>onChange(e.target.value)}
    placeholder={placeholder} className={inputCls} {...rest}/>
);

const Textarea = ({ value, onChange, placeholder, rows=3 }) => (
  <textarea value={value ?? ''} onChange={(e)=>onChange(e.target.value)}
    placeholder={placeholder} rows={rows} className={inputCls + ' resize-none'}/>
);

const Select = ({ value, onChange, options, placeholder }) => (
  <div className="relative">
    <select value={value ?? ''} onChange={(e)=>onChange(e.target.value)}
      className={inputCls + ' appearance-none pr-8 cursor-pointer'}>
      {placeholder && <option value="">{placeholder}</option>}
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
    <div className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-muted">
      <Icon name="chevronDown" size={14}/>
    </div>
  </div>
);

const Checkbox = ({ checked, onChange, label }) => (
  <label className="flex items-center gap-2 cursor-pointer select-none text-[13px]">
    <span
      onClick={()=>onChange(!checked)}
      className="w-[16px] h-[16px] rounded-[4px] hairline flex items-center justify-center shrink-0"
      style={{ background: checked ? '#7C3AED' : '#0D0D14', borderColor: checked ? '#7C3AED' : '#2A2A45' }}
    >
      {checked && <Icon name="check" size={12} className="text-white"/>}
    </span>
    <span className="text-ink">{label}</span>
  </label>
);

// ── Empty state ───────────────────────────────────────────
const EmptyState = ({ icon='search', title, subtitle, action }) => (
  <div className="flex flex-col items-center justify-center text-center py-14 px-6">
    <div className="w-10 h-10 rounded-full hairline flex items-center justify-center text-muted mb-3">
      <Icon name={icon} size={18}/>
    </div>
    <h3 className="text-[13px] font-medium text-ink">{title}</h3>
    {subtitle && <p className="text-[12px] text-muted mt-1 max-w-[320px]">{subtitle}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

// Expose
Object.assign(window, {
  Icon, Avatar, Button, Chip, StageChip, Progress, StageDots,
  Modal, Field, TextInput, Textarea, Select, Checkbox, EmptyState, inputCls
});

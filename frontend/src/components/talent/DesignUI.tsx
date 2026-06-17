// Shared presentational components ported from the Talent Match Figma design.
import { useRef, useEffect, useState } from 'react';
import { ChevronDown, CheckCircle2, XCircle, Check } from 'lucide-react';
import type {
  Skill, SkillLevel, TalentStatus, PositionStatus, Origin,
} from '../../data/talentDesignData';

export function Avatar({
  initials,
  color,
  size = 'md',
}: {
  initials: string;
  color: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const sizes = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
  };
  return (
    <div
      className={`${sizes[size]} rounded-full flex items-center justify-center font-semibold text-white flex-shrink-0`}
      style={{ backgroundColor: color }}
    >
      {initials}
    </div>
  );
}

export function StatusBadge({ status }: { status: TalentStatus }) {
  if (status === 'Disponible') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
        Disponible
      </span>
    );
  }
  if (status === 'Inactivo') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-500 border border-gray-200">
        <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
        Inactivo
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
      Asignado
    </span>
  );
}

export function PositionStatusBadge({ status }: { status: PositionStatus }) {
  const cfg: Record<PositionStatus, string> = {
    Abierta: 'bg-violet-50 text-violet-700 border-violet-200',
    'En proceso': 'bg-amber-50 text-amber-700 border-amber-200',
    Cubierta: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${cfg[status]}`}
    >
      {status}
    </span>
  );
}

export function OriginBadge({ origin }: { origin: Origin }) {
  if (origin === 'Interno') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
        Interno
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-50 text-purple-700 border border-purple-200">
      Externo
    </span>
  );
}

export function SkillChip({
  skill,
  variant = 'neutral',
}: {
  skill: Skill | string;
  variant?: 'neutral' | 'covered' | 'missing';
}) {
  const name = typeof skill === 'string' ? skill : skill.name;
  const level = typeof skill === 'string' ? null : skill.level;

  const levelColors: Record<SkillLevel, string> = {
    'básico': 'bg-slate-100 text-slate-600',
    intermedio: 'bg-indigo-50 text-indigo-700',
    avanzado: 'bg-violet-100 text-violet-800',
  };

  if (variant === 'covered') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
        <CheckCircle2 size={11} />
        {name}
      </span>
    );
  }
  if (variant === 'missing') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-red-50 text-red-600 border border-red-200">
        <XCircle size={11} />
        {name}
      </span>
    );
  }

  const bgClass = level ? levelColors[level] : 'bg-slate-100 text-slate-600';
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${bgClass}`}>
      {name}
      {level && <span className="opacity-50">· {level}</span>}
    </span>
  );
}

export function MultiSelectFilter({
  selected,
  onChange,
  options,
  placeholder,
  testId,
}: {
  selected: string[];
  onChange: (v: string[]) => void;
  options: string[];
  placeholder: string;
  testId?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggle = (opt: string) =>
    onChange(selected.includes(opt) ? selected.filter((s) => s !== opt) : [...selected, opt]);

  const label =
    selected.length === 0
      ? placeholder
      : selected.length === 1
      ? selected[0]
      : `${placeholder} (${selected.length})`;

  const active = selected.length > 0;

  return (
    <div className="relative" ref={ref} data-testid={testId}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-1.5 pl-3 pr-2.5 py-2.5 rounded-xl border text-sm transition cursor-pointer whitespace-nowrap ${
          active
            ? 'border-violet-400 bg-violet-50 text-violet-700 font-medium'
            : 'border-gray-200 bg-white text-gray-400'
        }`}
      >
        {label}
        {active && (
          <span
            onClick={(e) => { e.stopPropagation(); onChange([]); }}
            className="ml-0.5 text-violet-400 hover:text-violet-600 transition"
          >
            ×
          </span>
        )}
        <ChevronDown size={13} className={`text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute top-full mt-1.5 left-0 z-50 bg-white border border-gray-200 rounded-xl shadow-lg py-1 min-w-[160px]">
          {options.map((opt) => {
            const checked = selected.includes(opt);
            return (
              <button
                key={opt}
                type="button"
                onClick={() => toggle(opt)}
                className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-left hover:bg-gray-50 transition"
              >
                <span
                  className={`w-4 h-4 rounded flex items-center justify-center border flex-shrink-0 transition ${
                    checked ? 'bg-violet-600 border-violet-600' : 'border-gray-300'
                  }`}
                >
                  {checked && <Check size={10} className="text-white" strokeWidth={3} />}
                </span>
                <span className={checked ? 'text-violet-700 font-medium' : 'text-gray-700'}>{opt}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function SelectFilter({
  value,
  onChange,
  options,
  placeholder,
  testId,
  label,
  active,
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
  label?: string;
  placeholder?: string;
  testId?: string;
  active?: boolean;
}) {
  return (
    <div className={`relative flex items-center gap-0 rounded-xl border overflow-hidden focus-within:ring-2 focus-within:ring-violet-500/30 focus-within:border-violet-400 transition ${
      active ? 'border-violet-400 bg-violet-50' : 'border-gray-200 bg-white'
    }`}>
      {label && (
        <span className="pl-3 text-xs text-gray-400 whitespace-nowrap select-none">
          {label}:
        </span>
      )}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        data-testid={testId}
        className={`appearance-none ${label ? 'pl-1.5' : 'pl-3'} pr-8 py-2.5 text-sm bg-transparent focus:outline-none cursor-pointer whitespace-nowrap ${
          active ? 'text-violet-700 font-medium' : 'text-gray-400'
        }`}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
      <ChevronDown
        size={13}
        className={`absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none ${active ? 'text-violet-400' : 'text-gray-400'}`}
      />
    </div>
  );
}

export function InputField({
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition"
    />
  );
}

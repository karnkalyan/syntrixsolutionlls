import React, { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MoreHorizontal, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/utils';

// --- Card (Crisp White Elevated Surface) ---
export const Card: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, ...props }) => (
  <div
    className={cn(
      'rounded-xl border border-[#e2e9f4] bg-white text-[#15253e] shadow-[0_2px_10px_rgba(16,34,67,0.04)]',
      className
    )}
    {...props}
  />
);

export const CardHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, ...props }) => (
  <div className={cn('flex flex-col space-y-1 px-5 py-4', className)} {...props} />
);

export const CardTitle: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = ({ className, ...props }) => (
  <h3 className={cn('text-base font-bold leading-snug tracking-tight text-[#182d4c]', className)} {...props} />
);

export const CardDescription: React.FC<React.HTMLAttributes<HTMLParagraphElement>> = ({ className, ...props }) => (
  <p className={cn('text-xs text-[#61728b]', className)} {...props} />
);

export const CardContent: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, ...props }) => (
  <div className={cn('px-5 pb-5 pt-0', className)} {...props} />
);

export const CardFooter: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, ...props }) => (
  <div className={cn('flex items-center px-5 pb-5 pt-0', className)} {...props} />
);

// --- Button (Standard Tailwind v3 Sizes & Crisp Padding) ---
type ButtonVariant = 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
type ButtonSize = 'default' | 'sm' | 'lg' | 'icon';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantClasses: Record<ButtonVariant, string> = {
  default: 'bg-[#102243] text-white hover:bg-[#1a3363] shadow-sm',
  destructive: 'bg-[#D52036] text-white hover:bg-red-700 shadow-sm',
  outline: 'border border-[#d8e1ef] bg-white hover:bg-[#f0f5ff] text-[#274872]',
  secondary: 'bg-[#eaf1fd] text-[#2254ae] hover:bg-[#dce8fc]',
  ghost: 'hover:bg-[#edf3ff] text-[#42618d]',
  link: 'text-[#2460d9] underline-offset-4 hover:underline',
};

const sizeClasses: Record<ButtonSize, string> = {
  default: 'h-9 px-4 py-2 text-xs sm:text-sm',
  sm: 'h-8 px-3 py-1.5 text-xs',
  lg: 'h-10 px-5 py-2.5 text-sm',
  icon: 'h-8 w-8 p-0',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'default', type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2460d9]/30 disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:scale-[0.98]',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    />
  )
);
Button.displayName = 'Button';

// --- Input / Textarea / Select / Label ---
export const Label: React.FC<React.LabelHTMLAttributes<HTMLLabelElement>> = ({ className, ...props }) => (
  <label
    className={cn('text-xs font-semibold leading-none text-[#425b7b] block mb-1.5', className)}
    {...props}
  />
);

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'flex h-9 w-full rounded-lg border border-[#d8e1ef] bg-white px-3 py-1.5 text-sm text-[#15253e] placeholder:text-[#7c90aa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2460d9]/20 focus-visible:border-[#7099ef] disabled:cursor-not-allowed disabled:opacity-50 transition-all',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'flex min-h-[80px] w-full rounded-lg border border-[#d8e1ef] bg-white px-3 py-2 text-sm text-[#15253e] placeholder:text-[#7c90aa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2460d9]/20 focus-visible:border-[#7099ef] disabled:cursor-not-allowed disabled:opacity-50 transition-all',
        className
      )}
      {...props}
    />
  )
);
Textarea.displayName = 'Textarea';

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'flex h-9 w-full rounded-lg border border-[#d8e1ef] bg-white px-3 py-1.5 text-sm text-[#15253e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2460d9]/20 focus-visible:border-[#7099ef] disabled:cursor-not-allowed disabled:opacity-50 transition-all',
        className
      )}
      {...props}
    />
  )
);
Select.displayName = 'Select';

// --- Badge ---
type BadgeVariant = 'default' | 'secondary' | 'success' | 'warning' | 'destructive' | 'info' | 'purple' | 'outline';

const badgeVariants: Record<BadgeVariant, string> = {
  default: 'bg-[#102243] text-white border-transparent',
  secondary: 'bg-[#edf1f7] text-[#4a607d] border-[#e2e8f0]',
  success: 'bg-[#e1f5ef] text-[#076d56] border-[#bfe8dc]',
  warning: 'bg-[#fff1e4] text-[#a04b16] border-[#f9d8ba]',
  destructive: 'bg-[#ffebef] text-[#a94256] border-[#f8c7d1]',
  info: 'bg-[#e8f0ff] text-[#2458b3] border-[#c8dcff]',
  purple: 'bg-[#f0eaff] text-[#6443a7] border-[#dcd0fb]',
  outline: 'bg-white text-[#425b7b] border-[#dfe7f3]',
};

export const Badge: React.FC<React.HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }> = ({
  className,
  variant = 'default',
  ...props
}) => (
  <span
    className={cn(
      'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold transition-colors whitespace-nowrap',
      badgeVariants[variant],
      className
    )}
    {...props}
  />
);

// --- Switch ---
export const Switch: React.FC<{
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  ariaLabel?: string;
}> = ({ checked, onCheckedChange, disabled, ariaLabel }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    disabled={disabled}
    onClick={() => onCheckedChange(!checked)}
    className={cn(
      'relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2460d9]/30 disabled:cursor-not-allowed disabled:opacity-50',
      checked ? 'bg-emerald-600' : 'bg-slate-300'
    )}
  >
    <span
      className={cn(
        'pointer-events-none block h-4 w-4 rounded-full bg-white shadow-sm ring-0 transition-transform',
        checked ? 'translate-x-4' : 'translate-x-0'
      )}
    />
  </button>
);

// --- Compact Table ---
export const Table: React.FC<React.TableHTMLAttributes<HTMLTableElement>> = ({ className, ...props }) => (
  <div className="relative w-full overflow-x-auto rounded-lg border border-[#e2e9f4] bg-white">
    <table className={cn('w-full caption-bottom text-[13px] text-left', className)} {...props} />
  </div>
);

export const TableHeader: React.FC<React.HTMLAttributes<HTMLTableSectionElement>> = ({ className, ...props }) => (
  <thead className={cn('bg-[#f5f8fd] border-b border-[#e2e9f4]', className)} {...props} />
);

export const TableBody: React.FC<React.HTMLAttributes<HTMLTableSectionElement>> = ({ className, ...props }) => (
  <tbody className={cn('[&_tr:last-child]:border-0 divide-y divide-[#edf1f7] bg-white', className)} {...props} />
);

export const TableRow: React.FC<React.HTMLAttributes<HTMLTableRowElement>> = ({ className, ...props }) => (
  <tr className={cn('transition-colors hover:bg-[#f4f8ff]', className)} {...props} />
);

export const TableHead: React.FC<React.ThHTMLAttributes<HTMLTableCellElement>> = ({ className, ...props }) => (
  <th
    className={cn(
      'h-9 px-3 text-left align-middle font-bold text-[11px] uppercase tracking-wider text-[#536b88] whitespace-nowrap',
      className
    )}
    {...props}
  />
);

export const TableCell: React.FC<React.TdHTMLAttributes<HTMLTableCellElement>> = ({ className, ...props }) => (
  <td className={cn('px-3 py-2.5 align-middle text-[#304969]', className)} {...props} />
);

// --- Action Dropdown Menu ---
export interface DropdownActionItem {
  label: string;
  icon?: React.ElementType;
  onClick: () => void;
  destructive?: boolean;
  disabled?: boolean;
  separatorBefore?: boolean;
}

export const ActionDropdown: React.FC<{
  items: DropdownActionItem[];
  label?: string;
}> = ({ items, label = 'Row actions' }) => {
  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleEsc);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const toggleMenu = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!open && ref.current) {
      const rect = ref.current.getBoundingClientRect();
      setOpenUp(window.innerHeight - rect.bottom < 220);
    }
    setOpen((prev) => !prev);
  };

  return (
    <div ref={ref} className="relative inline-block text-left">
      <button
        type="button"
        onClick={toggleMenu}
        aria-label={label}
        aria-expanded={open}
        className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-transparent text-[#42618d] hover:border-[#d8e1ef] hover:bg-[#edf3ff] transition-all cursor-pointer"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: openUp ? 4 : -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: openUp ? 4 : -4 }}
            transition={{ duration: 0.14, ease: 'easeOut' }}
            className={cn(
              'absolute right-0 z-50 w-44 rounded-lg border border-[#d8e1ef] bg-white p-1 shadow-lg',
              openUp ? 'bottom-full mb-1' : 'top-full mt-1'
            )}
          >
            {items.map((item, idx) => (
              <React.Fragment key={item.label + idx}>
                {item.separatorBefore && <div className="my-1 h-px bg-[#edf1f7]" />}
                <button
                  type="button"
                  disabled={item.disabled}
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpen(false);
                    item.onClick();
                  }}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs font-semibold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed',
                    item.destructive
                      ? 'text-[#c92a3e] hover:bg-[#ffebef]'
                      : 'text-[#243b5a] hover:bg-[#edf3ff] hover:text-[#102243]'
                  )}
                >
                  {item.icon && <item.icon className="h-3.5 w-3.5 shrink-0" />}
                  <span className="truncate">{item.label}</span>
                </button>
              </React.Fragment>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// --- Table Pagination Hook & Component ---
export function usePagination<T>(items: T[], defaultPageSize = 10) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);

  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const paginatedItems = useMemo(() => {
    const start = (page - 1) * pageSize;
    return items.slice(start, start + pageSize);
  }, [items, page, pageSize]);

  return {
    page,
    setPage,
    pageSize,
    setPageSize: (size: number) => {
      setPageSize(size);
      setPage(1);
    },
    totalItems,
    totalPages,
    paginatedItems,
  };
}

export const TablePagination: React.FC<{
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  noun?: string;
}> = ({ page, totalPages, totalItems, pageSize, onPageChange, onPageSizeChange, noun = 'records' }) => {
  const start = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(totalItems, page * pageSize);

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    const maxButtons = 5;
    let startP = Math.max(1, page - 2);
    let endP = Math.min(totalPages, startP + maxButtons - 1);
    if (endP - startP < maxButtons - 1) {
      startP = Math.max(1, endP - maxButtons + 1);
    }
    for (let i = startP; i <= endP; i++) pages.push(i);
    return pages;
  }, [page, totalPages]);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-[#edf1f7] text-xs text-[#61728b]">
      <div className="flex items-center gap-3">
        <span>
          Showing <strong className="text-[#182d4c]">{start}–{end}</strong> of{' '}
          <strong className="text-[#182d4c]">{totalItems}</strong> {noun}
        </span>
        <div className="flex items-center gap-1.5">
          <span className="hidden sm:inline">Rows:</span>
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="h-7 rounded-md border border-[#d8e1ef] bg-white px-2 text-xs font-semibold text-[#182d4c] focus:outline-none focus:ring-2 focus:ring-[#2460d9]/20"
          >
            {[5, 10, 25, 50].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex items-center gap-1">
        <Button
          size="sm"
          variant="outline"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="h-7 px-2.5"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Prev</span>
        </Button>

        {pageNumbers.map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => onPageChange(num)}
            className={cn(
              'h-7 min-w-[28px] px-2 rounded-md text-xs font-bold transition-all cursor-pointer',
              num === page
                ? 'bg-[#102243] text-white shadow-sm'
                : 'text-[#42618d] hover:bg-[#edf3ff]'
            )}
          >
            {num}
          </button>
        ))}

        <Button
          size="sm"
          variant="outline"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="h-7 px-2.5"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
};

// --- Separator ---
export const Separator: React.FC<{ className?: string }> = ({ className }) => (
  <div className={cn('h-px w-full bg-[#e5ebf4]', className)} />
);

// --- Framer Motion Page Transition Wrapper ---
export const PageTransition: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className,
}) => (
  <motion.div
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -6 }}
    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
    className={cn('w-full', className)}
  >
    {children}
  </motion.div>
);

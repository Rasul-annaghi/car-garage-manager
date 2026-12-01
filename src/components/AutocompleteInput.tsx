import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';

interface AutocompleteInputProps {
  id: string;
  label: string;
  required?: boolean;
  maxLength?: number;
  value: string;
  onChange: (value: string) => void;
  onSelect?: (value: string) => void;
  suggestions: readonly string[];
  placeholder?: string;
  error?: string;
  errorId?: string;
}

export function sortAutocompleteSuggestions(
  suggestions: readonly string[],
  query: string,
): string[] {
  const normalizedQuery = query.trim().toLowerCase();
  const filtered = suggestions.filter(
    (item) => item.toLowerCase() !== normalizedQuery || suggestions.length > 1,
  );

  if (!normalizedQuery) {
    return filtered;
  }

  return [...filtered].sort((a, b) => {
    const aLower = a.toLowerCase();
    const bLower = b.toLowerCase();
    const aStarts = aLower.startsWith(normalizedQuery);
    const bStarts = bLower.startsWith(normalizedQuery);

    if (aStarts !== bStarts) {
      return aStarts ? -1 : 1;
    }

    const aIncludes = aLower.includes(normalizedQuery);
    const bIncludes = bLower.includes(normalizedQuery);

    if (aIncludes !== bIncludes) {
      return aIncludes ? -1 : 1;
    }

    return a.localeCompare(b);
  });
}

export function AutocompleteInput({
  id,
  label,
  required = false,
  maxLength,
  value,
  onChange,
  onSelect,
  suggestions,
  placeholder,
  error,
  errorId,
}: AutocompleteInputProps) {
  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const visibleSuggestions = sortAutocompleteSuggestions(suggestions, value);
  const showMenu = open && visibleSuggestions.length > 0;

  useEffect(() => {
    setActiveIndex(-1);
  }, [value, suggestions.length]);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  const selectItem = (item: string) => {
    onChange(item);
    onSelect?.(item);
    setOpen(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!showMenu) {
      if (event.key === 'ArrowDown' && visibleSuggestions.length > 0) {
        event.preventDefault();
        setOpen(true);
        setActiveIndex(0);
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % visibleSuggestions.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? visibleSuggestions.length - 1 : prev - 1));
    } else if (event.key === 'Enter' && activeIndex >= 0 && activeIndex < visibleSuggestions.length) {
      event.preventDefault();
      selectItem(visibleSuggestions[activeIndex]);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      setActiveIndex(-1);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <label htmlFor={id} className="block text-xs font-semibold text-zinc-200">
        {label} {required && <span className="text-[#E63946]">*</span>}
      </label>
      <input
        id={id}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showMenu}
        aria-controls={showMenu ? listboxId : undefined}
        aria-activedescendant={
          showMenu && activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined
        }
        autoComplete="off"
        required={required}
        maxLength={maxLength}
        value={value}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        aria-invalid={Boolean(error)}
        aria-describedby={error && errorId ? errorId : undefined}
        className={`mt-1.5 block w-full rounded-xl border bg-[#161618] px-4 py-3 text-sm text-white placeholder-[#5A5A60] transition-colors focus:outline-none ${
          error ? 'border-[#E63946]' : 'border-[#262629] focus:border-[#E63946]'
        }`}
      />

      {showMenu && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label={`${label} suggestions`}
          className="absolute left-0 right-0 z-30 mt-1.5 max-h-56 overflow-y-auto rounded-xl border border-[#262629] bg-[#161618]/98 p-1.5 shadow-[0_18px_48px_rgba(0,0,0,0.75)] backdrop-blur-md"
        >
          {visibleSuggestions.map((item, index) => {
            const isActive = index === activeIndex;
            const isExactMatch = item.toLowerCase() === value.trim().toLowerCase();
            return (
              <li
                key={item}
                id={`${listboxId}-opt-${index}`}
                role="option"
                aria-selected={isActive || isExactMatch}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  selectItem(item);
                }}
                className={`flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors ${
                  isActive
                    ? 'bg-[#E63946]/20 text-white'
                    : isExactMatch
                      ? 'bg-white/[0.06] text-white'
                      : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                <span className="truncate">{item}</span>
                {isExactMatch && (
                  <span className="ml-2 shrink-0 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#E63946]">
                    Selected
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {error && (
        <p id={errorId} className="mt-1.5 text-xs text-[#ff7580]">
          {error}
        </p>
      )}
    </div>
  );
}

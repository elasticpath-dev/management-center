"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type ComboboxOption = {
  value: string;
  label: string;
};

export type ComboboxProps = {
  label?: string;
  options: ComboboxOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  noResultsText?: string;
  wrapperClassName?: string;
  disabled?: boolean;
};

export function Combobox({
  label,
  options,
  value,
  onChange,
  placeholder = "Search…",
  noResultsText = "No results",
  wrapperClassName,
  disabled,
}: ComboboxProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const [dropdownStyle, setDropdownStyle] = useState<CSSProperties>({});
  const [mounted, setMounted] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => setMounted(true), []);

  const selectedOption = options.find((option) => option.value === value) ?? null;

  const filtered = query.trim()
    ? options.filter(
        (option) =>
          option.label.toLowerCase().includes(query.toLowerCase()) ||
          option.value.toLowerCase().includes(query.toLowerCase()),
      )
    : options;

  function computePosition() {
    if (!inputRef.current) return;
    const rect = inputRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const dropdownHeight = Math.min(filtered.length * 36 + 8, 240);
    const openUpward =
      spaceBelow < dropdownHeight + 8 && rect.top > dropdownHeight + 8;
    setDropdownStyle({
      position: "fixed",
      left: rect.left,
      width: rect.width,
      maxHeight: 240,
      zIndex: 9999,
      ...(openUpward
        ? { bottom: window.innerHeight - rect.top + 4 }
        : { top: rect.bottom + 4 }),
    });
  }

  function openDropdown() {
    if (disabled) return;
    computePosition();
    setQuery("");
    setActiveIndex(-1);
    setOpen(true);
  }

  function closeDropdown() {
    setOpen(false);
    setQuery("");
    setActiveIndex(-1);
  }

  function selectOption(option: ComboboxOption) {
    onChange(option.value);
    closeDropdown();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!open) {
      if (event.key === "ArrowDown" || event.key === "Enter") openDropdown();
      return;
    }
    if (event.key === "Escape") {
      closeDropdown();
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => Math.min(index + 1, filtered.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (activeIndex >= 0 && filtered[activeIndex]) {
        selectOption(filtered[activeIndex]);
      }
    }
  }

  // Scroll the active option into view while navigating with the keyboard.
  useEffect(() => {
    if (activeIndex < 0 || !listRef.current) return;
    const activeElement = listRef.current.children[activeIndex] as
      | HTMLElement
      | undefined;
    activeElement?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  // Close when clicking outside the input or the portal dropdown.
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (
        wrapperRef.current?.contains(target) ||
        listRef.current?.parentElement?.contains(target)
      ) {
        return;
      }
      closeDropdown();
    };
    const handleReposition = () => computePosition();
    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <div ref={wrapperRef} className={cn("flex flex-col gap-1.5", wrapperClassName)}>
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-ink-700">
          {label}
        </label>
      )}

      <div className="relative">
        <input
          ref={inputRef}
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-listbox`}
          aria-autocomplete="list"
          disabled={disabled}
          value={open ? query : (selectedOption?.label ?? "")}
          placeholder={selectedOption?.label ?? placeholder}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(0);
          }}
          onFocus={openDropdown}
          onClick={openDropdown}
          onKeyDown={handleKeyDown}
          className={cn(
            "h-10 w-full cursor-pointer rounded-lg border bg-white pl-3 pr-9 text-sm text-ink-900",
            "placeholder:text-ink-400",
            "transition-colors duration-150",
            "focus:outline-none focus:ring-2 focus:ring-offset-0",
            "disabled:cursor-not-allowed disabled:bg-ink-50 disabled:opacity-50",
            "border-ink-200 focus:border-brand-500 focus:ring-brand-500/20",
          )}
        />
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 transition-transform",
            open && "rotate-180",
          )}
        />
      </div>

      {mounted &&
        open &&
        createPortal(
          <div
            style={dropdownStyle}
            className="overflow-y-auto rounded-lg border border-ink-200 bg-white py-1 shadow-lg"
          >
            <div ref={listRef} role="listbox" id={`${id}-listbox`}>
              {filtered.length === 0 ? (
                <p className="px-3 py-2 text-sm text-ink-500">{noResultsText}</p>
              ) : (
                filtered.map((option, index) => {
                  const isSelected = option.value === value;
                  const isActive = index === activeIndex;
                  return (
                    <div
                      key={option.value}
                      role="option"
                      aria-selected={isSelected}
                      onPointerDown={(event) => {
                        event.preventDefault();
                        selectOption(option);
                      }}
                      onMouseEnter={() => setActiveIndex(index)}
                      className={cn(
                        "flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm",
                        isActive ? "bg-ink-100 text-ink-950" : "text-ink-700",
                      )}
                    >
                      <span className="min-w-0 truncate">{option.label}</span>
                      {isSelected && (
                        <Check size={14} className="shrink-0 text-brand-600" />
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

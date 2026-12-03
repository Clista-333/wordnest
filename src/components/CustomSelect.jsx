import { useEffect, useMemo, useRef, useState } from 'react';

/**
 * 轻量自定义下拉选择组件。
 * 不引入 Radix/Headless UI，纯手写以保持依赖零增长。
 *
 * Props:
 *   options    — [{ value: string|number, label: string }]
 *   value      — 当前选中 value
 *   onChange   — (value) => void
 *   label      — 可选的字段标签（显示在上方，仅装饰）
 *   ariaLabel  — 可访问性标签
 *   placeholder — 占位文字
 */
export default function CustomSelect({ options, value, onChange, label, ariaLabel, placeholder }) {
  const [open, setOpen] = useState(false);
  const [focusIndex, setFocusIndex] = useState(-1);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const panelRef = useRef(null);
  const currentLabel = useMemo(
    () => options.find((opt) => String(opt.value) === String(value))?.label || placeholder || '请选择',
    [options, value, placeholder],
  );

  // 点击外部关闭 —— 用 pointerdown 以更早拦截移动端 tap，避免穿透到下层元素。
  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false);
        setFocusIndex(-1);
      }
    };
    const onKey = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        setFocusIndex(-1);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // 打开后将焦点移到当前选中项，方向键可用。
  useEffect(() => {
    if (!open) return;
    const selectedIdx = options.findIndex((opt) => String(opt.value) === String(value));
    setFocusIndex(selectedIdx >= 0 ? selectedIdx : 0);
    // 下一帧再 scroll，确保 DOM 已渲染
    window.requestAnimationFrame(() => {
      const panel = panelRef.current;
      if (!panel) return;
      const target = panel.querySelector('[data-focused="true"]');
      target?.scrollIntoView({ block: 'nearest' });
    });
  }, [open, options, value]);

  const handleTriggerClick = () => setOpen((prev) => !prev);

  const handleKeyDown = (event) => {
    if (!open) {
      if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown') {
        event.preventDefault();
        setOpen(true);
      }
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setFocusIndex((idx) => (idx + 1) % options.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setFocusIndex((idx) => (idx - 1 + options.length) % options.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (focusIndex >= 0 && focusIndex < options.length) {
        select(options[focusIndex].value);
      }
    }
  };

  const select = (v) => {
    if (String(v) === String(value)) {
      setOpen(false);
      setFocusIndex(-1);
      return;
    }
    onChange(v);
    setOpen(false);
    setFocusIndex(-1);
    triggerRef.current?.focus();
  };

  return (
    <div className="custom-select" ref={rootRef}>
      {label && <span className="custom-select-label">{label}</span>}
      <button
        ref={triggerRef}
        type="button"
        className={`custom-select-trigger ${open ? 'is-open' : ''}`}
        onClick={handleTriggerClick}
        onKeyDown={handleKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel || label}
      >
        <span className={`custom-select-value ${!options.some((o) => String(o.value) === String(value)) ? 'is-placeholder' : ''}`}>
          {currentLabel}
        </span>
        <svg
          className="custom-select-chevron"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {open && (
        <ul ref={panelRef} className="custom-select-panel" role="listbox">
          {options.map((opt, idx) => {
            const selected = String(opt.value) === String(value);
            const focused = idx === focusIndex;
            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={selected}
                data-focused={focused}
                className={`custom-select-option ${selected ? 'is-selected' : ''} ${focused ? 'is-focused' : ''}`}
                onPointerDown={(e) => { e.preventDefault(); select(opt.value); }}
                onMouseEnter={() => setFocusIndex(idx)}
              >
                <span className="custom-select-option-label">{opt.label}</span>
                <svg
                  className="custom-select-check"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

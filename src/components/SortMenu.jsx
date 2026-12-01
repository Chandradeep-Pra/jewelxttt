import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CaretDown, Check, X } from '@phosphor-icons/react';
import './SortMenu.css';

function focusOption(button, scrollBox) {
  if (!button || !scrollBox) return;
  button.focus({ preventScroll: true });
  const top =
    button.getBoundingClientRect().top -
    scrollBox.getBoundingClientRect().top +
    scrollBox.scrollTop;
  if (top < scrollBox.scrollTop) scrollBox.scrollTop = top;
  else if (top + button.offsetHeight > scrollBox.scrollTop + scrollBox.clientHeight)
    scrollBox.scrollTop = top + button.offsetHeight - scrollBox.clientHeight;
}

export function SortMenu({ value, onChange, options, label = 'Sort jewellery' }) {
  const id = useId();
  const trigger = useRef(null);
  const panel = useRef(null);
  const optionButtons = useRef([]);
  const initialFocus = useRef(0);
  const restoreFocus = useRef(true);
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState(() => matchMedia('(max-width: 600px)').matches);
  const [active, setActive] = useState(0);
  const selected = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const close = useCallback((restore = true) => {
    restoreFocus.current = restore;
    setOpen(false);
  }, []);
  const show = (index = selected) => {
    initialFocus.current = index;
    restoreFocus.current = true;
    setActive(index);
    setOpen(true);
  };
  const choose = (index) => {
    onChange(options[index].value);
    close();
  };

  useEffect(() => {
    const query = matchMedia('(max-width: 600px)');
    const resize = () => {
      close();
      setPhone(query.matches);
    };
    query.addEventListener('change', resize);
    return () => query.removeEventListener('change', resize);
  }, [close]);

  useLayoutEffect(() => {
    if (!open) return;
    const app = document.getElementById('root');
    const previousInert = app?.inert;
    const previousOverflow = document.documentElement.style.overflow;
    if (phone) {
      if (app) app.inert = true;
      document.documentElement.style.overflow = 'hidden';
    }
    const position = () => {
      const height = window.visualViewport?.height ?? innerHeight;
      panel.current?.style.setProperty('--sort-viewport-height', `${height}px`);
      if (phone || !panel.current || !trigger.current) return;
      const anchor = trigger.current.getBoundingClientRect();
      if (anchor.bottom < 0 || anchor.top > height || !trigger.current.getClientRects().length) {
        close(false);
        return;
      }
      const box = panel.current.getBoundingClientRect();
      const fullHeight = panel.current.scrollHeight + 2;
      const below = height - anchor.bottom - 16;
      const above = anchor.top - 16;
      const upwards = below < fullHeight && above > below;
      const available = Math.max(64, upwards ? above : below);
      panel.current.style.maxHeight = `${available}px`;
      panel.current.style.left = `${Math.max(8, Math.min(anchor.right - box.width, innerWidth - box.width - 8))}px`;
      panel.current.style.top = `${upwards ? Math.max(8, anchor.top - Math.min(fullHeight, available) - 8) : anchor.bottom + 8}px`;
    };
    position();
    focusOption(
      optionButtons.current[initialFocus.current],
      phone ? panel.current.querySelector('.sort-options') : panel.current,
    );
    const outside = (event) => {
      if (panel.current?.contains(event.target) || trigger.current?.contains(event.target)) return;
      const newControl = event.target.closest('button,a[href],input,select,textarea,[tabindex]');
      close(!newControl);
    };
    const focusOutside = (event) => {
      if (!phone && !panel.current?.contains(event.target) && event.target !== trigger.current)
        close(false);
    };
    const navigate = () => close(false);
    if (!phone) document.addEventListener('pointerdown', outside, true);
    document.addEventListener('focusin', focusOutside);
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    window.visualViewport?.addEventListener('resize', position);
    window.addEventListener('popstate', navigate);
    window.addEventListener('hashchange', navigate);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('focusin', focusOutside);
      window.removeEventListener('resize', position);
      window.removeEventListener('scroll', position, true);
      window.visualViewport?.removeEventListener('resize', position);
      window.removeEventListener('popstate', navigate);
      window.removeEventListener('hashchange', navigate);
      if (phone) {
        if (app) app.inert = previousInert;
        document.documentElement.style.overflow = previousOverflow;
      }
      if (restoreFocus.current && trigger.current?.isConnected)
        trigger.current.focus({ preventScroll: true });
    };
  }, [open, phone, close]);

  const keyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
      return;
    }
    if (event.key === 'Tab') {
      if (phone) {
        const stops = [...panel.current.querySelectorAll('button')].filter(
          (el) => el.tabIndex >= 0,
        );
        const first = stops[0],
          last = stops.at(-1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      } else {
        const stops = [
          ...document.querySelectorAll('button,a[href],input,select,textarea,[tabindex]'),
        ].filter(
          (el) =>
            el.tabIndex >= 0 &&
            !el.disabled &&
            el.getClientRects().length &&
            !el.closest('[inert],[hidden]') &&
            !panel.current.contains(el),
        );
        const next = stops[stops.indexOf(trigger.current) + (event.shiftKey ? -1 : 1)];
        if (next) {
          event.preventDefault();
          close(false);
          next.focus();
        } else close(false);
      }
      return;
    }
    if (event.target.getAttribute('role') !== 'option') return;
    let next;
    if (event.key === 'ArrowDown') next = (active + 1) % options.length;
    if (event.key === 'ArrowUp') next = (active - 1 + options.length) % options.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = options.length - 1;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      choose(active);
      return;
    }
    if (
      next === undefined &&
      event.key.length === 1 &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      const search = event.key.toLocaleLowerCase();
      for (let offset = 1; offset <= options.length; offset++) {
        const index = (active + offset) % options.length;
        if (options[index].label.toLocaleLowerCase().startsWith(search)) {
          next = index;
          break;
        }
      }
    }
    if (next !== undefined) {
      event.preventDefault();
      setActive(next);
      focusOption(
        optionButtons.current[next],
        phone ? panel.current.querySelector('.sort-options') : panel.current,
      );
    }
  };

  const menu = (
    <div
      className={`sort-panel${phone ? ' is-sheet' : ''}`}
      ref={panel}
      id={`${id}-panel`}
      role={phone ? 'dialog' : undefined}
      aria-modal={phone ? true : undefined}
      aria-labelledby={phone ? `${id}-title` : undefined}
      onKeyDown={keyDown}
    >
      {phone && (
        <div className="sort-sheet-header">
          <h2 id={`${id}-title`}>Sort by</h2>
          <button
            className="sort-close"
            type="button"
            aria-label="Close sorting"
            onClick={() => close()}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
      )}
      <div className="sort-options" id={`${id}-options`} role="listbox" aria-label={label}>
        {options.map((option, index) => (
          <button
            key={option.value}
            ref={(el) => {
              optionButtons.current[index] = el;
            }}
            className="sort-option"
            type="button"
            role="option"
            aria-selected={option.value === value}
            tabIndex={index === active ? 0 : -1}
            onFocus={() => setActive(index)}
            onClick={() => choose(index)}
          >
            <span>{option.label}</span>
            {option.value === value && <Check size={18} weight="bold" aria-hidden="true" />}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="sort-control">
      <button
        className="sort-trigger"
        ref={trigger}
        type="button"
        aria-label={`${label}: ${options[selected].label}`}
        aria-expanded={open}
        aria-haspopup={phone ? 'dialog' : 'listbox'}
        aria-controls={open ? `${id}-${phone ? 'panel' : 'options'}` : undefined}
        onClick={() => (open ? close() : show())}
        onKeyDown={(event) => {
          if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
            event.preventDefault();
            show(event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1 : selected);
          }
        }}
      >
        <span className="sort-trigger-label">Sort by</span>
        <span className="sort-current">{options[selected].label}</span>
        <CaretDown size={15} aria-hidden="true" />
      </button>
      {open &&
        createPortal(
          phone ? (
            <div
              className="sort-sheet-layer"
              onClick={(event) => {
                if (event.target === event.currentTarget) close();
              }}
            >
              {menu}
            </div>
          ) : (
            menu
          ),
          document.body,
        )}
    </div>
  );
}

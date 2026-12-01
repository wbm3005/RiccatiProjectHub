import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation } from "react-router-dom";
import { EllipsisVertical } from "lucide-react";

const OPEN_EVENT = "riccati:open-action-menu";

function positionMenu(trigger, popup) {
  const rect = trigger.getBoundingClientRect();
  const gap = 6;
  const margin = 8;
  const below = window.innerHeight - rect.bottom - gap - margin;
  const above = rect.top - gap - margin;
  const upward = popup.scrollHeight + 2 > below && above > below;
  popup.style.maxHeight = `${Math.max(0, upward ? above : below)}px`;
  popup.style.left = `${Math.max(margin, Math.min(rect.right - popup.offsetWidth, window.innerWidth - popup.offsetWidth - margin))}px`;
  popup.style.top = `${upward ? Math.max(margin, rect.top - gap - popup.offsetHeight) : rect.bottom + gap}px`;
  return { rect, pageHeight: document.documentElement.scrollHeight };
}

// Visibility is a presentation rule; callers retain their existing authorization checks.
export default function ActionMenu({ actions, label, contextKey = "" }) {
  const location = useLocation();
  const visible = actions.filter(action => action.visible !== false);
  const key = `${location.key}:${location.search}:${contextKey}:${visible.map(action => action.id).join(",")}`;
  return <ActionGroup key={key} actions={visible} label={label}/>;
}

function ActionGroup({ actions, label }) {
  const [portalTarget, setPortalTarget] = useState(null);
  const open = portalTarget !== null;
  const id = useId();
  const trigger = useRef(null);
  const menu = useRef(null);
  const focusLast = useRef(false);
  const anchorPosition = useRef(null);
  const collapsed = actions.length > 3;
  const primary = collapsed ? actions.slice(0, 2) : actions;
  const secondary = collapsed ? actions.slice(2) : [];

  function close(restoreFocus = false) {
    setPortalTarget(null);
    if (restoreFocus && trigger.current?.isConnected) trigger.current.focus({ preventScroll: true });
  }

  function show(last = false) {
    window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: id }));
    focusLast.current = last;
    setPortalTarget(trigger.current?.closest(".riccati-modal") || document.body);
  }

  useLayoutEffect(() => {
    if (!open || !menu.current || !trigger.current) return;
    const popup = menu.current;
    popup.showPopover();
    anchorPosition.current = positionMenu(trigger.current, popup);
    const enabled = [...popup.querySelectorAll('[role="menuitem"]:not([aria-disabled="true"])')];
    ((focusLast.current ? enabled.at(-1) : enabled[0]) || popup).focus({ preventScroll: true });
    return () => popup.hidePopover();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const outside = event => {
      if (!menu.current?.contains(event.target) && !trigger.current?.contains(event.target)) close();
    };
    const otherMenu = event => { if (event.detail !== id) close(); };
    const scroll = event => {
      if (!menu.current || !trigger.current || menu.current.contains(event.target)) return;
      const anchor = anchorPosition.current;
      if (!anchor) return;
      // Delayed fonts can resize the page and adjust its scroll position.
      if (document.documentElement.scrollHeight !== anchor.pageHeight) {
        anchorPosition.current = positionMenu(trigger.current, menu.current);
        return;
      }
      const rect = trigger.current.getBoundingClientRect();
      if (Math.abs(rect.top - anchor.rect.top) > 1 || Math.abs(rect.left - anchor.rect.left) > 1) close(true);
    };
    const resize = () => close(true);
    const keyboard = event => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        close(true);
        return;
      }
      if (!menu.current?.contains(event.target)) return;
      if (event.key === "Tab") {
        // Continue normal tab order from the trigger, including the dialog focus trap.
        close(true);
        return;
      }
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const items = [...menu.current.querySelectorAll('[role="menuitem"]:not([aria-disabled="true"])')];
      const index = items.indexOf(document.activeElement);
      const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1
        : (index + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
      items[next]?.focus();
    };
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("keydown", keyboard, true);
    document.addEventListener("scroll", scroll, true);
    window.addEventListener("resize", resize);
    window.addEventListener(OPEN_EVENT, otherMenu);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("keydown", keyboard, true);
      document.removeEventListener("scroll", scroll, true);
      window.removeEventListener("resize", resize);
      window.removeEventListener(OPEN_EVENT, otherMenu);
    };
  }, [open, id]);

  function renderAction(action, inMenu = false) {
    const Icon = action.icon;
    const className = inMenu
      ? `rp-action-menu-item${action.danger ? " is-danger" : ""}`
      : `${action.primary ? "riccati-button-primary" : action.danger ? "riccati-button-danger" : "riccati-button-secondary"} rp-accion`;
    const props = {
      className,
      "aria-label": action.ariaLabel,
      "aria-disabled": action.disabled ? true : undefined,
      role: inMenu ? "menuitem" : undefined,
      tabIndex: inMenu || action.disabled ? -1 : undefined,
      onClick: event => {
        if (action.disabled) { event.preventDefault(); return; }
        if (inMenu) close(true);
        action.onClick?.(event);
      },
    };
    const content = <>{Icon && <Icon size={16} aria-hidden="true"/>}<span>{action.label}</span></>;
    if (action.to && !action.disabled) return <Link key={action.id} {...props} to={action.to}>{content}</Link>;
    if (action.href && !action.disabled) return <a key={action.id} {...props} href={action.href} target={action.target} rel={action.target === "_blank" ? "noopener noreferrer" : undefined}>{content}</a>;
    return <button key={action.id} {...props} type="button" disabled={action.disabled}>{content}</button>;
  }

  if (!actions.length) return null;
  return <div className="rp-action-group">
    {primary.map(action => renderAction(action))}
    {collapsed && <button ref={trigger} id={`${id}-trigger`} type="button"
      className="riccati-button-secondary rp-accion rp-action-menu-trigger"
      aria-label={`Más acciones: ${label}`} title="Más acciones" aria-haspopup="menu"
      aria-expanded={open} aria-controls={open ? id : undefined}
      onClick={() => open ? close() : show()}
      onKeyDown={event => {
        if (["ArrowDown", "ArrowUp"].includes(event.key)) {
          event.preventDefault(); show(event.key === "ArrowUp");
        }
      }}><EllipsisVertical size={18} aria-hidden="true"/></button>}
    {open && createPortal(<div ref={menu} id={id} popover="manual" role="menu" tabIndex={-1} aria-labelledby={`${id}-trigger`}
      className="rp-action-menu">
      {secondary.map(action => renderAction(action, true))}
    </div>, portalTarget)}
  </div>;
}

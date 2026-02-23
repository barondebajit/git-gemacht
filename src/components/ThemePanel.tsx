import { useEffect, useRef, useState } from "react";
import { THEME_OPTIONS } from "../constants";
import type { ThemeId } from "../types";

interface ThemePanelProps {
  selectedThemeId: ThemeId;
  onThemeChange: (theme_id: ThemeId) => void;
}

export function ThemePanel({ selectedThemeId: selected_theme_id, onThemeChange }: ThemePanelProps): JSX.Element {
  const [expanded, setExpanded] = useState(false);
  const container_ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!expanded) return;
    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!container_ref.current?.contains(target)) {
        setExpanded(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setExpanded(false);
      }
    };
    window.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleEscape);
    return () => {
      window.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [expanded]);

  return (
    <div className="theme-popover" ref={container_ref}>
      <button type="button" className="theme-toggle" onClick={() => setExpanded((value) => !value)}>
        Themes
      </button>
      {expanded ? (
        <div className="theme-popover-menu">
          {THEME_OPTIONS.map((theme) => (
            <button
              type="button"
              key={theme.id}
              className={`theme-card ${theme.id === selected_theme_id ? "selected" : ""}`}
              onClick={() => {
                onThemeChange(theme.id);
                setExpanded(false);
              }}
            >
              <strong>{theme.name}</strong>
              <span>{theme.description}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

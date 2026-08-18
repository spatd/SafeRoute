"use client";

import { useEffect, useRef, useState } from "react";
import { searchPlaces } from "../../lib/2gis/search";
import type { PlaceSuggestion } from "../../types/routing";

type Props = {
  label: string;
  marker: "A" | "B";
  value: string;
  placeholder: string;
  apiKey?: string;
  onValueChange: (value: string) => void;
  onSelect: (suggestion: PlaceSuggestion) => void;
  onClear: () => void;
};

export default function PlaceSearchInput({ label, marker, value, placeholder, apiKey, onValueChange, onSelect, onClear }: Props) {
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const selectedRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (selectedRef.current) { selectedRef.current = false; return; }
    if (value === "Точка на карте" || value.trim().length < 3 || !apiKey) { setSuggestions([]); setOpen(false); return; }
    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setLoading(true); setError("");
      try {
        const results = await searchPlaces(value, apiKey, controller.signal);
        setSuggestions(results); setOpen(document.activeElement===inputRef.current);
      } catch (requestError) {
        if ((requestError as Error).name !== "AbortError") { setError("Поиск 2GIS временно недоступен"); setOpen(document.activeElement===inputRef.current); }
      } finally { if (!controller.signal.aborted) setLoading(false); }
    }, 400);
    return () => { window.clearTimeout(timeout); controller.abort(); };
  }, [value, apiKey]);

  return <div className="place-search">
    <div className="point-input"><i className={`dot ${marker === "A" ? "green" : "red"}`}></i><div><small>{marker} — {label}</small><input ref={inputRef} aria-label={`${marker} — ${label}`} value={value} placeholder={placeholder} onFocus={() => suggestions.length && setOpen(true)} onBlur={()=>window.setTimeout(()=>setOpen(false),150)} onChange={(event) => { onValueChange(event.target.value); setOpen(true); }}/></div>{value && <button aria-label={`Очистить точку ${marker}`} onClick={() => {setSuggestions([]);setOpen(false);onClear();}}>×</button>}</div>
    {open && <div className="suggestions" role="listbox">{loading && <div className="suggestion-state"><i></i>Ищем в 2GIS...</div>}{error && <div className="suggestion-state error">{error}</div>}{!loading && !error && suggestions.length === 0 && <div className="suggestion-state">Ничего не найдено в Шымкенте</div>}{!loading && suggestions.map((item) => <button key={item.id} role="option" onClick={() => {selectedRef.current=true;setOpen(false);setSuggestions([]);onSelect(item);}}><span className="suggestion-pin">⌖</span><span><b>{item.name}</b>{item.address && <small>{item.address}</small>}</span></button>)}</div>}
  </div>;
}

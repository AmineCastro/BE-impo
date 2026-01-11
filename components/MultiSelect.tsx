
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronDown, Check, X, Search } from 'lucide-react';

interface MultiSelectProps {
  label: string;
  options: string[];
  selected: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
}

const MultiSelect: React.FC<MultiSelectProps> = ({ label, options, selected, onChange, placeholder = "Tous" }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      setSearchQuery(''); 
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 100);
    } else {
      setSearchQuery('');
    }
  }, [isOpen]);

  const filteredOptions = useMemo(() => {
    if (!searchQuery.trim()) return options;
    const query = searchQuery.toLowerCase();
    return options.filter(opt => opt.toLowerCase().includes(query));
  }, [options, searchQuery]);

  const toggleOption = (option: string) => {
    const newSelected = selected.includes(option)
      ? selected.filter(item => item !== option)
      : [...selected, option];
    onChange(newSelected);
  };

  return (
    <div className="flex flex-col gap-1 w-full" ref={containerRef}>
      <label className="text-[9px] font-black text-slate-900 uppercase tracking-widest px-1">{label}</label>
      <div className="relative">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className={`w-full flex items-center justify-between bg-white border rounded-xl px-3 py-2 text-xs font-black transition-all min-h-[40px] ${
            isOpen ? 'border-slate-900 ring-2 ring-slate-100' : 'border-slate-300 shadow-sm'
          }`}
        >
          <div className="flex flex-wrap gap-1 items-center overflow-hidden">
            {selected.length === 0 ? (
              <span className="text-slate-400 font-medium">{placeholder}</span>
            ) : (
              <span className="text-slate-900">{selected.length} sélectionné(s)</span>
            )}
          </div>
          <ChevronDown size={14} className={`text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </button>

        {isOpen && (
          <div className="absolute z-[100] mt-2 w-full bg-white border border-slate-200 rounded-2xl shadow-2xl p-2 max-h-80 overflow-hidden flex flex-col animate-in fade-in slide-in-from-top-1 duration-200">
            <div className="p-2 border-b border-slate-50">
              <div className="relative group">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-slate-900 transition-colors" />
                <input
                  ref={searchInputRef}
                  type="text"
                  className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-100 rounded-xl text-[11px] font-bold outline-none focus:bg-white focus:ring-2 focus:ring-slate-100 transition-all placeholder:text-slate-300"
                  placeholder="Rechercher..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button 
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-slate-200 rounded-full text-slate-400 hover:text-slate-900 transition-colors"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>

            <div className="flex justify-between items-center px-2 py-2 border-b border-slate-50 bg-slate-50/30">
               <button 
                onClick={() => onChange([])}
                className="text-[9px] font-black text-slate-400 uppercase hover:text-red-500 transition-colors"
               >Effacer tout</button>
               <button 
                onClick={() => {
                  const toSelect = searchQuery ? filteredOptions : options;
                  const merged = Array.from(new Set([...selected, ...toSelect]));
                  onChange(merged);
                }}
                className="text-[9px] font-black text-slate-400 uppercase hover:text-emerald-500 transition-colors"
               >Cocher visible</button>
            </div>

            <div className="overflow-y-auto flex-1 max-h-48 p-1">
              {filteredOptions.length > 0 ? (
                filteredOptions.map((option) => (
                  <label
                    key={option}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer transition-all ${
                      selected.includes(option) ? 'bg-slate-900/5' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
                      selected.includes(option) ? 'bg-slate-900 border-slate-900' : 'border-slate-300'
                    }`}>
                      {selected.includes(option) && <Check size={10} className="text-white" />}
                    </div>
                    <input
                      type="checkbox"
                      className="hidden"
                      checked={selected.includes(option)}
                      onChange={() => toggleOption(option)}
                    />
                    <span className={`text-[11px] truncate ${selected.includes(option) ? 'font-black text-slate-900' : 'font-medium text-slate-600'}`}>
                      {option}
                    </span>
                  </label>
                ))
              ) : (
                <div className="py-8 text-center">
                  <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">Aucun résultat</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MultiSelect;

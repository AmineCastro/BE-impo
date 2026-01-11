
import React from 'react';
import { ProgramGroup } from '../types';

interface ProgramToggleProps {
  activeGroup: ProgramGroup;
  onChange: (group: ProgramGroup) => void;
  counts: {
    all: number;
    regulier: number;
    subvention: number;
  };
}

const ProgramToggle: React.FC<ProgramToggleProps> = ({ activeGroup, onChange, counts }) => {
  return (
    <div className="flex bg-slate-100 p-1 rounded-xl w-fit border border-slate-200 shadow-sm">
      <button
        onClick={() => onChange('all')}
        className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-2 ${
          activeGroup === 'all' 
            ? 'bg-slate-900 text-white shadow-md' 
            : 'text-slate-500 hover:text-slate-700'
        }`}
      >
        TOUT <span className={activeGroup === 'all' ? 'text-emerald-400' : 'text-slate-400'}>({counts.all})</span>
      </button>
      <button
        onClick={() => onChange('regulier')}
        className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-2 ${
          activeGroup === 'regulier' 
            ? 'bg-white text-slate-900 shadow-sm' 
            : 'text-slate-500 hover:text-slate-700'
        }`}
      >
        Régulier <span className="text-slate-400">({counts.regulier})</span>
      </button>
      <button
        onClick={() => onChange('subvention')}
        className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-2 ${
          activeGroup === 'subvention' 
            ? 'bg-white text-slate-900 shadow-sm' 
            : 'text-slate-500 hover:text-slate-700'
        }`}
      >
        Subvention <span className="text-slate-400">({counts.subvention})</span>
      </button>
    </div>
  );
};

export default ProgramToggle;

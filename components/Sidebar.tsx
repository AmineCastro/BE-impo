
import React from 'react';
import { BookOpen, Table, Grid3X3, ShoppingBag, TreePine, ArrowUpRight, ShieldCheck } from 'lucide-react';
import { ViewType } from '../types';

interface NavbarProps {
  currentView: ViewType;
  setView: (view: ViewType) => void;
}

const Navbar: React.FC<NavbarProps> = ({ currentView, setView }) => {
  const navItems = [
    { id: 'guide', label: '1 : Guide', icon: <BookOpen size={18} /> },
    { id: 'table', label: '2 : Mes Réceptions', icon: <Table size={18} /> },
    { id: 'validations', label: '3 : Validation & Bons', icon: <ShieldCheck size={18} /> },
    { id: 'sorties_tiers', label: '4 : Sorties Tiers', icon: <ArrowUpRight size={18} /> },
    { id: 'pivot', label: '5 : Analyse TDC', icon: <Grid3X3 size={18} /> },
    { id: 'marche_fp', label: '6 : Marches FP', icon: <ShoppingBag size={18} /> },
  ];

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-50 px-8 flex items-center h-20 shadow-sm gap-8">
      <div className="flex items-center gap-3 pr-8 border-r border-slate-100 shrink-0">
        <div className="bg-emerald-900 p-2 rounded-lg">
          <TreePine className="text-white" size={24} />
        </div>
        <div className="hidden sm:block">
          <h1 className="font-black text-lg tracking-tighter text-slate-900 leading-none font-poppins italic">SILVAPLAN</h1>
          <span className="text-[9px] text-slate-400 uppercase tracking-widest font-black">Maroc Cloud</span>
        </div>
      </div>
      
      <div className="flex-1 flex items-center gap-1 overflow-x-auto no-scrollbar">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setView(item.id as ViewType)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl transition-all font-black text-[11px] uppercase tracking-wider whitespace-nowrap shrink-0 ${
              currentView === item.id 
                ? 'bg-slate-900 text-white shadow-lg' 
                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
};

export default Navbar;

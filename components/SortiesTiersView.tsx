
import React, { useMemo, useState } from 'react';
import { AllocationRecord, User } from '../types';
import { NURSERY_OWNERS } from '../constants';
import { 
  Truck, 
  MapPin, 
  Search, 
  ArrowUpRight, 
  CheckCircle2, 
  Clock, 
  Warehouse, 
  RotateCcw, 
  ListFilter,
  FileText,
  TrendingUp,
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import MultiSelect from './MultiSelect';

interface SortiesTiersViewProps {
  data: AllocationRecord[];
  currentUser: User;
  onUpdate: (updatedRecord: AllocationRecord) => Promise<void>;
}

const SortiesTiersView: React.FC<SortiesTiersViewProps> = ({ data, currentUser, onUpdate }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'DONE' | 'PENDING'>('ALL');
  const [filters, setFilters] = useState({
    destDranef: [] as string[],
    pepiniere: [] as string[],
    marcheFP: [] as string[]
  });

  const normalize = (s: string) => (s || '').trim().toUpperCase();

  // Logique métier : Plants sortant de MES pépinières vers d'AUTRES régions
  const baseOutsiderData = useMemo(() => {
    if (currentUser.role === 'CENTRAL') return data;
    const userReg = normalize(currentUser.region || '');
    
    return data.filter(d => {
      const pepiOwner = normalize(NURSERY_OWNERS[normalize(d.pepiniereSSP)] || '');
      // Propriétaire = Moi, mais Destination = Quelqu'un d'autre
      return pepiOwner === userReg && normalize(d.draenf) !== userReg;
    });
  }, [data, currentUser]);

  const filterOptions = useMemo(() => {
    return {
      destDranef: Array.from(new Set(baseOutsiderData.map(d => normalize(d.draenf)))).sort(),
      pepiniere: Array.from(new Set(baseOutsiderData.map(d => normalize(d.pepiniereSSP)))).sort(),
      marcheFP: Array.from(new Set(baseOutsiderData.map(d => normalize(d.marcheFP)))).sort(),
    };
  }, [baseOutsiderData]);

  const filtered = useMemo(() => {
    return baseOutsiderData.filter(d => {
      const matchesSearch = d.perimetre.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            d.draenf.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            d.essenceModifiee.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesDest = filters.destDranef.length === 0 || filters.destDranef.includes(normalize(d.draenf));
      const matchesPep = filters.pepiniere.length === 0 || filters.pepiniere.includes(normalize(d.pepiniereSSP));
      const matchesMarche = filters.marcheFP.length === 0 || filters.marcheFP.includes(normalize(d.marcheFP));
      
      let matchesStatus = true;
      if (statusFilter === 'DONE') matchesStatus = Number(d.nombrePlantsReel) > 0;
      if (statusFilter === 'PENDING') matchesStatus = Number(d.nombrePlantsReel) === 0;

      return matchesSearch && matchesDest && matchesPep && matchesMarche && matchesStatus;
    });
  }, [baseOutsiderData, searchTerm, filters, statusFilter]);

  const stats = useMemo(() => {
    const totalAjuste = filtered.reduce((acc, curr) => acc + (Number(curr.nombreAjuste) || 0), 0);
    const totalReel = filtered.reduce((acc, curr) => acc + (Number(curr.nombrePlantsReel) || 0), 0);
    return { totalAjuste, totalReel, count: filtered.length };
  }, [filtered]);

  const resetFilters = () => {
    setFilters({ destDranef: [], pepiniere: [], marcheFP: [] });
    setSearchTerm('');
    setStatusFilter('ALL');
  };

  return (
    <div className="space-y-10 animate-in fade-in duration-500 font-black">
      {/* HEADER SECTION */}
      <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-2xl space-y-10 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-12 opacity-[0.03] text-emerald-900 pointer-events-none rotate-12">
           <TrendingUp size={300} />
        </div>
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8 relative z-10">
          <div className="flex items-center gap-6">
            <div className="p-5 bg-emerald-900 text-white rounded-[2rem] shadow-2xl shadow-emerald-200">
               <ArrowUpRight size={32} />
            </div>
            <div>
              <h2 className="text-4xl font-black text-slate-900 uppercase italic tracking-tighter leading-none">Sorties vers DRANEF Tiers</h2>
              <p className="text-slate-400 text-sm mt-3 italic uppercase tracking-[0.2em] font-bold">Flux sortants de mon périmètre régional</p>
            </div>
          </div>
          
          <div className="flex items-center gap-8 bg-slate-50 p-8 rounded-[2.5rem] border border-slate-100 shadow-inner shrink-0">
             <div className="text-right border-r border-slate-200 pr-8">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Volume Affecté (Tiers)</p>
                <p className="text-3xl font-black text-slate-900 tabular-nums">{stats.totalAjuste.toLocaleString()}</p>
             </div>
             <div className="text-right">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Volume Réel Enlevé</p>
                <p className="text-3xl font-black text-emerald-600 tabular-nums">{stats.totalReel.toLocaleString()}</p>
             </div>
          </div>
        </div>

        {/* FILTERS BAR */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-end relative z-10">
          <div className="lg:col-span-1">
             <label className="text-[10px] font-black text-slate-900 uppercase tracking-widest px-1 mb-2 block">Recherche rapide</label>
             <div className="relative">
                <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                <input 
                  type="text" 
                  placeholder="Périmètre, essence..." 
                  className="w-full pl-12 pr-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-black text-[11px] h-12 focus:ring-4 focus:ring-slate-100 transition-all" 
                  value={searchTerm} 
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
             </div>
          </div>

          <MultiSelect label="Destinataire (DRANEF)" options={filterOptions.destDranef} selected={filters.destDranef} onChange={v => setFilters({...filters, destDranef: v})} />
          <MultiSelect label="Ma Pépinière" options={filterOptions.pepiniere} selected={filters.pepiniere} onChange={v => setFilters({...filters, pepiniere: v})} />
          <MultiSelect label="Marché FP" options={filterOptions.marcheFP} selected={filters.marcheFP} onChange={v => setFilters({...filters, marcheFP: v})} />

          <div className="flex gap-2">
             <button 
                onClick={resetFilters}
                className="flex-1 h-12 flex items-center justify-center gap-3 px-6 bg-white text-slate-400 border border-slate-200 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:text-slate-900 hover:bg-slate-50 transition-all shadow-sm"
             >
                <RotateCcw size={16} /> RESET
             </button>
          </div>
        </div>

        {/* STATUS QUICK TOGGLE */}
        <div className="flex justify-center gap-4 pt-4">
           <button onClick={() => setStatusFilter('ALL')} className={`px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${statusFilter === 'ALL' ? 'bg-slate-900 text-white shadow-lg' : 'bg-slate-100 text-slate-400 hover:text-slate-600'}`}>Tout</button>
           <button onClick={() => setStatusFilter('DONE')} className={`flex items-center gap-2 px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${statusFilter === 'DONE' ? 'bg-emerald-600 text-white shadow-lg' : 'bg-white border border-slate-100 text-slate-400'}`}>
              <CheckCircle2 size={12}/> Effectués
           </button>
           <button onClick={() => setStatusFilter('PENDING')} className={`flex items-center gap-2 px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${statusFilter === 'PENDING' ? 'bg-amber-500 text-white shadow-lg' : 'bg-white border border-slate-100 text-slate-400'}`}>
              <Clock size={12}/> En attente
           </button>
        </div>
      </div>

      {/* DATA TABLE */}
      <div className="bg-white rounded-[3rem] border border-slate-200 overflow-hidden shadow-2xl">
        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full text-left text-[11px] border-collapse min-w-[1200px]">
            <thead>
              <tr className="bg-slate-900 border-b border-slate-800">
                <th className="px-6 py-6 font-black text-slate-400 uppercase tracking-widest border-r border-slate-800">Bénéficiaire (DRANEF)</th>
                <th className="px-6 py-6 font-black text-white uppercase tracking-widest border-r border-slate-800 bg-slate-800/50 italic">Périmètre</th>
                <th className="px-6 py-6 font-black text-emerald-400 uppercase tracking-widest border-r border-slate-800">Ma Pépinière</th>
                <th className="px-6 py-6 font-black text-slate-400 uppercase tracking-widest border-r border-slate-800">Marché FP</th>
                <th className="px-6 py-6 font-black text-slate-400 uppercase tracking-widest border-r border-slate-800">Essence</th>
                <th className="px-6 py-6 font-black text-slate-400 text-right uppercase tracking-widest border-r border-slate-800">Volume Affecté</th>
                <th className="px-6 py-6 font-black text-blue-400 text-right uppercase tracking-widest border-r border-slate-800">Volume Réel</th>
                <th className="px-6 py-6 font-black text-slate-400 text-center uppercase tracking-widest">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map(row => {
                const isDone = Number(row.nombrePlantsReel) > 0;
                return (
                  <tr key={row.id} className="hover:bg-slate-50 transition-colors group">
                    <td className="px-6 py-5 border-r border-slate-50 font-black text-indigo-700 uppercase italic">
                       <div className="flex items-center gap-2">
                          <MapPin size={12} className="text-slate-300" />
                          {row.draenf}
                       </div>
                    </td>
                    <td className="px-6 py-5 border-r border-slate-100 font-poppins italic font-black text-slate-900">
                       {row.perimetre}
                    </td>
                    <td className="px-6 py-5 border-r border-slate-50 font-black text-emerald-700">
                       <div className="flex items-center gap-2">
                          <Warehouse size={12} className="text-emerald-500" />
                          {row.pepiniereSSP}
                       </div>
                    </td>
                    <td className="px-6 py-5 border-r border-slate-50 text-slate-500 font-bold truncate max-w-[150px]">
                       {row.marcheFP}
                    </td>
                    <td className="px-6 py-5 border-r border-slate-50 text-slate-900 font-bold">
                       {row.essenceModifiee}
                    </td>
                    <td className="px-6 py-5 border-r border-slate-50 text-right font-black tabular-nums text-slate-400">
                       {row.nombreAjuste.toLocaleString()}
                    </td>
                    <td className="px-6 py-5 border-r border-slate-100 text-right font-black tabular-nums text-blue-600 bg-blue-50/20">
                       {row.nombrePlantsReel.toLocaleString()}
                    </td>
                    <td className="px-6 py-5 text-center">
                       <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest ${isDone ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                          {isDone ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                          {isDone ? 'Effectuée' : 'En attente'}
                       </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            {filtered.length > 0 && (
              <tfoot className="bg-slate-50 border-t-2 border-slate-200">
                 <tr className="font-black text-slate-900 italic">
                    <td colSpan={5} className="px-6 py-6 uppercase tracking-widest text-[10px] text-slate-400">Totaux des sorties sélectionnées</td>
                    <td className="px-6 py-6 text-right tabular-nums text-slate-900 text-lg border-r border-slate-100">{stats.totalAjuste.toLocaleString()}</td>
                    <td className="px-6 py-6 text-right tabular-nums text-emerald-600 text-xl border-r border-slate-100">{stats.totalReel.toLocaleString()}</td>
                    <td className="px-6 py-6 text-center text-[9px] uppercase font-black text-slate-300">{stats.count} lignes</td>
                 </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {filtered.length === 0 && (
        <div className="bg-white p-32 rounded-[4rem] border border-dashed border-slate-200 text-center space-y-4">
           <Truck size={64} className="mx-auto text-slate-200 opacity-20" />
           <p className="text-slate-400 font-black uppercase tracking-[0.3em] text-sm italic">Aucune sortie tiers enregistrée pour ces critères</p>
           <button onClick={resetFilters} className="text-emerald-600 text-[10px] font-black uppercase hover:underline">Voir toutes les sorties</button>
        </div>
      )}
    </div>
  );
};

export default SortiesTiersView;

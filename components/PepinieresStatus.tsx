
import React, { useMemo, useState, useEffect } from 'react';
import { AllocationRecord, User } from '../types';
import { NURSERY_OWNERS } from '../constants';
import { Warehouse, ArrowUpRight, Clock, MapPin, Inbox, Filter, RotateCcw, Lock } from 'lucide-react';
import MultiSelect from './MultiSelect';

interface PepinieresStatusProps {
  data: AllocationRecord[];
  currentUser: User;
}

interface PepiniereStats {
  nom: string;
  totalPrevu: number;
  totalReel: number;
  totalReserve: number;
  marches: Set<string>;
  essences: Set<string>;
  draenf: string;
  dpanef: string;
}

const PepinieresStatus: React.FC<PepinieresStatusProps> = ({ data, currentUser }) => {
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    draenf: [] as string[],
    dpanef: [] as string[],
    essence: [] as string[],
    marche: [] as string[]
  });

  const normalize = (s: string) => (s || '').trim().toUpperCase();

  // Filtrage initial basé sur l'appartenance régionale
  const regionalAuthorizedData = useMemo(() => {
    if (currentUser.role === 'CENTRAL') return data;
    const userReg = normalize(currentUser.region || '');
    return data.filter(d => normalize(NURSERY_OWNERS[normalize(d.pepiniereSSP)]) === userReg);
  }, [data, currentUser]);

  const filterOptions = useMemo(() => {
    const draenfOptions = Array.from(new Set(regionalAuthorizedData.map(d => d.draenf).filter(Boolean))).sort();
    
    const dataForDpanef = filters.draenf.length > 0
      ? regionalAuthorizedData.filter(d => filters.draenf.includes(d.draenf))
      : regionalAuthorizedData;

    return {
      draenf: draenfOptions,
      dpanef: Array.from(new Set(dataForDpanef.map(d => d.dpanef).filter(Boolean))).sort(),
      essence: Array.from(new Set(regionalAuthorizedData.map(d => d.essenceModifiee).filter(Boolean))).sort(),
      marche: Array.from(new Set(regionalAuthorizedData.map(d => d.marchePlantation).filter(Boolean))).sort(),
    };
  }, [regionalAuthorizedData, filters.draenf]);

  useEffect(() => {
    if (filters.dpanef.length > 0) {
      const validDpanefs = new Set(filterOptions.dpanef);
      const cleaned = filters.dpanef.filter(d => validDpanefs.has(d));
      if (cleaned.length !== filters.dpanef.length) {
        setFilters(prev => ({ ...prev, dpanef: cleaned }));
      }
    }
  }, [filters.draenf, filterOptions.dpanef]);

  const filteredRawData = regionalAuthorizedData.filter(item => {
    const matchesDraenf = filters.draenf.length === 0 || filters.draenf.includes(item.draenf);
    const matchesDpanef = filters.dpanef.length === 0 || filters.dpanef.includes(item.dpanef);
    const matchesEssence = filters.essence.length === 0 || filters.essence.includes(item.essenceModifiee);
    const matchesMarche = filters.marche.length === 0 || filters.marche.includes(item.marchePlantation);
    return matchesDraenf && matchesDpanef && matchesEssence && matchesMarche;
  });

  const stats = useMemo(() => {
    const map = new Map<string, PepiniereStats>();
    filteredRawData.forEach(d => {
      const pepi = d.pepiniereSSP || 'NON SPÉCIFIÉ';
      if (!map.has(pepi)) {
        map.set(pepi, {
          nom: pepi,
          totalPrevu: 0,
          totalReel: 0,
          totalReserve: 0,
          marches: new Set(),
          essences: new Set(),
          draenf: d.draenf,
          dpanef: d.dpanef
        });
      }
      const s = map.get(pepi)!;
      s.totalPrevu += d.nombreAjuste;
      s.totalReel += d.nombrePlantsReel;
      if (d.marchePlantation) s.marches.add(d.marchePlantation);
      if (d.essenceModifiee) s.essences.add(d.essenceModifiee);
    });

    return Array.from(map.values()).map(s => ({
      ...s,
      totalReserve: Math.max(0, s.totalPrevu - s.totalReel)
    })).sort((a, b) => b.totalReserve - a.totalReserve);
  }, [filteredRawData]);

  const totalGlobalReserve = stats.reduce((acc, curr) => acc + curr.totalReserve, 0);
  const resetFilters = () => setFilters({ draenf: [], dpanef: [], essence: [], marche: [] });

  return (
    <div className="space-y-10 pb-20">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6">
        <div>
          <h2 className="text-4xl font-black text-slate-900 tracking-tighter uppercase italic leading-none">État des Pépinières (SSP)</h2>
          <p className="text-slate-400 font-medium text-lg mt-2 italic">Suivi des reliquats physiques • {currentUser.role === 'CENTRAL' ? 'Vue Nationale' : `Vue : ${currentUser.region}`}</p>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all border ${
              showFilters ? 'bg-slate-900 text-white border-slate-900 shadow-xl' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Filter size={16} /> Filtres
          </button>
          <div className="bg-amber-500 text-white px-8 py-4 rounded-[2rem] shadow-xl shadow-amber-200 flex items-center gap-4">
            <Clock size={24} className="animate-pulse" />
            <div className="text-right">
              <p className="text-[9px] font-black uppercase tracking-[0.2em] opacity-80">Stock Courant Régional</p>
              <p className="text-2xl font-black leading-none">{totalGlobalReserve.toLocaleString()}</p>
            </div>
          </div>
        </div>
      </div>

      {stats.length === 0 && currentUser.role === 'REGIONAL' ? (
        <div className="bg-white p-20 rounded-[3rem] border border-slate-100 shadow-xl text-center">
           <Lock className="mx-auto text-slate-200 mb-6" size={64} />
           <h3 className="text-2xl font-black text-slate-900 uppercase italic mb-2">Accès Limité</h3>
           <p className="text-slate-400 font-bold max-w-lg mx-auto italic">Aucune pépinière de production n'est rattachée à la région : {currentUser.region}.</p>
        </div>
      ) : (
        <>
          {showFilters && (
            <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-xl space-y-6 animate-in slide-in-from-top-2 duration-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <MultiSelect label="Régions (DRANEF)" options={filterOptions.draenf} selected={filters.draenf} onChange={v => setFilters({...filters, draenf: v})} />
                <MultiSelect label="Provinces (DPANEF)" options={filterOptions.dpanef} selected={filters.dpanef} onChange={v => setFilters({...filters, dpanef: v})} />
                <MultiSelect label="Marché Plantation" options={filterOptions.marche} selected={filters.marche} onChange={v => setFilters({...filters, marche: v})} />
                <div className="flex items-end gap-2">
                  <MultiSelect label="Essences" options={filterOptions.essence} selected={filters.essence} onChange={v => setFilters({...filters, essence: v})} />
                  <button onClick={resetFilters} className="p-3 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-200 transition-colors shrink-0"><RotateCcw size={16} /></button>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {stats.map((p, idx) => {
              const taux = p.totalPrevu > 0 ? (p.totalReel / p.totalPrevu) * 100 : 0;
              const isFull = taux >= 100;
              return (
                <div key={idx} className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden flex flex-col hover:shadow-2xl transition-all duration-500 group relative">
                  <div className="p-8 bg-slate-50/50 border-b border-slate-100">
                    <div className="flex justify-between items-start mb-4">
                      <div className="p-3 bg-white rounded-2xl shadow-sm text-slate-900"><Warehouse size={24} /></div>
                      <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider ${isFull ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                        {isFull ? 'Vidage Complet' : `${taux.toFixed(1)}% Récupéré`}
                      </div>
                    </div>
                    <h3 className="text-xl font-black text-slate-900 uppercase italic tracking-tight mb-1">{p.nom}</h3>
                    <div className="flex items-center gap-2 text-slate-400 font-bold text-[10px] uppercase tracking-widest">
                      <MapPin size={12} /> {p.draenf} • {p.marches.size} Marchés actifs
                    </div>
                  </div>
                  <div className="p-8 space-y-6 flex-1">
                    <div className="bg-slate-900 text-white p-6 rounded-3xl relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-4 opacity-10"><Inbox size={48} /></div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Stock Bloqué</p>
                      <p className="text-3xl font-black tabular-nums tracking-tighter text-amber-400">{p.totalReserve.toLocaleString()}</p>
                    </div>
                    <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden p-0.5">
                      <div className={`h-full rounded-full transition-all duration-1000 ${isFull ? 'bg-emerald-500' : 'bg-slate-900'}`} style={{ width: `${Math.min(100, taux)}%` }}></div>
                    </div>
                    <div className="flex justify-between text-[10px] font-black uppercase text-slate-400 italic">
                       <span>Initial: {p.totalPrevu.toLocaleString()}</span>
                       <span>Sorti: {p.totalReel.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};

export default PepinieresStatus;

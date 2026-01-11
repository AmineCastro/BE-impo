
import React, { useMemo, useState } from 'react';
import { AllocationRecord, User } from '../types';
import { STOCK_REAL_DATA } from '../data/stockData';
import { NURSERY_OWNERS } from '../constants';
import { 
  ShoppingBag, 
  Leaf, 
  RotateCcw, 
  Activity, 
  CheckCircle2, 
  Circle,
  Filter,
  Lock,
  ArrowRightLeft,
  MapPin
} from 'lucide-react';
import MultiSelect from './MultiSelect';

interface SuiviMarchesFPProps {
  data: AllocationRecord[];
  currentUser: User;
}

const SuiviMarchesFP: React.FC<SuiviMarchesFPProps> = ({ data, currentUser }) => {
  const [pickupFilter, setPickupFilter] = useState<'ALL' | 'COLLECTED' | 'PENDING'>('ALL');
  const [filters, setFilters] = useState({
    marcheFP: [] as string[],
    pepiniere: [] as string[],
    essence: [] as string[],
    destination: [] as string[]
  });

  const normalize = (s: string) => (s || '').trim().toUpperCase();

  // Filtrage initial du référentiel par région de l'utilisateur
  const regionalStock = useMemo(() => {
    if (currentUser.role === 'CENTRAL') return STOCK_REAL_DATA;
    const userReg = normalize(currentUser.region || '');
    return STOCK_REAL_DATA.filter(s => normalize(NURSERY_OWNERS[normalize(s.pepiniere)]) === userReg);
  }, [currentUser]);

  // Extraction de toutes les destinations possibles pour les filtres
  const allPossibleDestinations = useMemo(() => {
    const dests = new Set<string>(['INTERNE']);
    data.forEach(d => {
      const owner = normalize(NURSERY_OWNERS[normalize(d.pepiniereSSP)] || '');
      const dest = normalize(d.draenf);
      if (dest !== owner && dest) dests.add(dest);
    });
    return Array.from(dests).sort();
  }, [data]);

  const filterOptions = useMemo(() => {
    return {
      marcheFP: Array.from(new Set(regionalStock.map(s => normalize(s.marcheFP)))).sort(),
      pepiniere: Array.from(new Set(regionalStock.map(s => normalize(s.pepiniere)))).sort(),
      essence: Array.from(new Set(regionalStock.map(s => normalize(s.essence)))).sort(),
      destination: allPossibleDestinations
    };
  }, [regionalStock, allPossibleDestinations]);

  const consolidatedData = useMemo(() => {
    const results: any[] = [];

    regionalStock.forEach(stock => {
      const ownerRegion = normalize(NURSERY_OWNERS[normalize(stock.pepiniere)] || '');
      
      // Trouver tous les enlèvements liés à ce marché/essence
      const relevantRemovals = data.filter(d => 
        normalize(d.marcheFP) === normalize(stock.marcheFP) && 
        normalize(d.essenceModifiee) === normalize(stock.essence)
      );

      // Grouper ces enlèvements par destination
      const removalsByDest = new Map<string, number>();
      relevantRemovals.forEach(r => {
        const dest = normalize(r.draenf);
        const label = dest === ownerRegion ? 'INTERNE' : dest;
        removalsByDest.set(label, (removalsByDest.get(label) || 0) + (Number(r.nombrePlantsReel) || 0));
      });

      const totalReception = (stock.reception1 || 0) + (stock.reception2 || 0);
      const totalEnlevementsGlobal = relevantRemovals.reduce((acc, curr) => acc + (Number(curr.nombrePlantsReel) || 0), 0);
      const stockCourantGlobal = totalReception - totalEnlevementsGlobal;
      const tauxReception = stock.quantiteInitiale > 0 ? (totalReception / stock.quantiteInitiale) * 100 : 0;

      // Si aucun enlèvement, on crée une ligne "En attente"
      if (removalsByDest.size === 0) {
        results.push({
          ...stock,
          destination: 'AUCUN ENLÈVEMENT',
          totalReception,
          enlevements: 0,
          stockCourant: stockCourantGlobal,
          tauxReception,
          isGlobalRow: true
        });
      } else {
        // Créer une ligne par destination
        removalsByDest.forEach((val, destLabel) => {
          results.push({
            ...stock,
            destination: destLabel,
            totalReception,
            enlevements: val,
            stockCourant: stockCourantGlobal, // Le stock est global au marché
            tauxReception,
            isGlobalRow: false
          });
        });
      }
    });

    // Appliquer les filtres de l'UI
    return results.filter(row => {
      const matchesMarche = filters.marcheFP.length === 0 || filters.marcheFP.includes(normalize(row.marcheFP));
      const matchesPep = filters.pepiniere.length === 0 || filters.pepiniere.includes(normalize(row.pepiniere));
      const matchesEss = filters.essence.length === 0 || filters.essence.includes(normalize(row.essence));
      const matchesDest = filters.destination.length === 0 || filters.destination.includes(normalize(row.destination));
      
      let matchesPickup = true;
      if (pickupFilter === 'COLLECTED') matchesPickup = row.enlevements > 0;
      if (pickupFilter === 'PENDING') matchesPickup = row.enlevements === 0;

      return matchesMarche && matchesPep && matchesEss && matchesDest && matchesPickup;
    });
  }, [data, regionalStock, filters, pickupFilter]);

  const groupedData = useMemo(() => {
    const groups: Record<string, typeof consolidatedData> = {};
    consolidatedData.forEach(item => {
      const key = `${item.marcheFP} - ${item.pepiniere}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(item);
    });
    return groups;
  }, [consolidatedData]);

  const totals = useMemo(() => {
    // Attention: On ne doit sommer le prévu et la réception qu'une fois par groupe Marché/Essence
    // pour éviter les doublons dus au fractionnement par destination.
    const uniqueGroups = new Set<string>();
    let prevu = 0, rec = 0, current = 0;
    let enl = 0;

    consolidatedData.forEach(row => {
      const gKey = `${row.marcheFP}|${row.essence}`;
      if (!uniqueGroups.has(gKey)) {
        prevu += row.quantiteInitiale;
        rec += row.totalReception;
        current += row.stockCourant;
        uniqueGroups.add(gKey);
      }
      enl += row.enlevements;
    });

    return { prevu, rec, enl, current };
  }, [consolidatedData]);

  return (
    <div className="space-y-8 pb-20 animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div className="flex gap-4 items-center">
          <div className="p-4 bg-slate-900 text-white rounded-[1.5rem] shadow-xl">
             <ShoppingBag size={32} />
          </div>
          <div>
            <h2 className="text-4xl font-black text-slate-900 tracking-tighter uppercase italic leading-none">Suivi Marchés FP</h2>
            <p className="text-slate-400 font-medium text-lg mt-2 italic">Réceptions vs Destinations • {currentUser.role === 'CENTRAL' ? 'Vue Nationale' : `Vue : ${currentUser.region}`}</p>
          </div>
        </div>
        
        <div className="flex bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm gap-8">
           <div className="text-right">
              <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Total Réceptionné</p>
              <p className="text-xl font-black text-slate-900">{totals.rec.toLocaleString()}</p>
           </div>
           <div className="text-right">
              <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Stock Disponible</p>
              <p className="text-xl font-black text-emerald-600">{totals.current.toLocaleString()}</p>
           </div>
        </div>
      </header>

      {regionalStock.length === 0 && currentUser.role === 'REGIONAL' ? (
        <div className="bg-white p-20 rounded-[3rem] border border-slate-100 shadow-xl text-center">
           <Lock className="mx-auto text-slate-200 mb-6" size={64} />
           <h3 className="text-2xl font-black text-slate-900 uppercase italic mb-2">Aucune Pépinière Rattachée</h3>
           <p className="text-slate-400 font-bold max-w-lg mx-auto italic">La Direction Régionale de {currentUser.region} ne possède pas de pépinières ou de marchés FP enregistrés dans le système.</p>
        </div>
      ) : (
        <>
          <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm space-y-6">
            <div className="flex flex-col md:flex-row items-center gap-6">
              <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 shadow-inner shrink-0">
                <button onClick={() => setPickupFilter('ALL')} className={`px-5 py-2.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${pickupFilter === 'ALL' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400'}`}>Tout</button>
                <button onClick={() => setPickupFilter('COLLECTED')} className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${pickupFilter === 'COLLECTED' ? 'bg-emerald-600 text-white shadow-lg' : 'text-slate-400'}`}>
                  <CheckCircle2 size={12} /> Enlevés
                </button>
                <button onClick={() => setPickupFilter('PENDING')} className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${pickupFilter === 'PENDING' ? 'bg-amber-500 text-white shadow-lg' : 'text-slate-400'}`}>
                  <Circle size={12} /> Reliquats
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 flex-1 w-full">
                <MultiSelect label="Marché FP" options={filterOptions.marcheFP} selected={filters.marcheFP} onChange={v => setFilters({...filters, marcheFP: v})} />
                <MultiSelect label="Pépinière" options={filterOptions.pepiniere} selected={filters.pepiniere} onChange={v => setFilters({...filters, pepiniere: v})} />
                <MultiSelect label="Essence" options={filterOptions.essence} selected={filters.essence} onChange={v => setFilters({...filters, essence: v})} />
                <div className="flex items-end gap-2">
                  <MultiSelect label="Destination" options={filterOptions.destination} selected={filters.destination} onChange={v => setFilters({...filters, destination: v})} />
                  <button onClick={() => setFilters({marcheFP:[], pepiniere:[], essence:[], destination:[]})} className="p-3 bg-slate-50 text-slate-400 rounded-xl border border-slate-200 hover:text-slate-900 transition-colors shadow-sm shrink-0">
                    <RotateCcw size={16} />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-[3rem] border border-slate-200 overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px] border-collapse min-w-max">
                <thead>
                  <tr className="bg-slate-900 border-b border-slate-800">
                    <th className="px-6 py-5 font-black text-slate-400 uppercase tracking-widest border-r border-slate-800">Marché / Pépinière</th>
                    <th className="px-6 py-5 font-black text-slate-400 uppercase tracking-widest border-r border-slate-800">Essence</th>
                    <th className="px-6 py-5 font-black text-emerald-400 uppercase tracking-widest border-r border-slate-800">Destination</th>
                    <th className="px-6 py-5 font-black text-slate-400 text-right uppercase tracking-widest border-r border-slate-800">Prévu (Marché)</th>
                    <th className="px-6 py-5 font-black text-emerald-400 text-right uppercase tracking-widest border-r border-slate-800 bg-slate-800/50">TOTAL Récep.</th>
                    <th className="px-6 py-5 font-black text-blue-400 text-right uppercase tracking-widest border-r border-slate-800">Enlevé (Dest)</th>
                    <th className="px-6 py-5 font-black text-white text-right uppercase tracking-widest bg-slate-950">Reliquat Marché</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(Object.entries(groupedData) as [string, any[]][]).map(([groupKey, items]) => (
                    <React.Fragment key={groupKey}>
                      {items.map((row, idx) => {
                        const isInterne = row.destination === 'INTERNE';
                        return (
                          <tr key={idx} className="hover:bg-slate-50 transition-colors group">
                            <td className="px-6 py-4 border-r border-slate-50">
                               {idx === 0 && (
                                 <div className="flex flex-col">
                                   <span className="font-black text-slate-900 text-xs italic">{row.marcheFP}</span>
                                   <span className="text-[10px] text-slate-400 font-bold uppercase">{row.pepiniere}</span>
                                 </div>
                               )}
                            </td>
                            <td className="px-6 py-4 border-r border-slate-50">
                              <div className="flex items-center gap-2">
                                 <Leaf size={12} className="text-emerald-500" />
                                 <span className="font-bold text-slate-700">{row.essence}</span>
                              </div>
                            </td>
                            <td className={`px-6 py-4 border-r border-slate-50 font-black italic`}>
                               <div className="flex items-center gap-2">
                                  {isInterne ? (
                                    <div className="px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded text-[9px] uppercase tracking-tighter">INTERNE</div>
                                  ) : row.destination === 'AUCUN ENLÈVEMENT' ? (
                                    <div className="text-slate-300 text-[9px] font-bold">---</div>
                                  ) : (
                                    <div className="flex items-center gap-1.5 text-indigo-700">
                                       <MapPin size={10} />
                                       <span className="text-[10px] uppercase">{row.destination}</span>
                                    </div>
                                  )}
                               </div>
                            </td>
                            <td className="px-6 py-4 text-right border-r border-slate-50 font-black tabular-nums text-slate-400">
                              {row.quantiteInitiale.toLocaleString()}
                            </td>
                            <td className="px-6 py-4 text-right border-r border-slate-50 bg-emerald-50/30">
                              <div className="flex flex-col items-end">
                                 <span className="font-black text-emerald-700 tabular-nums">{row.totalReception.toLocaleString()}</span>
                                 <div className="w-16 h-1 bg-slate-100 rounded-full mt-1 overflow-hidden">
                                    <div className="h-full bg-emerald-500" style={{ width: `${Math.min(100, row.tauxReception)}%` }} />
                                 </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-right border-r border-slate-50 font-black text-blue-600 tabular-nums">
                              {row.enlevements.toLocaleString()}
                            </td>
                            <td className={`px-6 py-4 text-right font-black tabular-nums text-lg ${row.stockCourant < 0 ? 'bg-red-50 text-red-600' : 'bg-slate-50 text-slate-900'}`}>
                              {row.stockCourant.toLocaleString()}
                            </td>
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  ))}
                </tbody>
                <tfoot className="bg-slate-900 text-white font-black">
                   <tr>
                      <td colSpan={3} className="px-6 py-8 text-sm uppercase italic tracking-[0.2em] text-emerald-400">TOTAL CONSOLIDÉ</td>
                      <td className="px-6 py-8 text-right text-lg tabular-nums border-r border-slate-800">{totals.prevu.toLocaleString()}</td>
                      <td className="px-6 py-8 text-right text-lg tabular-nums text-emerald-400 bg-slate-800 border-r border-slate-800">{totals.rec.toLocaleString()}</td>
                      <td className="px-6 py-8 text-right text-lg tabular-nums text-blue-400 border-r border-slate-800">{totals.enl.toLocaleString()}</td>
                      <td className="px-6 py-8 text-right text-2xl tabular-nums bg-black">{totals.current.toLocaleString()}</td>
                   </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </>
      )}

      {consolidatedData.length === 0 && regionalStock.length > 0 && (
        <div className="py-24 text-center bg-white rounded-[3rem] border border-dashed border-slate-200">
           <Activity size={48} className="mx-auto text-slate-200 mb-4 opacity-20" />
           <p className="text-slate-400 font-black uppercase tracking-widest text-xs italic">Aucune donnée filtrée disponible pour ces marchés</p>
        </div>
      )}
    </div>
  );
};

export default SuiviMarchesFP;

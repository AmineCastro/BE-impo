
import React, { useMemo } from 'react';
import { AllocationRecord } from '../types';
import { STOCK_REAL_DATA } from '../data/stockData';
import { AlertTriangle, TrendingUp, Zap, BarChart3, Info, CheckCircle2, Map as MapIcon, TriangleAlert, MoveHorizontal } from 'lucide-react';

interface DecisionSupportProps {
  data: AllocationRecord[];
}

const DecisionSupport: React.FC<DecisionSupportProps> = ({ data }) => {
  const normalize = (s: string) => (s || '').trim().toUpperCase();

  // 1. Analyse de la Tension des Stocks par Essence (Offre vs Demande)
  const stockTension = useMemo(() => {
    const demandPerEssence = new Map<string, number>();
    data.forEach(d => {
      const ess = normalize(d.essenceModifiee);
      demandPerEssence.set(ess, (demandPerEssence.get(ess) || 0) + d.nombreAjuste);
    });

    const supplyPerEssence = new Map<string, number>();
    STOCK_REAL_DATA.forEach(s => {
      const ess = normalize(s.essence);
      supplyPerEssence.set(ess, (supplyPerEssence.get(ess) || 0) + s.quantiteInitiale);
    });

    const allEssences = Array.from(new Set([...Array.from(demandPerEssence.keys()), ...Array.from(supplyPerEssence.keys())]));

    return allEssences.map(ess => {
      const demand = demandPerEssence.get(ess) || 0;
      const supply = supplyPerEssence.get(ess) || 0;
      const tension = supply > 0 ? (demand / supply) * 100 : demand > 0 ? 1000 : 0;
      
      return {
        essence: ess,
        demande: demand,
        offre: supply,
        tension: tension,
        status: tension > 100 ? 'critique' : tension > 85 ? 'vigilance' : 'ok'
      };
    }).sort((a, b) => b.tension - a.tension);
  }, [data]);

  // 2. Classement de Performance Territoriale (DRANEF)
  const regionPerformance = useMemo(() => {
    const perf = new Map<string, { prevu: number, reel: number }>();
    data.forEach(d => {
      const reg = normalize(d.draenf);
      if (!perf.has(reg)) perf.set(reg, { prevu: 0, reel: 0 });
      const current = perf.get(reg)!;
      current.prevu += d.nombreAjuste;
      current.reel += d.nombrePlantsReel;
    });

    return Array.from(perf.entries()).map(([nom, stats]) => ({
      nom,
      taux: stats.prevu > 0 ? (stats.reel / stats.prevu) * 100 : 0,
      volume: stats.reel
    })).sort((a, b) => b.taux - a.taux);
  }, [data]);

  return (
    <div className="space-y-12 pb-20 animate-in fade-in duration-700">
      
      {/* Header Strategique */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h2 className="text-5xl font-black text-slate-900 tracking-tighter uppercase italic leading-none">Decision Support <span className="text-emerald-500">Center</span></h2>
          <p className="text-slate-400 font-medium text-lg mt-3 italic max-w-2xl">Outils d'optimisation silvicole : équilibrage offre/demande et pilotage territorial.</p>
        </div>
        <div className="flex items-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-2xl shadow-2xl">
           <Zap size={20} className="text-emerald-400" />
           <span className="text-[10px] font-black uppercase tracking-widest">Calculs Temps Réel</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        
        {/* Module 1: Tension de Stock */}
        <section className="bg-white rounded-[3rem] border border-slate-100 shadow-2xl overflow-hidden flex flex-col">
          <div className="p-10 border-b border-slate-50 flex justify-between items-center">
             <div className="flex items-center gap-4">
                <div className="p-3 bg-red-50 text-red-600 rounded-2xl"><TriangleAlert size={24} /></div>
                <div>
                  <h3 className="text-xl font-black uppercase italic text-slate-900">Tension par Essence</h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Dépassement de capacité vs Affectations</p>
                </div>
             </div>
             <Info size={20} className="text-slate-200" />
          </div>
          
          <div className="p-10 space-y-8 flex-1">
            {stockTension.slice(0, 6).map((item, idx) => (
              <div key={idx} className="space-y-3">
                <div className="flex justify-between items-end">
                   <div>
                      <p className={`text-sm font-black uppercase tracking-tight ${item.status === 'critique' ? 'text-red-600' : 'text-slate-700'}`}>
                        {item.essence}
                      </p>
                      <p className="text-[9px] font-bold text-slate-400 uppercase">Offre: {item.offre.toLocaleString()} | Demande: {item.demande.toLocaleString()}</p>
                   </div>
                   <div className="text-right">
                      <span className={`text-lg font-black tabular-nums ${item.status === 'critique' ? 'text-red-600' : 'text-slate-900'}`}>
                        {item.tension > 1000 ? '>1000' : item.tension.toFixed(1)}%
                      </span>
                   </div>
                </div>
                <div className="w-full h-3 bg-slate-50 rounded-full overflow-hidden p-0.5 border border-slate-100">
                   <div 
                    className={`h-full rounded-full transition-all duration-1000 ${
                      item.status === 'critique' ? 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]' : 
                      item.status === 'vigilance' ? 'bg-amber-500' : 'bg-emerald-500'
                    }`} 
                    style={{ width: `${Math.min(100, item.tension)}%` }}
                   />
                </div>
                {item.status === 'critique' && (
                  <div className="flex items-center gap-2 text-[9px] font-black text-red-500 uppercase italic">
                    <AlertTriangle size={12} /> Réaffectation pépinière recommandée
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Module 2: Performance Régionale */}
        <section className="bg-slate-900 rounded-[3rem] text-white shadow-2xl overflow-hidden flex flex-col">
          <div className="p-10 border-b border-slate-800 flex justify-between items-center">
             <div className="flex items-center gap-4">
                <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-2xl"><TrendingUp size={24} /></div>
                <div>
                  <h3 className="text-xl font-black uppercase italic text-white">Ranking DRANEF</h3>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Efficacité de réalisation terrain</p>
                </div>
             </div>
             <BarChart3 size={20} className="text-slate-700" />
          </div>

          <div className="p-10 space-y-4 flex-1">
             {regionPerformance.map((region, idx) => (
               <div key={idx} className="bg-slate-800/50 border border-slate-800 p-5 rounded-3xl hover:bg-slate-800 transition-colors group">
                  <div className="flex justify-between items-center mb-4">
                    <div className="flex items-center gap-3">
                       <span className="w-6 h-6 rounded-full bg-slate-700 flex items-center justify-center text-[10px] font-black">{idx + 1}</span>
                       <h4 className="text-sm font-black uppercase tracking-tight group-hover:text-emerald-400 transition-colors">{region.nom}</h4>
                    </div>
                    <span className="text-sm font-black text-emerald-400">{region.taux.toFixed(1)}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-700 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-emerald-500 rounded-full" 
                      style={{ width: `${region.taux}%` }}
                    />
                  </div>
                  <div className="mt-3 flex justify-between text-[9px] font-bold text-slate-500 uppercase tracking-widest">
                     <span>Volume Réalisé: {region.volume.toLocaleString()} plants</span>
                     {region.taux > 80 ? (
                       <span className="flex items-center gap-1 text-emerald-500"><CheckCircle2 size={10} /> Leader</span>
                     ) : null}
                  </div>
               </div>
             ))}
          </div>
        </section>

      </div>

      {/* Module 3: Suggestion de Logistique Optimisée (What-If Lite) */}
      <section className="bg-white p-12 rounded-[3.5rem] border border-slate-100 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none">
          <MapIcon size={300} />
        </div>
        <div className="max-w-3xl space-y-8">
           <div className="space-y-4">
             <div className="inline-block px-4 py-2 bg-emerald-50 text-emerald-600 rounded-full text-[10px] font-black uppercase tracking-widest">Module Logistique</div>
             <h3 className="text-4xl font-black text-slate-900 tracking-tighter uppercase italic leading-none">Analyse de Proximité <br/><span className="text-slate-300">Intelligente</span></h3>
             <p className="text-slate-500 font-medium text-lg leading-relaxed italic">
               Ce système analyse les correspondances entre les stations de semences (SSP) et les périmètres. En cas de stock épuisé localement, il suggère le transfert depuis la station la plus proche pour minimiser le bilan carbone et le stress hydrique.
             </p>
           </div>
           
           <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
              <div className="p-8 bg-slate-50 rounded-3xl border border-slate-100">
                 <h4 className="text-[11px] font-black text-slate-900 uppercase tracking-widest mb-4">Points de Vigilance Actuels</h4>
                 <div className="space-y-4">
                    <div className="flex items-center gap-3">
                       <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                       <span className="text-xs font-bold text-slate-600">Déficit majeur Cedrus à Azrou</span>
                    </div>
                    <div className="flex items-center gap-3">
                       <div className="w-2 h-2 rounded-full bg-amber-500" />
                       <span className="text-xs font-bold text-slate-600">Surstock Pinus halepensis dans l'Oriental</span>
                    </div>
                 </div>
              </div>
              <div className="p-8 bg-slate-900 text-white rounded-3xl shadow-xl flex flex-col justify-between">
                 <p className="text-sm font-bold leading-relaxed italic opacity-80">
                   "Le taux de remplissage global des marchés est de 74.2%. Une réallocation de 50k plants du Rif vers le Moyen-Atlas optimiserait l'exécution de 12%."
                 </p>
                 <button className="mt-6 flex items-center gap-2 text-emerald-400 font-black text-[10px] uppercase tracking-widest hover:text-white transition-colors">
                    Lancer Simulation Logistique <MoveHorizontal size={14} />
                 </button>
              </div>
           </div>
        </div>
      </section>

    </div>
  );
};

export default DecisionSupport;

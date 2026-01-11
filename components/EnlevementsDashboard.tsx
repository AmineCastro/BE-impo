
import React, { useMemo, useState } from 'react';
import { AllocationRecord } from '../types';
import { STOCK_REAL_DATA } from '../data/stockData';
import { 
  Filter, 
  Warehouse, 
  Truck, 
  RotateCcw, 
  ArrowRightLeft, 
  Activity,
  LayoutGrid,
  TrendingUp,
  Database
} from 'lucide-react';
import { Sankey, Tooltip, ResponsiveContainer } from 'recharts';
import MultiSelect from './MultiSelect';

interface EnlevementsDashboardProps {
  data: AllocationRecord[];
}

const EnlevementsDashboard: React.FC<EnlevementsDashboardProps> = ({ data }) => {
  const [viewMode, setViewMode] = useState<'stats' | 'flux'>('stats');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    pepiniereReelle: [] as string[],
    marcheFP: [] as string[],
    essence: [] as string[]
  });

  const normalize = (s: string) => (s || '').trim().toUpperCase();

  const filteredData = useMemo(() => {
    return data.filter(d => {
      const matchesPep = filters.pepiniereReelle.length === 0 || filters.pepiniereReelle.includes(normalize(d.pepiniereEnlevementReel));
      const matchesMarche = filters.marcheFP.length === 0 || filters.marcheFP.includes(normalize(d.marcheFP));
      const matchesEss = filters.essence.length === 0 || filters.essence.includes(normalize(d.essenceModifiee));
      return matchesPep && matchesMarche && matchesEss;
    });
  }, [data, filters]);

  const filterOptions = useMemo(() => {
    return {
      pepiniereReelle: Array.from(new Set(data.map(d => normalize(d.pepiniereEnlevementReel)).filter(Boolean))).sort(),
      marcheFP: Array.from(new Set(STOCK_REAL_DATA.map(s => normalize(s.marcheFP)))).sort(),
      essence: Array.from(new Set(STOCK_REAL_DATA.map(s => normalize(s.essence)))).sort(),
    };
  }, [data]);

  // Données pour le Diagramme de Flux (Sankey)
  const sankeyData = useMemo(() => {
    const nodes: { name: string }[] = [];
    const links: { source: number, target: number, value: number }[] = [];
    const nodeMap = new Map<string, number>();

    const getOrCreateNode = (name: string, level: string) => {
      const uniqueName = `${level}:${name}`;
      if (!nodeMap.has(uniqueName)) {
        nodeMap.set(uniqueName, nodes.length);
        nodes.push({ name: name || 'N/A' });
      }
      return nodeMap.get(uniqueName)!;
    };

    filteredData.forEach(d => {
      const val = Number(d.nombrePlantsReel);
      if (isNaN(val) || val <= 0) return;
      
      const source = normalize(d.draenf) || 'SOURCE INCONNUE';
      const bene = normalize(d.emetteurBE) || source;
      const marche = normalize(d.marchePlantation) || 'MARCHÉ NON SPÉCIFIÉ';

      const sIdx = getOrCreateNode(source, 'S');
      const bIdx = getOrCreateNode(bene, 'B');
      const mIdx = getOrCreateNode(marche, 'M');

      // Lien Source -> Bénéficiaire
      const sbKey = `S-${sIdx}-B-${bIdx}`;
      const existingSB = links.find(l => `S-${l.source}-B-${l.target}` === sbKey);
      if (existingSB) existingSB.value += val;
      else links.push({ source: sIdx, target: bIdx, value: val });

      // Lien Bénéficiaire -> Marché
      const bmKey = `B-${bIdx}-M-${mIdx}`;
      const existingBM = links.find(l => `B-${l.source}-M-${l.target}` === bmKey);
      if (existingBM) existingBM.value += val;
      else links.push({ source: bIdx, target: mIdx, value: val });
    });

    return { nodes, links };
  }, [filteredData]);

  const pepiRealAnalysis = useMemo(() => {
    const map = new Map<string, any>();
    filteredData.forEach(d => {
      if (!d.pepiniereEnlevementReel) return;
      const p = normalize(d.pepiniereEnlevementReel);
      if (!map.has(p)) map.set(p, { nom: p, totalSorti: 0, essences: new Map() });
      const pData = map.get(p);
      const val = Number(d.nombrePlantsReel) || 0;
      pData.totalSorti += val;
      const ess = normalize(d.essenceModifiee);
      pData.essences.set(ess, (pData.essences.get(ess) || 0) + val);
    });
    return Array.from(map.values()).sort((a, b) => b.totalSorti - a.totalSorti);
  }, [filteredData]);

  const resetFilters = () => setFilters({ pepiniereReelle: [], marcheFP: [], essence: [] });

  const hasFluxData = sankeyData.nodes.length > 0 && sankeyData.links.length > 0;

  return (
    <div className="space-y-10 pb-20">
      <header className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6">
        <div className="flex gap-4 items-center">
          <div className="p-4 bg-slate-900 text-white rounded-[1.5rem] shadow-xl">
             <Truck size={32} />
          </div>
          <div>
            <h2 className="text-4xl font-black text-slate-900 tracking-tighter uppercase italic leading-none">Gestion des Enlèvements</h2>
            <p className="text-slate-400 font-medium text-lg mt-2 italic">Suivi des flux logistiques et sorties pépinières.</p>
          </div>
        </div>

        <div className="flex items-center gap-3 bg-slate-100 p-1.5 rounded-2xl border border-slate-200 shadow-inner">
          <button 
            onClick={() => setViewMode('stats')}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${
              viewMode === 'stats' ? 'bg-white text-slate-900 shadow-md' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <LayoutGrid size={14} /> Statistiques
          </button>
          <button 
            onClick={() => setViewMode('flux')}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${
              viewMode === 'flux' ? 'bg-white text-slate-900 shadow-md' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <ArrowRightLeft size={14} /> Flux Logistique
          </button>
        </div>

        <button 
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all border ${
            showFilters ? 'bg-slate-900 text-white border-slate-900 shadow-lg' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Filter size={16} />
          Filtres {(filters.marcheFP.length + filters.essence.length + filters.pepiniereReelle.length) > 0 && `(${filters.marcheFP.length + filters.essence.length + filters.pepiniereReelle.length})`}
        </button>
      </header>

      {showFilters && (
        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-xl space-y-6 animate-in slide-in-from-top-2 duration-200">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <MultiSelect label="Pépinières de Sortie" options={filterOptions.pepiniereReelle} selected={filters.pepiniereReelle} onChange={v => setFilters({...filters, pepiniereReelle: v})} />
            <MultiSelect label="Marchés de Fourniture (FP)" options={filterOptions.marcheFP} selected={filters.marcheFP} onChange={v => setFilters({...filters, marcheFP: v})} />
            <div className="flex items-end gap-2">
              <MultiSelect label="Essences" options={filterOptions.essence} selected={filters.essence} onChange={v => setFilters({...filters, essence: v})} />
              <button onClick={resetFilters} className="p-3 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-200 transition-colors shrink-0">
                <RotateCcw size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      {viewMode === 'stats' ? (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 animate-in fade-in duration-500">
          {pepiRealAnalysis.map((pepi, idx) => (
            <div key={idx} className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden flex flex-col group hover:shadow-2xl transition-all duration-500">
              <div className="p-8 bg-slate-50/50 border-b border-slate-100">
                <div className="flex justify-between items-start mb-4">
                  <div className="p-3 bg-white rounded-2xl shadow-sm text-slate-900"><Warehouse size={24} /></div>
                  <div className="text-right">
                     <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Sortie Réelle (N)</p>
                     <p className="text-2xl font-black text-slate-900 leading-none">{(pepi.totalSorti || 0).toLocaleString()}</p>
                  </div>
                </div>
                <h3 className="text-xl font-black text-slate-900 uppercase italic tracking-tight">{pepi.nom}</h3>
              </div>
              <div className="p-8 space-y-3 flex-1">
                 {Array.from(pepi.essences.entries()).map(([ess, vol]: [string, any], eIdx) => (
                   <div key={eIdx} className="flex items-center justify-between p-3 bg-slate-50/50 rounded-xl border border-slate-100">
                      <span className="text-[11px] font-bold text-slate-600">{ess}</span>
                      <span className="text-sm font-black text-slate-900 tabular-nums">{(vol || 0).toLocaleString()}</span>
                   </div>
                 ))}
              </div>
            </div>
          ))}
          {pepiRealAnalysis.length === 0 && (
            <div className="col-span-full py-20 text-center">
              <Activity className="mx-auto text-slate-200 mb-4" size={48} />
              <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">Aucune donnée d'enlèvement déclarée pour ces filtres.</p>
            </div>
          )}
        </section>
      ) : (
        <div className="bg-white rounded-[3rem] border border-slate-100 shadow-2xl p-10 h-[700px] animate-in slide-in-from-bottom-4 duration-700 relative overflow-hidden flex flex-col">
          <div className="flex flex-col gap-1 z-10 pointer-events-none mb-4">
             <div className="flex items-center gap-2 text-slate-900 font-black text-[12px] uppercase italic tracking-tighter">
               <TrendingUp size={16} className="text-emerald-500" /> Flux de péréquation des plants
             </div>
             <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Origine (DRANEF) → Bénéficiaire → Marché final</p>
          </div>
          
          <div className="flex-1 w-full min-h-0">
            {hasFluxData ? (
              <ResponsiveContainer width="100%" height="100%" minWidth={100} minHeight={100}>
                <Sankey
                  data={sankeyData}
                  node={{ stroke: '#0f172a', strokeWidth: 1 }}
                  nodePadding={60}
                  margin={{ top: 20, left: 20, right: 20, bottom: 20 }}
                  link={{ stroke: '#e2e8f0' }}
                >
                  <Tooltip 
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        // Sécurisation de l'accès aux propriétés name injectées par Recharts
                        const sourceName = data?.source?.name || 'Inconnu';
                        const targetName = data?.target?.name || 'Inconnu';
                        const value = payload[0]?.value || 0;
                        
                        return (
                          <div className="bg-slate-900 text-white p-4 rounded-2xl shadow-2xl border border-slate-800 animate-in fade-in zoom-in duration-200">
                            <p className="text-[10px] font-black uppercase text-emerald-400 mb-1 tracking-widest">Détail du flux</p>
                            <p className="text-sm font-black italic">{sourceName} → {targetName}</p>
                            <div className="mt-3 pt-3 border-t border-slate-800 flex items-center justify-between gap-8">
                               <span className="text-[9px] font-bold text-slate-400 uppercase">Volume Réel</span>
                               <span className="text-lg font-black text-white tabular-nums">{value.toLocaleString()} plants</span>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                </Sankey>
              </ResponsiveContainer>
            ) : (
              <div className="flex flex-col items-center justify-center h-full gap-4 text-slate-300">
                <Activity size={48} />
                <p className="text-sm font-black uppercase tracking-widest">Données de flux insuffisantes pour l'affichage</p>
              </div>
            )}
          </div>

          <div className="mt-8 flex items-center justify-center gap-12 bg-slate-50/80 backdrop-blur-sm px-10 py-3 rounded-full border border-slate-100 shadow-sm shrink-0">
             <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-slate-900" />
                <span className="text-[9px] font-black uppercase text-slate-400">Sources (Production)</span>
             </div>
             <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-slate-400" />
                <span className="text-[9px] font-black uppercase text-slate-400">Bénéficiaires (Gestion)</span>
             </div>
             <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-[9px] font-black uppercase text-slate-400">Marchés (Réalisation)</span>
             </div>
          </div>
        </div>
      )}

      <footer className="mt-12 p-8 bg-slate-50 rounded-[2rem] border border-slate-100 flex items-center justify-between">
         <div className="flex items-center gap-3">
            <Database size={16} className="text-slate-400" />
            <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest italic">Analyse basée sur {filteredData.length} affectations réelles</span>
         </div>
         <div className="flex gap-4">
            <div className="w-2 h-2 rounded-full bg-emerald-500" />
            <div className="w-2 h-2 rounded-full bg-amber-500" />
            <div className="w-2 h-2 rounded-full bg-blue-500" />
         </div>
      </footer>
    </div>
  );
};

export default EnlevementsDashboard;


import React, { useState, useMemo } from 'react';
import { AllocationRecord } from '../types';
import { FileSpreadsheet, FileText, Settings2, Layers, RotateCcw, ListFilter, Activity, ChevronRight } from 'lucide-react';
import * as XLSX from 'https://esm.sh/xlsx@0.18.5';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import MultiSelect from './MultiSelect';

interface PivotTableProps {
  data: AllocationRecord[];
}

type DimensionKey = keyof AllocationRecord;
type PickupFilterType = 'ALL' | 'COLLECTED' | 'PENDING';

const DIMENSIONS: { key: DimensionKey; label: string }[] = [
  { key: 'draenf', label: 'Région (DRANEF)' },
  { key: 'dpanef', label: 'Province (DPANEF)' },
  { key: 'perimetre', label: 'Périmètre' },
  { key: 'essenceModifiee', label: 'Essence' },
  { key: 'pepiniereSSP', label: 'Pépinière SSP' },
  { key: 'pepiniereEnlevementReel', label: 'Pépi Réel' },
  { key: 'dateEnlevement', label: 'date ENLV' },
  { key: 'emetteurBE', label: 'DRANEF bénéficiaire' },
  { key: 'type', label: 'Type d\'opération' },
  { key: 'programme', label: 'Programme' },
  { key: 'etatFinale', label: 'État Final' },
  { key: 'marchePlantation', label: 'Marché Plantation' },
];

const METRICS = [
  { key: 'nombreAjuste', label: 'Nb ajusté' },
  { key: 'nombrePlantsReel', label: 'Nb Plants Réels (N)' },
  { key: 'supConcernee', label: 'Superficie (Ha)' },
];

const DRANEF_THEMES: Record<string, { bg: string; text: string; lightBg: string; accent: string; sideBorder: string; hex: string }> = {
  'BÉNI MELLAL-KHÉNIFRA': { bg: 'bg-emerald-50/80', text: 'text-emerald-900', lightBg: 'bg-emerald-100/40', accent: 'bg-emerald-600', sideBorder: 'border-l-emerald-600', hex: '#10b981' },
  'DRÂA-TAFILALET': { bg: 'bg-amber-50/80', text: 'text-amber-900', lightBg: 'bg-amber-100/40', accent: 'bg-amber-600', sideBorder: 'border-l-amber-600', hex: '#f59e0b' },
  'EDDAKHLA OUED EDDAHAB': { bg: 'bg-sky-50/80', text: 'text-sky-900', lightBg: 'bg-sky-100/40', accent: 'bg-sky-600', sideBorder: 'border-l-sky-600', hex: '#0ea5e9' },
  'FÈS-MEKNÈS': { bg: 'bg-indigo-50/80', text: 'text-indigo-900', lightBg: 'bg-indigo-100/40', accent: 'bg-indigo-600', sideBorder: 'border-l-indigo-600', hex: '#6366f1' },
  'GRAND CASABLANCA-SETTAT': { bg: 'bg-slate-50/80', text: 'text-slate-900', lightBg: 'bg-slate-100/40', accent: 'bg-slate-600', sideBorder: 'border-l-slate-600', hex: '#64748b' },
  'GUELMIM-OUED NOUN': { bg: 'bg-rose-50/80', text: 'text-rose-900', lightBg: 'bg-rose-100/40', accent: 'bg-rose-600', sideBorder: 'border-l-rose-600', hex: '#f43f5e' },
  'LAAYOUNE-SAKIA EL HAMRA': { bg: 'bg-orange-50/80', text: 'text-orange-900', lightBg: 'bg-orange-100/40', accent: 'bg-orange-600', sideBorder: 'border-l-orange-600', hex: '#f97316' },
  'MARRAKECH-SAFI': { bg: 'bg-red-50/80', text: 'text-red-900', lightBg: 'bg-red-100/40', accent: 'bg-red-600', sideBorder: 'border-l-red-600', hex: '#ef4444' },
  'ORIENTAL': { bg: 'bg-violet-50/80', text: 'text-violet-900', lightBg: 'bg-violet-100/40', accent: 'bg-violet-600', sideBorder: 'border-l-violet-600', hex: '#8b5cf6' },
  'RABAT-SALÉ-KÉNITRA': { bg: 'bg-teal-50/80', text: 'text-teal-900', lightBg: 'bg-teal-100/40', accent: 'bg-teal-600', sideBorder: 'border-l-teal-600', hex: '#14b8a6' },
  'SOUSS-MASSA': { bg: 'bg-yellow-50/80', text: 'text-yellow-900', lightBg: 'bg-yellow-100/40', accent: 'bg-yellow-600', sideBorder: 'border-l-yellow-600', hex: '#eab308' },
  'TANGER-TETOUAN-AL HOCEIMA': { bg: 'bg-blue-50/80', text: 'text-blue-900', lightBg: 'bg-blue-100/40', accent: 'bg-blue-600', sideBorder: 'border-l-blue-600', hex: '#3b82f6' },
};

const PivotTable: React.FC<PivotTableProps> = ({ data }) => {
  const [selectedRows, setSelectedRows] = useState<DimensionKey[]>(['draenf', 'dpanef', 'essenceModifiee']);
  const [selectedMetrics, setSelectedMetrics] = useState<string[]>(['nombreAjuste', 'nombrePlantsReel']);
  const [pickupFilter, setPickupFilter] = useState<PickupFilterType>('ALL');
  
  const [filters, setFilters] = useState({
    programme: [] as string[],
    type: [] as string[],
    etatFinale: [] as string[],
    draenf: [] as string[],
    dpanef: [] as string[],
    essenceModifiee: [] as string[]
  });

  const normalize = (val: any) => String(val || 'INCONNU').trim().toUpperCase();
  const formatNumPDF = (num: number) => {
    if (num === undefined || num === null) return '0';
    return num.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  };

  const toggleDimension = (key: DimensionKey) => {
    setSelectedRows(prev => prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]);
  };

  const toggleMetric = (key: string) => {
    setSelectedMetrics(prev => prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]);
  };

  const filterOptions = useMemo(() => {
    return {
      programme: Array.from(new Set(data.map(d => normalize(d.programme)))).sort(),
      type: Array.from(new Set(data.map(d => normalize(d.type)))).sort(),
      etatFinale: Array.from(new Set(data.map(d => normalize(d.etatFinale)))).sort(),
      draenf: Array.from(new Set(data.map(d => normalize(d.draenf)))).sort(),
      dpanef: Array.from(new Set(data.map(d => normalize(d.dpanef)))).sort(),
      essenceModifiee: Array.from(new Set(data.map(d => normalize(d.essenceModifiee)))).sort(),
    };
  }, [data]);

  const filteredInputData = useMemo(() => {
    return data.filter(item => {
      const matchesProg = filters.programme.length === 0 || filters.programme.includes(normalize(item.programme));
      const matchesType = filters.type.length === 0 || filters.type.includes(normalize(item.type));
      const matchesEtat = filters.etatFinale.length === 0 || filters.etatFinale.includes(normalize(item.etatFinale));
      const matchesDraenf = filters.draenf.length === 0 || filters.draenf.includes(normalize(item.draenf));
      const matchesDpanef = filters.dpanef.length === 0 || filters.dpanef.includes(normalize(item.dpanef));
      const matchesEssence = filters.essenceModifiee.length === 0 || filters.essenceModifiee.includes(normalize(item.essenceModifiee));
      
      let matchesPickup = true;
      const nbReel = Number(item.nombrePlantsReel) || 0;
      if (pickupFilter === 'COLLECTED') matchesPickup = nbReel > 0;
      else if (pickupFilter === 'PENDING') matchesPickup = nbReel === 0;
      
      return matchesProg && matchesType && matchesEtat && matchesDraenf && matchesDpanef && matchesEssence && matchesPickup;
    });
  }, [data, filters, pickupFilter]);

  const pivotData = useMemo(() => {
    if (selectedRows.length === 0) return [];
    const grouped: Record<string, any> = {};

    filteredInputData.forEach(item => {
      const keys = selectedRows.map(dim => normalize(item[dim]));
      const compositeKey = keys.join(' | ');

      if (!grouped[compositeKey]) {
        grouped[compositeKey] = {
          _keys: keys,
          nombreAjuste: 0,
          nombrePlantsReel: 0,
          supConcernee: 0,
        };
      }

      grouped[compositeKey].nombreAjuste += Number(item.nombreAjuste) || 0;
      grouped[compositeKey].nombrePlantsReel += Number(item.nombrePlantsReel) || 0;
      grouped[compositeKey].supConcernee += Number(item.supConcernee) || 0;
    });

    return Object.values(grouped).sort((a, b) => {
      for (let i = 0; i < a._keys.length; i++) {
        if (a._keys[i] < b._keys[i]) return -1;
        if (a._keys[i] > b._keys[i]) return 1;
      }
      return 0;
    });
  }, [filteredInputData, selectedRows]);

  // Fusion verticale intelligente : évite la répétition
  const rowSpans = useMemo(() => {
    const spans: number[][] = Array.from({ length: pivotData.length }, () => Array(selectedRows.length).fill(1));
    for (let col = 0; col < selectedRows.length; col++) {
      let startRow = 0;
      for (let row = 1; row < pivotData.length; row++) {
        let isSame = true;
        // Pour fusionner, toutes les colonnes parentes doivent aussi être identiques
        for (let p = 0; p <= col; p++) {
          if (pivotData[row]._keys[p] !== pivotData[startRow]._keys[p]) {
            isSame = false;
            break;
          }
        }
        if (isSame) {
          spans[startRow][col]++;
          spans[row][col] = 0;
        } else {
          startRow = row;
        }
      }
    }
    return spans;
  }, [pivotData, selectedRows]);

  const totals = useMemo(() => {
    return pivotData.reduce((acc, curr) => ({
      nombreAjuste: acc.nombreAjuste + curr.nombreAjuste,
      nombrePlantsReel: acc.nombrePlantsReel + curr.nombrePlantsReel,
      supConcernee: acc.supConcernee + curr.supConcernee,
    }), { nombreAjuste: 0, nombrePlantsReel: 0, supConcernee: 0 });
  }, [pivotData]);

  const getRowTheme = (keys: string[]) => {
    const dranefIdx = selectedRows.indexOf('draenf');
    if (dranefIdx === -1) return { bg: 'bg-white', text: 'text-slate-900', lightBg: 'bg-slate-50', accent: 'bg-slate-900', sideBorder: 'border-l-slate-300', hex: '#64748b' };
    const dranefName = keys[dranefIdx];
    return DRANEF_THEMES[dranefName] || { bg: 'bg-white', text: 'text-slate-900', lightBg: 'bg-slate-50', accent: 'bg-slate-900', sideBorder: 'border-l-slate-300', hex: '#64748b' };
  };

  const exportToPDF = () => {
    if (pivotData.length === 0) return alert("Aucune donnée à exporter.");
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const timestamp = new Date().toLocaleString('fr-FR');

    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text('TABLEAU DE BORD CROISÉ (TDC)', 14, 15);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(`Silvaplan Maroc | Édité le : ${timestamp}`, 14, 21);

    const headers = [
      ...selectedRows.map(dim => DIMENSIONS.find(d => d.key === dim)?.label || String(dim)),
      ...selectedMetrics.map(m => METRICS.find(met => met.key === m)?.label || m)
    ];

    const body = pivotData.map(row => [
      ...row._keys,
      ...selectedMetrics.map(m => m === 'supConcernee' ? (row[m] || 0).toFixed(2) : formatNumPDF(row[m]))
    ]);

    const footer = [
      'TOTAL CONSOLIDÉ',
      ...Array(selectedRows.length - 1).fill(''),
      ...selectedMetrics.map(m => m === 'supConcernee' ? totals[m].toFixed(2) : formatNumPDF(totals[m]))
    ];

    autoTable(doc, {
      head: [headers],
      body: [...body, footer],
      startY: 28,
      theme: 'grid',
      styles: { fontSize: 7, cellPadding: 2, font: 'helvetica' },
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold' },
      columnStyles: {
        ...selectedMetrics.reduce((acc: any, _, i) => {
            acc[selectedRows.length + i] = { halign: 'right' };
            return acc;
        }, {})
      },
      didParseCell: (data) => {
        if (data.row.index === body.length) {
            data.cell.styles.fillColor = [241, 245, 249];
            data.cell.styles.fontStyle = 'bold';
            data.cell.styles.textColor = [15, 23, 42];
        }
      }
    });

    doc.save(`Silvaplan_TDC_${new Date().toISOString().slice(0,10)}.pdf`);
  };

  const exportToExcel = () => {
    const ws = XLSX.utils.json_to_sheet(pivotData.map(row => {
      const obj: any = {};
      selectedRows.forEach((dim, idx) => {
        const label = DIMENSIONS.find(d => d.key === dim)?.label || String(dim);
        obj[label] = row._keys[idx];
      });
      selectedMetrics.forEach(m => {
        const label = METRICS.find(met => met.key === m)?.label || m;
        obj[label] = row[m];
      });
      return obj;
    }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "TDC_Pivot");
    XLSX.writeFile(wb, `Silvaplan_TDC_${new Date().toISOString().slice(0,10)}.xlsx`);
  };

  return (
    <div className="space-y-8 pb-24">
      <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
           <div className="flex items-center gap-4">
             <div className="p-3 bg-slate-900 text-white rounded-2xl shadow-xl shadow-slate-100"><ListFilter size={24} /></div>
             <div>
               <h2 className="text-2xl font-black text-slate-900 uppercase italic leading-none">Console Pivot</h2>
               <p className="text-slate-400 font-medium text-xs mt-1 italic">Synthèse régionale dynamique.</p>
             </div>
           </div>
           <div className="flex items-center gap-3">
             <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 shadow-inner">
               <button onClick={() => setPickupFilter('ALL')} className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${pickupFilter === 'ALL' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400'}`}>Tous</button>
               <button onClick={() => setPickupFilter('COLLECTED')} className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${pickupFilter === 'COLLECTED' ? 'bg-emerald-600 text-white shadow-lg' : 'text-slate-400'}`}>Enlevés</button>
               <button onClick={() => setPickupFilter('PENDING')} className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${pickupFilter === 'PENDING' ? 'bg-amber-500 text-white shadow-lg' : 'text-slate-400'}`}>Reliquats</button>
             </div>
             <button onClick={() => setFilters({programme:[], type:[], etatFinale:[], draenf:[], dpanef:[], essenceModifiee:[]})} className="p-3 bg-slate-50 text-slate-400 rounded-xl border border-slate-200 hover:text-slate-900 transition-colors shadow-sm"><RotateCcw size={16} /></button>
           </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 pt-2">
          <MultiSelect label="DRANEF" options={filterOptions.draenf} selected={filters.draenf} onChange={v => setFilters({...filters, draenf: v})} />
          <MultiSelect label="DPANEF" options={filterOptions.dpanef} selected={filters.dpanef} onChange={v => setFilters({...filters, dpanef: v})} />
          <MultiSelect label="Programme" options={filterOptions.programme} selected={filters.programme} onChange={v => setFilters({...filters, programme: v})} />
          <MultiSelect label="Type" options={filterOptions.type} selected={filters.type} onChange={v => setFilters({...filters, type: v})} />
          <MultiSelect label="Essence" options={filterOptions.essenceModifiee} selected={filters.essenceModifiee} onChange={v => setFilters({...filters, essenceModifiee: v})} />
          <MultiSelect label="État" options={filterOptions.etatFinale} selected={filters.etatFinale} onChange={v => setFilters({...filters, etatFinale: v})} />
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-8 pb-20">
        <aside className="lg:w-80 space-y-6 shrink-0">
          <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-xl space-y-8 sticky top-28">
            <div className="flex items-center gap-3 border-b border-slate-50 pb-4">
              <Settings2 size={18} className="text-slate-400" />
              <h3 className="text-sm font-black uppercase tracking-widest text-slate-900 italic">Configuration</h3>
            </div>
            <div className="space-y-4">
              <label className="text-[10px] font-black text-slate-400 uppercase block tracking-[0.2em]">Structure Lignes</label>
              <div className="grid gap-1.5">
                {DIMENSIONS.map(dim => (
                  <button key={dim.key} onClick={() => toggleDimension(dim.key)} className={`flex items-center justify-between px-4 py-3 rounded-xl text-[11px] font-bold transition-all border ${selectedRows.includes(dim.key) ? 'bg-slate-900 text-white border-slate-900 shadow-lg' : 'bg-slate-50 text-slate-500 border-slate-100 hover:border-slate-300'}`}>
                    <div className="flex items-center gap-2"><Layers size={14} className={selectedRows.includes(dim.key) ? 'text-emerald-400' : ''} />{dim.label}</div>
                    {selectedRows.includes(dim.key) && <span className="bg-emerald-500 px-1.5 rounded text-[8px] font-black">{selectedRows.indexOf(dim.key) + 1}</span>}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-4 pt-4 border-t border-slate-50">
              <label className="text-[10px] font-black text-slate-400 uppercase block tracking-[0.2em]">Mesures</label>
              <div className="space-y-2">
                {METRICS.map(m => (
                  <button key={m.key} onClick={() => toggleMetric(m.key)} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[11px] font-bold border transition-all ${selectedMetrics.includes(m.key) ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-white border-slate-100 text-slate-500 opacity-60'}`}>
                    <div className={`w-3 h-3 rounded-full ${selectedMetrics.includes(m.key) ? 'bg-emerald-600' : 'border border-slate-300'}`} />{m.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2 pt-6">
              <button onClick={exportToExcel} className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-emerald-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-100"><FileSpreadsheet size={16} /> Excel (.xlsx)</button>
              <button onClick={exportToPDF} className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-black transition-all shadow-xl shadow-slate-200"><FileText size={16} /> PDF (.pdf)</button>
            </div>
          </div>
        </aside>

        <div className="flex-1 overflow-hidden">
          <div className="bg-white rounded-[2.5rem] border border-slate-200 overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px] border-collapse min-w-max">
                <thead>
                  <tr className="bg-slate-900 border-b border-slate-800">
                    {selectedRows.map((dim, i) => <th key={i} className="px-6 py-5 font-black text-slate-400 uppercase tracking-widest border-r border-slate-800">{DIMENSIONS.find(d => d.key === dim)?.label}</th>)}
                    {selectedMetrics.map((m, i) => <th key={i} className="px-6 py-5 font-black text-white text-right bg-slate-800 uppercase tracking-widest border-r border-slate-800">{METRICS.find(met => met.key === m)?.label}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pivotData.map((row, rIdx) => {
                    const theme = getRowTheme(row._keys);
                    return (
                      <tr key={rIdx} className={`${theme.bg} hover:brightness-95 transition-all duration-300`}>
                        {row._keys.map((val: string, kIdx: number) => {
                          const span = rowSpans[rIdx][kIdx];
                          if (span === 0) return null;
                          const isDranefCol = selectedRows[kIdx] === 'draenf';
                          return (
                            <td key={kIdx} rowSpan={span} className={`px-6 py-5 align-top border-r border-slate-200/50 font-bold ${isDranefCol ? `${theme.sideBorder} border-l-[10px] ${theme.text} text-[12px] font-black uppercase tracking-tight` : 'text-slate-600'}`}>
                               <div className="sticky top-6 flex items-center gap-2">
                                 {isDranefCol && <ChevronRight size={14} className={theme.text} />}
                                 {val}
                               </div>
                            </td>
                          );
                        })}
                        {selectedMetrics.map((m, mIdx) => (
                          <td key={mIdx} className={`px-6 py-5 text-right font-black tabular-nums border-r border-slate-200/50 ${theme.lightBg}`}>
                            {m === 'supConcernee' ? (row[m] || 0).toFixed(2) : (row[m] || 0).toLocaleString()}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-slate-900 text-white font-black">
                  <tr className="border-t-4 border-emerald-500">
                    <td colSpan={selectedRows.length} className="px-6 py-10 uppercase italic tracking-[0.2em] text-emerald-400 text-sm">TOTAL CONSOLIDÉ</td>
                    {selectedMetrics.map((m, i) => <td key={i} className="px-6 py-10 text-right text-2xl tabular-nums bg-slate-950">{m === 'supConcernee' ? totals[m].toFixed(2) : totals[m].toLocaleString()}</td>)}
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
          {pivotData.length === 0 && (
            <div className="mt-12 text-center text-slate-400 py-24 bg-white rounded-[3rem] border border-dashed border-slate-200 shadow-sm animate-in fade-in duration-500">
              <Activity size={48} className="mx-auto mb-4 opacity-10" />
              <p className="font-black uppercase tracking-widest text-[10px] italic">Aucune donnée à afficher</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PivotTable;

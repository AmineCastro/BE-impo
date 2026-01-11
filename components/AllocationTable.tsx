
import React, { useState, useMemo, useRef } from 'react';
import { AllocationRecord, ProgramGroup, BEStatus } from '../types';
import { 
  Search, FileText, Clock, CheckCircle2, FileCheck,
  Trash2, Edit3, X, Save, RotateCcw,
  Warehouse, Send, Eye, Upload, Loader2, CheckCircle, Circle, 
  Zap, PenTool, MessageSquare, MapPin, Truck, Hash
} from 'lucide-react';
import StatsOverview from './StatsOverview';
import MultiSelect from './MultiSelect';
import { NURSERY_OWNERS, DRAENF_LIST } from '../constants';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { supabase } from '../lib/supabase';

interface AllocationTableProps {
  data: AllocationRecord[];
  activeGroup: ProgramGroup;
  userRegion?: string;
  onImport: (records: any[]) => Promise<void>;
  onUpdate: (updatedRecord: AllocationRecord) => Promise<void>;
  onUpdateStatus: (ids: string[], status: BEStatus, beNumber?: string) => Promise<void>;
  onDelete: (id: string) => void;
}

type QuickFilter = 'ALL' | 'COLLECTED' | 'PENDING';

const AllocationTable: React.FC<AllocationTableProps> = ({ data, userRegion, onUpdate, onUpdateStatus, onDelete }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [editingRecord, setEditingRecord] = useState<AllocationRecord | null>(null);
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('ALL');
  const [isUploading, setIsUploading] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeUploadRow, setActiveUploadRow] = useState<AllocationRecord | null>(null);

  const [filters, setFilters] = useState({
    draenf: [] as string[],
    dpanef: [] as string[],
    essenceModifiee: [] as string[],
    pepiniereSSP: [] as string[],
    pepiniereEnlevementReel: [] as string[],
    emetteurBE: [] as string[],
    type: [] as string[],
    programme: [] as string[],
    marchePlantation: [] as string[],
    marcheFP: [] as string[],
    etatFinale: [] as string[]
  });

  const normalize = (s: string) => (s || '').trim().toUpperCase();
  const ALL_NURSERIES = Object.keys(NURSERY_OWNERS).sort();

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, record: AllocationRecord) => {
    const file = e.target.files?.[0];
    if (!file || !supabase) return;

    setIsUploading(record.id);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `BE_${record.id}_${Date.now()}.${fileExt}`;
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('signed_be')
        .upload(fileName, file, { cacheControl: '3600', upsert: true });

      if (uploadError) {
        throw new Error(`Erreur RLS : Allez dans Storage > Bucket 'signed_be' > Policies et autorisez INSERT pour Anon/Authenticated.`);
      }

      const { data: urlData } = supabase.storage
        .from('signed_be')
        .getPublicUrl(fileName);

      await onUpdate({ ...record, beSignedUrl: urlData.publicUrl });
      alert("✅ Fichier importé et lié avec succès !");
    } catch (error: any) {
      alert("❌ " + error.message);
    } finally {
      setIsUploading(null);
      setActiveUploadRow(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const generatePDFDirect = (row: AllocationRecord) => {
    const doc = new jsPDF();
    const pepiRegion = NURSERY_OWNERS[normalize(row.pepiniereSSP)] || row.draenf;
    doc.setFontSize(20); doc.setFont('helvetica', 'bold'); doc.text('ANEF', 105, 15, { align: 'center' });
    doc.setFontSize(8); doc.text('AGENCE NATIONALE DES EAUX ET FORÊTS', 105, 20, { align: 'center' });
    doc.setLineWidth(0.5); doc.line(20, 25, 190, 25);
    doc.setFontSize(10); doc.text(`Direction Régionale de l'ANEF de ${pepiRegion}`, 105, 32, { align: 'center' });
    doc.setFontSize(11); doc.text(`N° .................... / DRANEF / SGF`, 20, 45);
    doc.text(`Le : ....................`, 150, 45);
    doc.setFontSize(18); doc.text("Bon d'Enlèvement", 105, 60, { align: 'center' });
    autoTable(doc, {
      startY: 70,
      body: [['Origine', pepiRegion], ['Pépinière', row.pepiniereSSP], ['Marché FP', row.marcheFP]],
      theme: 'grid', styles: { fontSize: 9, fontStyle: 'bold' }
    });
    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 5,
      body: [['Destination', row.draenf], ['Province', row.dpanef], ['Périmètre', row.perimetre], ['Marché Plant.', row.marchePlantation]],
      theme: 'grid', styles: { fontSize: 9, fontStyle: 'bold' }
    });
    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 10,
      head: [['Périmètre', 'Espèce', 'Quantité']],
      body: [[row.perimetre, row.essenceModifiee, row.nombreAjuste.toLocaleString()]],
      theme: 'grid', headStyles: { fillColor: [15, 23, 42] }
    });
    doc.save(`BE_${row.perimetre}.pdf`);
  };

  const filterOptions = useMemo(() => ({
    draenf: Array.from(new Set(data.map(d => normalize(d.draenf)))).sort(),
    dpanef: Array.from(new Set(data.map(d => normalize(d.dpanef)))).sort(),
    essenceModifiee: Array.from(new Set(data.map(d => normalize(d.essenceModifiee)))).sort(),
    pepiniereSSP: Array.from(new Set(data.map(d => normalize(d.pepiniereSSP)))).sort(),
    pepiniereEnlevementReel: Array.from(new Set(data.map(d => normalize(d.pepiniereEnlevementReel)))).sort(),
    emetteurBE: Array.from(new Set(data.map(d => normalize(d.emetteurBE)))).sort(),
    type: Array.from(new Set(data.map(d => normalize(d.type)))).sort(),
    programme: Array.from(new Set(data.map(d => normalize(d.programme)))).sort(),
    marchePlantation: Array.from(new Set(data.map(d => normalize(d.marchePlantation)))).sort(),
    marcheFP: Array.from(new Set(data.map(d => normalize(d.marcheFP)))).sort(),
    etatFinale: Array.from(new Set(data.map(d => normalize(d.etatFinale)))).sort(),
  }), [data]);

  const filteredData = useMemo(() => {
    return data.filter(item => {
      const matchesSearch = item.perimetre.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            item.draenf.toLowerCase().includes(searchTerm.toLowerCase());
      if (!matchesSearch) return false;

      const matchesFilters = (filters.draenf.length === 0 || filters.draenf.includes(normalize(item.draenf))) &&
                             (filters.dpanef.length === 0 || filters.dpanef.includes(normalize(item.dpanef))) &&
                             (filters.essenceModifiee.length === 0 || filters.essenceModifiee.includes(normalize(item.essenceModifiee))) &&
                             (filters.pepiniereSSP.length === 0 || filters.pepiniereSSP.includes(normalize(item.pepiniereSSP))) &&
                             (filters.pepiniereEnlevementReel.length === 0 || filters.pepiniereEnlevementReel.includes(normalize(item.pepiniereEnlevementReel))) &&
                             (filters.emetteurBE.length === 0 || filters.emetteurBE.includes(normalize(item.emetteurBE))) &&
                             (filters.type.length === 0 || filters.type.includes(normalize(item.type))) &&
                             (filters.programme.length === 0 || filters.programme.includes(normalize(item.programme))) &&
                             (filters.marchePlantation.length === 0 || filters.marchePlantation.includes(normalize(item.marchePlantation))) &&
                             (filters.marcheFP.length === 0 || filters.marcheFP.includes(normalize(item.marcheFP))) &&
                             (filters.etatFinale.length === 0 || filters.etatFinale.includes(normalize(item.etatFinale)));
      
      if (!matchesFilters) return false;
      if (quickFilter === 'COLLECTED') return (Number(item.nombrePlantsReel) || 0) > 0;
      if (quickFilter === 'PENDING') return (Number(item.nombrePlantsReel) || 0) === 0;
      return true;
    });
  }, [data, searchTerm, filters, quickFilter]);

  const resetAllFilters = () => setFilters({
    draenf: [], dpanef: [], essenceModifiee: [], pepiniereSSP: [], 
    pepiniereEnlevementReel: [], emetteurBE: [], type: [], programme: [], 
    marchePlantation: [], marcheFP: [], etatFinale: []
  });

  return (
    <div className="space-y-8 relative font-black">
      <StatsOverview data={filteredData} />

      {/* FILTRES + BOUTONS STATUT RAPIDE */}
      <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-2xl space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
           <div className="relative flex-1 max-w-xl">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
              <input type="text" placeholder="Rechercher périmètre..." className="w-full pl-14 pr-6 py-5 bg-slate-50 border border-slate-100 rounded-2xl outline-none font-black text-sm shadow-inner placeholder:text-slate-300" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
           </div>

           <div className="flex items-center gap-4">
             <div className="flex bg-slate-100 p-1.5 rounded-2xl border border-slate-200 shadow-inner">
               <button onClick={() => setQuickFilter('ALL')} className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${quickFilter === 'ALL' ? 'bg-white text-slate-900 shadow-md' : 'text-slate-400 hover:text-slate-600'}`}>TOUT</button>
               <button onClick={() => setQuickFilter('COLLECTED')} className={`flex items-center gap-2 px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${quickFilter === 'COLLECTED' ? 'bg-emerald-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}><CheckCircle size={14}/> ENLEVÉS</button>
               <button onClick={() => setQuickFilter('PENDING')} className={`flex items-center gap-2 px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${quickFilter === 'PENDING' ? 'bg-amber-500 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}><Circle size={14}/> RELIQUATS</button>
             </div>
             
             <button onClick={resetAllFilters} className="px-8 py-5 bg-white text-slate-900 rounded-2xl border border-slate-200 flex items-center gap-3 font-black text-[11px] uppercase shadow-sm hover:bg-slate-50 transition-all"><RotateCcw size={18} /> RESET</button>
           </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
          <MultiSelect label="DRANEF DEST." options={filterOptions.draenf} selected={filters.draenf} onChange={v => setFilters({...filters, draenf: v})} />
          <MultiSelect label="DPANEF DEST." options={filterOptions.dpanef} selected={filters.dpanef} onChange={v => setFilters({...filters, dpanef: v})} />
          <MultiSelect label="ESSENCE" options={filterOptions.essenceModifiee} selected={filters.essenceModifiee} onChange={v => setFilters({...filters, essenceModifiee: v})} />
          <MultiSelect label="PÉPI SSP" options={filterOptions.pepiniereSSP} selected={filters.pepiniereSSP} onChange={v => setFilters({...filters, pepiniereSSP: v})} />
          <MultiSelect label="PÉPI RÉEL" options={filterOptions.pepiniereEnlevementReel} selected={filters.pepiniereEnlevementReel} onChange={v => setFilters({...filters, pepiniereEnlevementReel: v})} />
          <MultiSelect label="DRANEF ÉMET." options={filterOptions.emetteurBE} selected={filters.emetteurBE} onChange={v => setFilters({...filters, emetteurBE: v})} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
          <MultiSelect label="TYPE D'OP." options={filterOptions.type} selected={filters.type} onChange={v => setFilters({...filters, type: v})} />
          <MultiSelect label="PROGRAMME" options={filterOptions.programme} selected={filters.programme} onChange={v => setFilters({...filters, programme: v})} />
          <MultiSelect label="MARCHÉ PLANT." options={filterOptions.marchePlantation} selected={filters.marchePlantation} onChange={v => setFilters({...filters, marchePlantation: v})} />
          <MultiSelect label="MARCHÉ FP" options={filterOptions.marcheFP} selected={filters.marcheFP} onChange={v => setFilters({...filters, marcheFP: v})} />
          <MultiSelect label="ÉTAT FINAL" options={filterOptions.etatFinale} selected={filters.etatFinale} onChange={v => setFilters({...filters, etatFinale: v})} />
        </div>
      </div>

      <div className="bg-white rounded-[3rem] border border-slate-200 overflow-hidden shadow-2xl">
        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full text-left text-[11px] border-collapse min-w-[3200px] font-black table-fixed">
            <thead>
              <tr className="bg-slate-900 border-b border-slate-800">
                <th className="px-2 py-8 text-center w-10 sticky left-0 z-30 bg-slate-900 border-r border-slate-800"><input type="checkbox" /></th>
                <th className="px-3 py-8 text-slate-400 uppercase tracking-[0.2em] border-r border-slate-800 w-32">Validation</th>
                <th className="px-3 py-8 text-slate-400 uppercase tracking-[0.2em] border-r border-slate-800 w-24">Type</th>
                <th className="px-3 py-8 text-slate-400 uppercase tracking-[0.2em] border-r border-slate-800 w-24">Programme</th>
                <th className="px-4 py-8 text-white uppercase tracking-[0.2em] border-r border-slate-800 bg-slate-800 sticky left-10 z-20 w-48 font-poppins italic">Périmètre</th>
                <th className="px-3 py-8 text-emerald-400 uppercase tracking-[0.2em] border-r border-slate-800 w-40">Essence</th>
                <th className="px-2 py-8 text-slate-400 text-right uppercase tracking-[0.2em] border-r border-slate-800 w-20">Ha</th>
                <th className="px-3 py-8 text-orange-400 uppercase tracking-[0.2em] border-r border-slate-800 w-44">DRANEF Dest.</th>
                <th className="px-3 py-8 text-yellow-500 uppercase tracking-[0.2em] border-r border-slate-800 w-44">DPANEF Dest.</th>
                <th className="px-3 py-8 text-slate-400 uppercase tracking-[0.2em] border-r border-slate-800 w-44">Marché Plant.</th>
                <th className="px-3 py-8 text-slate-400 uppercase tracking-[0.2em] border-r border-slate-800 w-24">Etat</th>
                <th className="px-3 py-8 text-slate-400 uppercase tracking-[0.2em] border-r border-slate-800 w-44">Marché FP</th>
                <th className="px-3 py-8 text-lime-500 uppercase tracking-[0.2em] border-r border-slate-800 w-44">Pépi SSP</th>
                <th className="px-3 py-8 text-teal-400 uppercase tracking-[0.2em] border-r border-slate-800 w-44">Pépi Réel</th>
                <th className="px-3 py-8 text-white text-right uppercase tracking-[0.2em] border-r border-slate-800 bg-slate-800 w-24">Nb Ajusté</th>
                <th className="px-3 py-8 text-blue-400 text-right uppercase tracking-[0.2em] border-r border-slate-800 bg-slate-800 w-24">Nb Réel</th>
                <th className="px-1 py-8 text-slate-400 text-right uppercase tracking-[0.2em] border-r border-slate-800 w-16">%</th>
                <th className="px-3 py-8 text-slate-400 uppercase tracking-[0.2em] border-r border-slate-800 w-28">date ENLV</th>
                <th className="px-3 py-8 text-indigo-400 uppercase tracking-[0.2em] border-r border-slate-800 w-44">DRANEF Émettrice</th>
                <th className="px-2 py-8 text-slate-400 uppercase text-center sticky right-0 z-20 bg-slate-900 w-32">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredData.map((row) => {
                const pOwner = normalize(NURSERY_OWNERS[normalize(row.pepiniereSSP)] || '');
                const dReg = normalize(row.draenf);
                const isInter = pOwner !== '' && pOwner !== dReg;

                return (
                  <tr key={row.id} className="hover:bg-slate-50 transition-all group h-14">
                    <td className="px-2 py-3 text-center border-r border-slate-100 sticky left-0 z-30 bg-white shadow-sm"><input type="checkbox" /></td>
                    <td className="px-3 py-3 border-r border-slate-100">
                       {!isInter ? (
                         <div className="px-3 py-1 bg-slate-100 text-slate-500 rounded-full text-[9px] font-black uppercase tracking-tighter flex items-center gap-1.5 border border-slate-200">
                           <MapPin size={10}/> INTERNE
                         </div>
                       ) : (
                         <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-tighter border ${row.beSignedUrl ? 'bg-emerald-600 text-white border-emerald-700' : row.beStatus === 'VALIDE' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : row.beStatus === 'ATTENTE' ? 'bg-amber-100 text-amber-700 border-amber-200' : 'bg-indigo-50 text-indigo-400 border-indigo-100'}`}>
                           {row.beSignedUrl ? <FileCheck size={12}/> : row.beStatus === 'VALIDE' ? <CheckCircle2 size={12}/> : <Clock size={12}/>}
                           {row.beSignedUrl ? 'SIGNÉ' : row.beStatus === 'NONE' ? 'À NOTIFIER' : row.beStatus}
                         </div>
                       )}
                    </td>
                    <td className="px-3 py-3 border-r border-slate-100 text-slate-500 truncate">{row.type}</td>
                    <td className="px-3 py-3 border-r border-slate-100 text-slate-500 truncate">{row.programme}</td>
                    <td className="px-4 py-3 border-r border-slate-200 bg-white sticky left-10 z-20 font-poppins italic font-black text-slate-900 truncate shadow-sm">{row.perimetre}</td>
                    <td className="px-3 py-3 border-r border-slate-100 text-emerald-700 italic font-black truncate">{row.essenceModifiee}</td>
                    <td className="px-2 py-3 text-right border-r border-slate-100 font-black tabular-nums">{row.supConcernee.toLocaleString()}</td>
                    <td className="px-3 py-3 border-r border-slate-100 text-orange-700 font-black truncate">{row.draenf}</td>
                    <td className="px-3 py-3 border-r border-slate-100 text-yellow-700 font-black truncate">{row.dpanef}</td>
                    <td className="px-3 py-3 border-r border-slate-100 text-slate-500 truncate font-black">{row.marchePlantation}</td>
                    <td className="px-3 py-3 border-r border-slate-100 text-slate-400 font-black truncate">{row.etatFinale}</td>
                    <td className="px-3 py-3 border-r border-slate-100 text-slate-500 truncate font-black">{row.marcheFP}</td>
                    <td className="px-3 py-3 border-r border-slate-100 text-lime-700 font-black truncate">{row.pepiniereSSP}</td>
                    <td className="px-3 py-3 border-r border-slate-100 text-teal-700 font-black truncate">{row.pepiniereEnlevementReel}</td>
                    <td className="px-3 py-3 text-right border-r border-slate-100 bg-slate-50/50 font-black tabular-nums">{row.nombreAjuste.toLocaleString()}</td>
                    <td className="px-3 py-3 text-right border-r border-slate-100 bg-blue-50/30 text-blue-700 font-black tabular-nums">{row.nombrePlantsReel.toLocaleString()}</td>
                    <td className="px-1 py-3 text-right border-r border-slate-100 font-black tabular-nums text-slate-400">{row.pourcentageRealisation.toFixed(1)}%</td>
                    <td className="px-3 py-3 border-r border-slate-100 text-slate-500 font-black">{row.dateEnlevement}</td>
                    <td className="px-3 py-3 border-r border-slate-100 text-indigo-700 font-black truncate">{row.emetteurBE}</td>
                    <td className="px-2 py-3 text-center sticky right-0 z-20 bg-white group-hover:bg-slate-100 shadow-[-10px_0_20px_rgba(0,0,0,0.03)] transition-colors">
                      <div className="flex items-center justify-center gap-1">
                        {row.beSignedUrl ? (
                          <a href={row.beSignedUrl} target="_blank" rel="noreferrer" className="p-2 text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 transition-all shadow-md" title="Voir le BE Signé (Scan)">
                            <Eye size={18}/>
                          </a>
                        ) : null}
                        {(row.beStatus === 'VALIDE' || !isInter) ? (
                          <>
                            <button onClick={() => { setActiveUploadRow(row); fileInputRef.current?.click(); }} className="p-2 text-white bg-blue-600 rounded-xl hover:bg-blue-700 transition-all shadow-md" title="Importer le Scan Signé">
                               {isUploading === row.id ? <Loader2 size={18} className="animate-spin"/> : <Upload size={18}/>}
                            </button>
                            <button onClick={() => generatePDFDirect(row)} className="p-2 text-white bg-red-600 rounded-xl hover:bg-red-700 transition-all shadow-md" title="Télécharger Brouillon PDF">
                               <FileText size={18}/>
                            </button>
                          </>
                        ) : (
                          row.beStatus === 'NONE' ? (
                            <button onClick={() => onUpdateStatus([row.id], 'ATTENTE')} className="p-2 text-indigo-600 bg-indigo-50 rounded-xl hover:bg-indigo-100 transition-all shadow-sm" title="Notifier">
                               <Send size={18}/>
                            </button>
                          ) : <Clock size={18} className="text-slate-200" />
                        )}
                        <button onClick={() => setEditingRecord(row)} className="p-2 text-slate-400 hover:text-emerald-600 rounded-xl transition-all shadow-sm"><Edit3 size={18}/></button>
                        <button onClick={() => onDelete(row.id)} className="p-2 text-slate-400 hover:text-red-500 rounded-xl transition-all shadow-sm"><Trash2 size={18}/></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <input type="file" ref={fileInputRef} className="hidden" accept="application/pdf,image/*" onChange={(e) => activeUploadRow && handleFileUpload(e, activeUploadRow)} />

      {/* MODAL DE MODIFICATION STYLE SCREENSHOT */}
      {editingRecord && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/70 backdrop-blur-md p-6">
          <div className="bg-white w-full max-w-5xl rounded-[2.5rem] shadow-2xl flex flex-col max-h-[95vh] overflow-hidden">
            {/* Header style screenshot */}
            <div className="p-8 bg-[#1a1f2c] text-white flex justify-between items-center shrink-0 border-b border-white/5">
               <div className="flex items-center gap-6">
                 <div className="bg-[#00a86b] w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg shadow-[#00a86b]/20">
                    <PenTool size={28} className="text-white" />
                 </div>
                 <div>
                   <h3 className="text-2xl font-black uppercase tracking-tight font-poppins italic">PARAMÉTRAGE D'ENLÈVEMENT</h3>
                   <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">VALIDATION DES DONNÉES RÉELLES DE TERRAIN</p>
                 </div>
               </div>
               <button onClick={() => setEditingRecord(null)} className="p-3 hover:bg-white/10 rounded-xl cursor-pointer text-white/50 hover:text-white transition-all"><X size={32}/></button>
            </div>

            <div className="p-12 space-y-12 overflow-y-auto font-black text-slate-700 bg-white">
               <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                 {/* PEPINIERE SSP */}
                 <div className="space-y-4">
                   <label className="text-[11px] uppercase text-[#00a86b] tracking-widest font-black flex items-center gap-2">
                     <Warehouse size={14}/> PÉPINIÈRE SSP (CONTRAT)
                   </label>
                   <select 
                    value={editingRecord.pepiniereSSP} 
                    onChange={e => setEditingRecord({...editingRecord, pepiniereSSP: e.target.value})} 
                    className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl font-black text-sm focus:ring-4 focus:ring-slate-100 outline-none appearance-none"
                   >
                     {ALL_NURSERIES.map(n => <option key={n} value={n}>{n}</option>)}
                   </select>
                 </div>

                 {/* PEPINIERE RÉELLE */}
                 <div className="space-y-4">
                   <div className="flex items-center justify-between">
                     <label className="text-[11px] uppercase text-[#3b82f6] tracking-widest font-black flex items-center gap-2">
                       {/* Fix: Added Truck import */}
                       <Truck size={14}/> PÉPINIÈRE RÉELLE
                     </label>
                     <button 
                      onClick={() => setEditingRecord({...editingRecord, pepiniereEnlevementReel: editingRecord.pepiniereSSP})}
                      className="px-3 py-1 bg-[#dbeafe] text-[#3b82f6] rounded-lg text-[9px] font-black uppercase tracking-tighter flex items-center gap-1 hover:bg-[#bfdbfe] transition-all"
                     >
                       <Zap size={10}/> AUTO-SSP
                     </button>
                   </div>
                   <input 
                    value={editingRecord.pepiniereEnlevementReel} 
                    onChange={e => setEditingRecord({...editingRecord, pepiniereEnlevementReel: e.target.value})} 
                    placeholder="Saisir ou choisir..."
                    className="w-full px-5 py-4 bg-[#f0f7ff] border border-[#dbeafe] rounded-2xl font-black text-sm placeholder:text-slate-300 outline-none" 
                   />
                 </div>

                 {/* NOMBRE RÉEL */}
                 <div className="space-y-4">
                   <div className="flex items-center justify-between">
                     <label className="text-[11px] uppercase text-[#3b82f6] tracking-widest font-black flex items-center gap-2">
                       {/* Fix: Added Hash import */}
                       <Hash size={14}/> NOMBRE RÉEL ENLEVÉ
                     </label>
                     <button 
                      onClick={() => setEditingRecord({...editingRecord, nombrePlantsReel: editingRecord.nombreAjuste})}
                      className="px-3 py-1 bg-[#dbeafe] text-[#3b82f6] rounded-lg text-[9px] font-black uppercase tracking-tighter flex items-center gap-1 hover:bg-[#bfdbfe] transition-all"
                     >
                       <Zap size={10}/> AUTO-AJUSTÉ
                     </button>
                   </div>
                   <input 
                    type="number" 
                    value={editingRecord.nombrePlantsReel} 
                    onChange={e => setEditingRecord({...editingRecord, nombrePlantsReel: Number(e.target.value)})} 
                    className="w-full px-5 py-4 bg-[#f0f7ff] border border-[#dbeafe] rounded-2xl font-black text-sm tabular-nums outline-none"
                   />
                 </div>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                 {/* DRANEF ÉMETTRICE */}
                 <div className="space-y-4">
                   <div className="flex items-center justify-between">
                     <label className="text-[11px] uppercase text-[#6366f1] tracking-widest font-black flex items-center gap-2">
                       <Warehouse size={14}/> DRANEF ÉMETTRICE
                     </label>
                     <button 
                      onClick={() => setEditingRecord({...editingRecord, emetteurBE: editingRecord.draenf})}
                      className="px-3 py-1 bg-[#e0e7ff] text-[#6366f1] rounded-lg text-[9px] font-black uppercase tracking-tighter flex items-center gap-1 hover:bg-[#c7d2fe] transition-all"
                     >
                       <Zap size={10}/> AUTO-ORIGINE
                     </button>
                   </div>
                   <select 
                    value={editingRecord.emetteurBE} 
                    onChange={e => setEditingRecord({...editingRecord, emetteurBE: e.target.value})} 
                    className="w-full px-5 py-4 bg-[#f5f7ff] border border-[#e0e7ff] rounded-2xl font-black text-sm outline-none"
                   >
                     <option value="">Région émettrice...</option>
                     {DRAENF_LIST.map(d => <option key={d} value={d}>{d}</option>)}
                   </select>
                 </div>

                 {/* PÉRIMÈTRE (READONLY) */}
                 <div className="space-y-4">
                   <label className="text-[11px] uppercase text-slate-400 tracking-widest font-black">PÉRIMÈTRE</label>
                   <input 
                    readOnly 
                    value={editingRecord.perimetre} 
                    className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl font-black text-sm italic text-slate-900 outline-none opacity-80" 
                   />
                 </div>

                 {/* DATE ENLÈVEMENT */}
                 <div className="space-y-4">
                   <label className="text-[11px] uppercase text-slate-400 tracking-widest font-black">DATE ENLÈVEMENT</label>
                   <input 
                    type="date" 
                    value={editingRecord.dateEnlevement} 
                    onChange={e => setEditingRecord({...editingRecord, dateEnlevement: e.target.value})} 
                    className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl font-black text-sm outline-none" 
                   />
                 </div>
               </div>

               {/* OBSERVATIONS Zone de texte */}
               <div className="space-y-4">
                 <label className="text-[11px] uppercase text-slate-400 tracking-widest font-black flex items-center gap-2">
                   <MessageSquare size={14}/> OBSERVATIONS & NOTES RÉGIONALES
                 </label>
                 <textarea 
                  value={editingRecord.observationDraenf || ''} 
                  onChange={e => setEditingRecord({...editingRecord, observationDraenf: e.target.value})}
                  rows={3}
                  placeholder="Notez ici les anomalies ou précisions logistiques..."
                  className="w-full px-8 py-8 bg-slate-50 border border-slate-100 rounded-[2rem] font-black text-sm placeholder:text-slate-300 outline-none resize-none focus:bg-white transition-all shadow-inner"
                 />
               </div>
            </div>

            <div className="p-10 bg-slate-50/50 border-t border-slate-100 flex gap-10">
               <button 
                onClick={() => setEditingRecord(null)} 
                className="flex-1 py-6 bg-white border border-slate-200 rounded-2xl font-black text-[12px] uppercase tracking-[0.2em] text-slate-600 hover:bg-slate-50 transition-all"
               >
                 ANNULER
               </button>
               <button 
                onClick={async () => { if(editingRecord) { await onUpdate(editingRecord); setEditingRecord(null); } }} 
                className="flex-[1.5] py-6 bg-[#00a86b] text-white rounded-2xl font-black text-[12px] uppercase tracking-[0.2em] shadow-2xl shadow-[#00a86b]/20 hover:brightness-105 transition-all flex items-center justify-center gap-4"
               >
                 <Save size={22}/> ENREGISTRER LES MODIFICATIONS
               </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AllocationTable;

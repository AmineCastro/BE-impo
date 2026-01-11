
import React, { useMemo, useRef, useState } from 'react';
import { AllocationRecord, User, BEStatus } from '../types';
import { FileText, CheckCircle, Clock, AlertCircle, Download, ShieldCheck, ChevronRight, Send, Trash2, UploadCloud, FileCheck, Loader2 } from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { NURSERY_OWNERS } from '../constants';
import { supabase } from '../lib/supabase';

interface BonEnlevementViewProps {
  data: AllocationRecord[];
  currentUser: User;
  onUpdateStatus: (ids: string[], status: BEStatus, beNumber?: string) => Promise<void>;
  onUpdateRecord: (updated: AllocationRecord) => Promise<void>;
}

const BonEnlevementView: React.FC<BonEnlevementViewProps> = ({ data, currentUser, onUpdateStatus, onUpdateRecord }) => {
  const [isUploading, setIsUploading] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeUploadId, setActiveUploadId] = useState<string | null>(null);

  const normalize = (s: string) => (s || '').trim().toUpperCase();

  const requests = useMemo(() => {
    return data.filter(d => d.beStatus && d.beStatus !== 'NONE');
  }, [data]);

  const myOutgoingRequests = useMemo(() => {
    return requests.filter(d => normalize(d.draenf) === normalize(currentUser.region || ''));
  }, [requests, currentUser.region]);

  const incomingRequestsToValidate = useMemo(() => {
    if (currentUser.role === 'CENTRAL') return requests.filter(r => r.beStatus === 'ATTENTE');
    return requests.filter(d => {
      const owner = NURSERY_OWNERS[normalize(d.pepiniereSSP)] || 'INCONNU';
      return normalize(owner) === normalize(currentUser.region || '') && d.beStatus === 'ATTENTE';
    });
  }, [requests, currentUser]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, record: AllocationRecord) => {
    const file = e.target.files?.[0];
    if (!file || !supabase) return;

    setIsUploading(record.id);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `BE_SIGNE_${record.beNumber}_${Date.now()}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('signed_be')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('signed_be')
        .getPublicUrl(filePath);

      await onUpdateRecord({ ...record, beSignedUrl: publicUrl });
      alert("Bon signé importé avec succès !");
    } catch (error: any) {
      alert("Erreur lors de l'import : " + error.message);
    } finally {
      setIsUploading(null);
      setActiveUploadId(null);
    }
  };

  const generatePDF = (selectedItems: AllocationRecord[]) => {
    if (selectedItems.length === 0) return;
    const doc = new jsPDF();
    const first = selectedItems[0];
    const pepiRegion = NURSERY_OWNERS[normalize(first.pepiniereSSP)] || first.draenf;

    doc.setFontSize(20); doc.setFont('helvetica', 'bold'); doc.text('ANEF', 105, 15, { align: 'center' });
    doc.setFontSize(8); doc.text('AGENCE NATIONALE DES EAUX ET FORÊTS', 105, 20, { align: 'center' });
    doc.setLineWidth(0.5); doc.line(20, 25, 190, 25);
    doc.setFontSize(10); doc.text(`Direction Régionale de l'ANEF de ${pepiRegion}`, 105, 32, { align: 'center' });
    doc.setFontSize(11); doc.text(`N° .................... / DRANEF / SGF`, 20, 45);
    doc.text(`Le : ....................`, 150, 45);
    doc.setFontSize(18); doc.text("Bon d'Enlèvement", 105, 60, { align: 'center' });
    autoTable(doc, {
      startY: 75,
      body: [['DRANEF d\'origine', pepiRegion], ['Pépinière', first.pepiniereSSP], ['N° marché FP', first.marcheFP]],
      theme: 'grid', styles: { fontSize: 9 }
    });
    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 10,
      body: [['DRANEF destination', first.draenf], ['Province', first.dpanef], ['Périmètre', first.perimetre], ['N° marché plantation', first.marchePlantation]],
      theme: 'grid', styles: { fontSize: 9 }
    });
    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 10,
      head: [['Périmètre', 'Espèce', 'Quantité']],
      body: selectedItems.map(it => [it.perimetre, it.essenceModifiee, it.nombreAjuste.toLocaleString()]),
      theme: 'grid', headStyles: { fillColor: [15, 23, 42] }
    });
    doc.save(`BE_${first.perimetre}.pdf`);
  };

  const handleApprove = async (key: string, items: AllocationRecord[]) => {
    const ids = items.map(i => i.id);
    const beNum = `BE-${new Date().getFullYear()}-${Math.floor(Math.random() * 90000 + 10000)}`;
    await onUpdateStatus(ids, 'VALIDE', beNum);
  };

  const groupedIncoming = useMemo(() => {
    const groups: Record<string, AllocationRecord[]> = {};
    incomingRequestsToValidate.forEach(r => {
      const key = `${r.draenf}-${r.marchePlantation}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(r);
    });
    return Object.entries(groups);
  }, [incomingRequestsToValidate]);

  return (
    <div className="space-y-10 animate-in fade-in duration-500 font-black">
      <header className="flex items-center gap-6">
        <div className="p-5 bg-slate-900 text-white rounded-[2rem] shadow-2xl"><ShieldCheck size={40} /></div>
        <div>
          <h2 className="text-4xl font-black text-slate-900 tracking-tighter uppercase italic leading-none">Console des Bons d'Enlèvement</h2>
          <p className="text-slate-400 font-medium text-lg mt-2 italic">Validation inter-régionale et archivage des bons signés.</p>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div className="space-y-6">
          <div className="flex items-center justify-between px-2">
            <h3 className="text-sm font-black uppercase tracking-widest text-slate-400 flex items-center gap-2"><Clock size={16} className="text-amber-500" /> Demandes à valider</h3>
            <span className="bg-amber-100 text-amber-700 px-3 py-1 rounded-full text-[10px] font-black">{incomingRequestsToValidate.length} LIGNES</span>
          </div>
          {groupedIncoming.map(([key, items]) => (
            <div key={key} className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl overflow-hidden">
              <div className="p-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                <h4 className="text-lg font-black text-slate-900 italic">{items[0].draenf}</h4>
                <span className="font-mono font-bold text-slate-600">{items[0].marchePlantation}</span>
              </div>
              <div className="p-6 space-y-2">
                 {items.map(it => <div key={it.id} className="flex justify-between text-[11px] font-bold text-slate-600"><span>{it.essenceModifiee}</span><span>{it.nombreAjuste.toLocaleString()} u.</span></div>)}
              </div>
              <div className="p-4 bg-slate-900 flex gap-2">
                <button onClick={() => handleApprove(key, items)} className="flex-1 py-3 bg-emerald-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-emerald-500 transition-all flex items-center justify-center gap-2"><CheckCircle size={14} /> Approuver</button>
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-6">
          <h3 className="text-sm font-black uppercase tracking-widest text-slate-400 flex items-center gap-2 px-2"><FileCheck size={16} className="text-emerald-500" /> Mes Bons & Imports signés</h3>
          <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl p-8 space-y-6">
             {myOutgoingRequests.map(req => (
               <div key={req.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100 hover:border-emerald-200 transition-all">
                  <div className="flex items-center gap-4">
                     <div className={`p-3 rounded-xl ${req.beStatus === 'VALIDE' ? 'bg-emerald-100 text-emerald-600' : 'bg-amber-100 text-amber-600'}`}>
                        {req.beSignedUrl ? <FileCheck size={20} /> : req.beStatus === 'VALIDE' ? <CheckCircle size={20} /> : <Clock size={20} />}
                     </div>
                     <div>
                        <p className="text-xs font-black text-slate-900">{req.essenceModifiee} • {req.perimetre}</p>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{req.beNumber || 'N° en attente'}</p>
                     </div>
                  </div>
                  <div className="flex gap-2">
                    {req.beStatus === 'VALIDE' && (
                      <>
                        {req.beSignedUrl ? (
                          <a href={req.beSignedUrl} target="_blank" rel="noreferrer" className="p-3 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-all shadow-md" title="Voir BE Signé"><FileCheck size={18} /></a>
                        ) : (
                          <button 
                            onClick={() => { setActiveUploadId(req.id); fileInputRef.current?.click(); }} 
                            className={`p-3 ${isUploading === req.id ? 'bg-slate-300 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700'} text-white rounded-xl transition-all shadow-md`}
                            disabled={isUploading !== null}
                            title="Importer BE Signé scanné"
                          >
                            {isUploading === req.id ? <Loader2 size={18} className="animate-spin" /> : <UploadCloud size={18} />}
                          </button>
                        )}
                        <button onClick={() => generatePDF([req])} className="p-3 bg-slate-900 text-white rounded-xl hover:bg-black transition-all shadow-md" title="Télécharger Brouillon PDF"><Download size={18} /></button>
                      </>
                    )}
                  </div>
                  {/* Input invisible pour l'upload spécifique au record */}
                  {activeUploadId === req.id && (
                    <input type="file" ref={fileInputRef} className="hidden" accept="application/pdf,image/*" onChange={(e) => handleFileUpload(e, req)} />
                  )}
               </div>
             ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BonEnlevementView;

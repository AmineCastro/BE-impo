
import React, { useState, useEffect, useMemo } from 'react';
import Navbar from './components/Sidebar'; 
import GuideUtilisation from './components/Dashboard'; 
import AllocationTable from './components/AllocationTable';
import PepinieresStatus from './components/PepinieresStatus';
import PivotTable from './components/PivotTable';
import SuiviMarchesFP from './components/SuiviMarchesFP';
import ProgramToggle from './components/ProgramToggle';
import SortiesTiersView from './components/SortiesTiersView';
import BonEnlevementView from './components/BonEnlevementView';
import Login from './components/Login';
import { ViewType, AllocationRecord, ProgramGroup, User, BEStatus } from './types';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import { Loader2, XCircle, RefreshCcw, LogOut } from 'lucide-react';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentView, setCurrentView] = useState<ViewType>('guide');
  const [activeGroup, setActiveGroup] = useState<ProgramGroup>('all');
  const [data, setData] = useState<AllocationRecord[]>([]);
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured);
  const [isSyncing, setIsSyncing] = useState(false);
  const [loadError, setLoadError] = useState<{message: string} | null>(null);

  const transformRecord = (dbRow: any): AllocationRecord => {
    let group: ProgramGroup = 'regulier';
    const rawGroup = String(dbRow.programgroup || dbRow.program_group || '').toLowerCase();
    if (rawGroup.includes('subv')) group = 'subvention';

    const nAjuste = Number(dbRow.nombreajuste || dbRow.nombre_ajuste || 0);
    const nReel = Number(dbRow.nombreplantsreel || dbRow.nombre_plants_reel || 0);

    return {
      id: String(dbRow.id),
      type: dbRow.type || '',
      programme: dbRow.programme || '',
      perimetre: dbRow.perimetre || '',
      essenceModifiee: dbRow.essencemodifiee || dbRow.essence_modifiee || '',
      supConcernee: Number(dbRow.supconcernee || dbRow.sup_concernee || 0),
      draenf: dbRow.draenf || '',
      dpanef: dbRow.dpanef || '',
      marchePlantation: dbRow.marcheplantation || dbRow.marche_plantation || '',
      etatFinale: dbRow.etatfinale || dbRow.etat_finale || '',
      marcheFP: dbRow.marchefp || dbRow.marche_fp || '',
      pepiniereSSP: dbRow.pepinieressp || dbRow.pepiniere_ssp || '',
      pepiniereEnlevementReel: dbRow.pepiniereenlevementreel || dbRow.pepiniere_enlevement_reel || '',
      nombreAjuste: nAjuste,
      nombrePlantsReel: nReel,
      pourcentageRealisation: nAjuste > 0 ? (nReel / nAjuste) * 100 : 0,
      dateEnlevement: dbRow.dateenlevement || dbRow.date_enlevement || '',
      emetteurBE: dbRow.emetteurbe || dbRow.emetteur_be || '',
      observationDraenf: dbRow.observationdraenf || dbRow.observation_draenf || '',
      programGroup: group,
      beStatus: (dbRow.bestatus || 'NONE') as BEStatus,
      beNumber: dbRow.benumber || '',
      beSignedUrl: dbRow.be_signed_url || ''
    };
  };

  const fetchData = async () => {
    if (!isSupabaseConfigured || !supabase) return;
    setIsLoading(true);
    setLoadError(null);
    try {
      const { data: dbData, error } = await supabase.from('allocations').select('*').order('id', { ascending: true });
      if (error) throw error;
      setData((dbData || []).map(transformRecord));
    } catch (err: any) {
      setLoadError({ message: err.message });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { if (currentUser) fetchData(); }, [currentUser]);

  const handleUpdateRecord = async (updated: AllocationRecord) => {
    if (!supabase) return;
    setIsSyncing(true);
    try {
      const { error } = await supabase.from('allocations').update({
        pepinieressp: updated.pepiniereSSP,
        pepiniereenlevementreel: updated.pepiniereEnlevementReel,
        nombreplantsreel: updated.nombrePlantsReel,
        emetteurbe: updated.emetteurBE,
        dateenlevement: updated.dateEnlevement,
        observationdraenf: updated.observationDraenf, // Mise à jour des notes
        be_signed_url: updated.beSignedUrl,
        bestatus: updated.beStatus
      }).eq('id', updated.id);

      if (error) throw error;
      setData(prev => prev.map(d => d.id === updated.id ? updated : d));
    } catch (e: any) { 
      alert("Erreur Sync: " + e.message); 
    } finally { 
      setIsSyncing(false); 
    }
  };

  const handleUpdateStatus = async (ids: string[], status: BEStatus, beNumber?: string) => {
    if (!supabase) return;
    setIsSyncing(true);
    try {
      const payload: any = { bestatus: status };
      if (beNumber) payload.benumber = beNumber;
      
      const { error } = await supabase.from('allocations').update(payload).in('id', ids);
      if (error) throw error;

      setData(prev => prev.map(d => ids.includes(d.id) ? { ...d, beStatus: status, beNumber: beNumber || d.beNumber } : d));
    } catch (e: any) {
      alert("Échec de la synchronisation : " + e.message);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDeleteRecord = async (id: string) => {
    if (!window.confirm("Supprimer l'affectation ?") || !supabase) return;
    setIsSyncing(true);
    try {
      await supabase.from('allocations').delete().eq('id', id);
      setData(prev => prev.filter(d => d.id !== id));
    } catch (e: any) { alert("Erreur : " + e.message); } finally { setIsSyncing(false); }
  };

  const authorizedData = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'CENTRAL') return data;
    const userReg = currentUser.region?.trim().toUpperCase();
    return data.filter(d => d.draenf.trim().toUpperCase() === userReg);
  }, [data, currentUser]);

  const filteredData = activeGroup === 'all' ? authorizedData : authorizedData.filter(item => item.programGroup === activeGroup);

  if (!currentUser) return <Login onLogin={setCurrentUser} />;

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 font-sans text-slate-900">
      <Navbar currentView={currentView} setView={setCurrentView} />
      
      <main className="flex-1 flex flex-col h-[calc(100vh-5rem)] overflow-hidden">
        <header className="h-20 bg-white border-b border-slate-200 px-10 flex items-center justify-between shrink-0 shadow-sm z-20">
          <div className="flex-1 truncate">
            <div className="flex items-center gap-2 text-slate-400 text-[10px] font-black uppercase tracking-[0.2em] mb-1">
              <span>{currentUser.role === 'REGIONAL' ? currentUser.region : 'Direction Centrale'}</span>
              {isSyncing && <Loader2 size={12} className="animate-spin text-emerald-500" />}
            </div>
            <h1 className="text-xl font-black text-slate-900 tracking-tight uppercase italic truncate font-poppins">
              {currentView === 'guide' ? '1 : Guide d\'utilisation' : 
               currentView === 'table' ? '2 : Mes Réceptions SSP' :
               currentView === 'validations' ? '3 : Validation & Bons d\'Enlèvement' :
               currentView === 'sorties_tiers' ? '4 : Sorties Tiers de mes Pépinières' :
               currentView === 'pivot' ? '5 : Analyse TDC' :
               currentView === 'marche_fp' ? '6 : Suivi Marchés FP' : currentView}
            </h1>
          </div>
          <div className="flex items-center gap-6">
            <ProgramToggle activeGroup={activeGroup} onChange={setActiveGroup} counts={{
              all: authorizedData.length,
              regulier: authorizedData.filter(d => d.programGroup === 'regulier').length,
              subvention: authorizedData.filter(d => d.programGroup === 'subvention').length
            }} />
            <button 
              onClick={() => { if(window.confirm("Se déconnecter ?")) setCurrentUser(null); }} 
              className="p-3 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-all shadow-xl flex items-center gap-2 z-50 cursor-pointer"
            >
              <LogOut size={16} /> <span className="text-[9px] font-black uppercase">Quitter</span>
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8 no-scrollbar">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-full gap-4 text-slate-400 font-black text-[10px] uppercase tracking-widest">
              <Loader2 className="animate-spin text-emerald-500" size={48} /> Chargement...
            </div>
          ) : loadError ? (
            <div className="text-center p-20 bg-white rounded-[3rem] border border-red-100 shadow-xl max-w-2xl mx-auto mt-10">
              <XCircle className="mx-auto text-red-500 mb-4" size={56} />
              <h2 className="text-2xl font-black text-slate-900 uppercase italic mb-2">Erreur</h2>
              <p className="text-slate-500 mb-8">{loadError.message}</p>
              <button onClick={fetchData} className="px-10 py-4 bg-slate-900 text-white rounded-2xl font-bold flex items-center gap-2 mx-auto shadow-xl"><RefreshCcw size={18} /> Réessayer</button>
            </div>
          ) : (
            <div className="max-w-full mx-auto">
              {currentView === 'guide' ? <GuideUtilisation /> :
               currentView === 'table' ? <AllocationTable data={filteredData} activeGroup={activeGroup} userRegion={currentUser.region} onImport={async()=>{}} onUpdate={handleUpdateRecord} onDelete={handleDeleteRecord} onUpdateStatus={handleUpdateStatus} /> :
               currentView === 'validations' ? <BonEnlevementView data={data} currentUser={currentUser} onUpdateStatus={handleUpdateStatus} onUpdateRecord={handleUpdateRecord} /> :
               currentView === 'sorties_tiers' ? <SortiesTiersView data={data} currentUser={currentUser} onUpdate={handleUpdateRecord} /> :
               currentView === 'pivot' ? <PivotTable data={filteredData} /> :
               currentView === 'marche_fp' ? <SuiviMarchesFP data={data} currentUser={currentUser} /> :
               <GuideUtilisation />}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default App;

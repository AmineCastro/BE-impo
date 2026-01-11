
import React from 'react';
import { 
  BookOpen, Table, Grid3X3, ShoppingBag, Warehouse, 
  ArrowRight, TreePine, ShieldCheck, Download, FileText, 
  Filter, Edit3, ClipboardCheck, BarChart4, Truck
} from 'lucide-react';

const GuideUtilisation: React.FC = () => {
  return (
    <div className="max-w-6xl mx-auto py-12 px-4 space-y-20 animate-in fade-in duration-700 font-black">
      {/* Hero Section */}
      <div className="text-center space-y-6">
        <div className="inline-flex items-center gap-3 px-6 py-2 bg-emerald-50 text-emerald-700 rounded-full text-[10px] font-black uppercase tracking-widest border border-emerald-100">
          <ShieldCheck size={14} /> Plateforme Officielle ANEF - Cloud Edition
        </div>
        <h2 className="text-7xl font-black text-slate-900 tracking-tighter uppercase italic leading-none font-poppins">
          GUIDE DE <span className="text-emerald-600">PILOTAGE</span>
        </h2>
        <p className="text-slate-400 font-bold text-xl italic max-w-3xl mx-auto">
          Manuel opératoire pour la gestion centralisée des affectations, des enlèvements et de la péréquation des plants forestiers.
        </p>
      </div>

      {/* Détail des Rubriques */}
      <div className="space-y-24">
        
        {/* Rubrique 2: Base de Données */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="p-4 bg-blue-600 text-white rounded-3xl shadow-xl shadow-blue-100">
                <Table size={32} />
              </div>
              <h3 className="text-3xl font-black text-slate-900 uppercase italic font-poppins">2. Base de Données des Enlèvements</h3>
            </div>
            <div className="space-y-4 text-slate-500 text-lg leading-relaxed">
              <p>
                Cette rubrique est le <strong>moteur opérationnel</strong> de l'application. Elle centralise toutes les affectations de plants issues de la programmation initiale. L'interface a été conçue pour une visibilité maximale : les filtres exhaustifs (Régions, Provinces, Essences, Marchés) sont visibles en permanence en haut de page pour un accès instantané.
              </p>
              <p>
                Trois boutons de statut colorés au centre (<strong>Tout</strong>, <strong>Enlevés</strong>, <strong>Reliquats</strong>) permettent de filtrer la base en un clic selon l'avancement des sorties pépinières. Chaque ligne dispose d'une option d'édition complète permettant de renseigner le <strong>Nombre Réel</strong> enlevé, la <strong>Pépinière Réelle</strong> de sortie et la <strong>DRANEF Bénéficiaire</strong>.
              </p>
              <p>
                Enfin, le bouton rouge <strong>GÉNÉRER LE BE</strong> permet l'édition instantanée des documents officiels en format PDF, incluant toutes les spécifications techniques requises par l'administration.
              </p>
            </div>
          </div>
          <div className="bg-white p-4 rounded-[3rem] shadow-2xl border border-slate-100">
            <div className="bg-slate-50 rounded-[2.5rem] p-8 space-y-4">
              <div className="flex items-center gap-3 text-blue-600"><Filter size={20}/> <span className="text-xs uppercase tracking-widest">Filtres Actifs par défaut</span></div>
              <div className="flex items-center gap-3 text-emerald-600"><Edit3 size={20}/> <span className="text-xs uppercase tracking-widest">Édition Complète des Champs</span></div>
              <div className="flex items-center gap-3 text-red-600"><FileText size={20}/> <span className="text-xs uppercase tracking-widest">Édition PDF Automatisée</span></div>
            </div>
          </div>
        </section>

        {/* Rubrique 3: Analyse TDC */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="order-2 lg:order-1 bg-slate-900 p-10 rounded-[3rem] shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-10 text-white"><BarChart4 size={120} /></div>
            <div className="space-y-4 relative z-10">
              <div className="w-12 h-1.5 bg-indigo-500 rounded-full"></div>
              <h4 className="text-white text-xl uppercase italic">Exports Disponibles</h4>
              <ul className="space-y-3">
                <li className="flex items-center gap-3 text-slate-400 text-sm"><ClipboardCheck size={16} className="text-emerald-400"/> Consolidation par DRANEF</li>
                <li className="flex items-center gap-3 text-slate-400 text-sm"><ClipboardCheck size={16} className="text-emerald-400"/> Analyse par Essence et Province</li>
                <li className="flex items-center gap-3 text-slate-400 text-sm"><ClipboardCheck size={16} className="text-emerald-400"/> Export Excel (.xlsx) pour Reporting</li>
              </ul>
            </div>
          </div>
          <div className="order-1 lg:order-2 space-y-6">
            <div className="flex items-center gap-4">
              <div className="p-4 bg-indigo-600 text-white rounded-3xl shadow-xl shadow-indigo-100">
                <Grid3X3 size={32} />
              </div>
              <h3 className="text-3xl font-black text-slate-900 uppercase italic font-poppins">3. Analyse TDC (Pivot)</h3>
            </div>
            <div className="space-y-4 text-slate-500 text-lg leading-relaxed">
              <p>
                L'outil d'analyse <strong>Tableau de Bord Croisé (TDC)</strong> est destiné aux décideurs régionaux et centraux. Il permet de transformer les données brutes en indicateurs stratégiques par un système de regroupement dynamique.
              </p>
              <p>
                Vous pouvez configurer la structure du tableau en sélectionnant les dimensions souhaitées (Région, puis Province, puis Essence, etc.). Le système calcule automatiquement les sommes de <strong>Nombre Ajusté</strong>, <strong>Nombre Réel</strong> et <strong>Superficie</strong> pour chaque niveau de regroupement, offrant une vision claire des taux de réalisation.
              </p>
            </div>
          </div>
        </section>

        {/* Rubrique 4: Suivi Marchés FP */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="p-4 bg-emerald-600 text-white rounded-3xl shadow-xl shadow-emerald-100">
                <ShoppingBag size={32} />
              </div>
              <h3 className="text-3xl font-black text-slate-900 uppercase italic font-poppins">4. Suivi des Marchés FP</h3>
            </div>
            <div className="space-y-4 text-slate-500 text-lg leading-relaxed">
              <p>
                Cette rubrique assure la <strong>traçabilité contractuelle</strong>. Elle confronte les volumes réceptionnés dans le cadre des marchés de fourniture de plants (FP) avec les enlèvements effectivement réalisés pour les chantiers de plantation.
              </p>
              <p>
                L'objectif est de garantir qu'aucun enlèvement ne dépasse la capacité réceptionnée du marché et d'identifier en temps réel les <strong>stocks disponibles</strong> (reliquats) par pépinière et par essence pour d'éventuelles réaffectations (péréquations).
              </p>
            </div>
          </div>
          <div className="bg-emerald-50 p-10 rounded-[3rem] border border-emerald-100 space-y-6">
            <div className="flex items-center gap-3 text-emerald-900 font-black uppercase text-xs tracking-widest"><Truck size={20}/> Logistique de Fourniture</div>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white p-6 rounded-2xl shadow-sm">
                <p className="text-[10px] text-slate-400 uppercase">Alerte Stock</p>
                <p className="text-lg font-black text-red-600">Automatique</p>
              </div>
              <div className="bg-white p-6 rounded-2xl shadow-sm">
                <p className="text-[10px] text-slate-400 uppercase">Conformité</p>
                <p className="text-lg font-black text-emerald-600">100%</p>
              </div>
            </div>
          </div>
        </section>

        {/* Rubrique 5: Pépinières */}
        <section className="bg-slate-50 p-12 rounded-[4rem] border border-slate-200">
          <div className="max-w-4xl mx-auto space-y-8">
            <div className="flex items-center gap-6">
              <div className="p-4 bg-amber-500 text-white rounded-3xl shadow-xl shadow-amber-100">
                <Warehouse size={32} />
              </div>
              <h3 className="text-3xl font-black text-slate-900 uppercase italic font-poppins">Gestion de l'État des Pépinières</h3>
            </div>
            <div className="space-y-6 text-slate-600 text-lg">
              <p>
                Dédiée au <strong>suivi physique des stocks</strong> en station (SSP), cette rubrique permet de visualiser le "remplissage" des pépinières. Elle indique pour chaque établissement la part des plants déjà évacués vers les chantiers et la part restant à livrer. 
              </p>
              <p>
                C'est l'outil indispensable pour les chefs de pépinières et les services provinciaux afin de coordonner les calendriers d'enlèvement et d'éviter l'encombrement des stations en fin de campagne de reboisement.
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* CTA Section */}
      <div className="bg-slate-900 p-16 rounded-[4rem] text-white flex flex-col md:flex-row items-center gap-12 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none">
          <TreePine size={400} />
        </div>
        <div className="flex-1 space-y-8 relative z-10">
          <div className="space-y-4">
            <h3 className="text-5xl font-black uppercase italic tracking-tighter leading-none font-poppins">Prêt pour la <br/><span className="text-emerald-400">Péréquation ?</span></h3>
            <p className="text-slate-400 font-bold text-xl leading-relaxed italic">
              Accédez maintenant à la base de données pour gérer vos affectations et éditer vos bons d'enlèvement officiels.
            </p>
          </div>
          <div className="flex flex-wrap gap-4">
             <button className="px-10 py-5 bg-emerald-600 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-emerald-500 transition-all flex items-center gap-3 shadow-2xl shadow-emerald-900/20">
               <Download size={20} /> Télécharger le manuel complet
             </button>
             <button className="px-10 py-5 bg-white text-slate-900 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-100 transition-all flex items-center gap-3 shadow-2xl shadow-black/20">
               <ArrowRight size={20} /> Accéder aux Enlèvements
             </button>
          </div>
        </div>
      </div>

      {/* Footer Signature */}
      <div className="text-center pt-10 border-t border-slate-100">
        <p className="text-[10px] text-slate-300 font-black uppercase tracking-[0.4em]">Royaume du Maroc • Agence Nationale des Eaux et Forêts • 2025</p>
      </div>
    </div>
  );
};

export default GuideUtilisation;

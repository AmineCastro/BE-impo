
export type ProgramGroup = 'regulier' | 'subvention' | 'all';
export type UserRole = 'CENTRAL' | 'REGIONAL';
export type BEStatus = 'NONE' | 'ATTENTE' | 'VALIDE' | 'REJETE' | 'GENERE';

export interface User {
  username: string;
  displayName: string;
  role: UserRole;
  region?: string;
}

export interface AllocationRecord {
  id: string;
  type: string;
  programme: string;
  perimetre: string;
  essenceModifiee: string;
  supConcernee: number; 
  draenf: string;
  dpanef: string;
  marchePlantation: string; 
  etatFinale: string; 
  marcheFP: string;
  pepiniereSSP: string;
  pepiniereEnlevementReel: string; 
  nombreAjuste: number;
  nombrePlantsReel: number; 
  pourcentageRealisation: number; 
  dateEnlevement: string; 
  emetteurBE: string; 
  observationDraenf: string; 
  programGroup: ProgramGroup;
  beStatus: BEStatus;
  beNumber: string;
  beSignedUrl?: string; // Nouvelle colonne pour le lien vers le PDF signé
}

export interface StockPrevisionnel {
  marcheFP: string;
  pepiniere: string;
  essence: string;
  quantiteInitiale: number;
  reception1: number;
  reception2: number;
}

export type ViewType = 'guide' | 'table' | 'pivot' | 'marche_fp' | 'pepinieres' | 'sorties_tiers' | 'validations';

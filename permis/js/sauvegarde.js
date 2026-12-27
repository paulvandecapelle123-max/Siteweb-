// Lecture et écriture de la progression sur l'appareil (localStorage).
import { etatVide, normaliser } from './logique.js';
const CLE = 'permis-b-wallonie';
export let disponible = true;
export let recupere = false; // vrai si une ancienne sauvegarde illisible a été mise de côté

export function charger() {
  let brut = null;
  try { brut = localStorage.getItem(CLE); } catch { disponible = false; return etatVide(); }
  if (!brut) return etatVide();
  try { return normaliser(JSON.parse(brut)); }
  catch { recupere = true; try { localStorage.setItem(CLE + '-illisible', brut); } catch { /* plein */ } return etatVide(); }
}
export function sauver(etat) {
  try { localStorage.setItem(CLE, JSON.stringify(etat)); disponible = true; } catch { disponible = false; }
  return disponible;
}
export const exporter = (etat) => JSON.stringify(etat);
export const importer = (texte) => { let x; try { x = JSON.parse(texte); } catch { throw new Error("Ce texte n'est pas une sauvegarde valide."); } return normaliser(x); };

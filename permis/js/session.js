// Déroulement d'une série de questions : ordre, chrono, réponses. Sans affichage, donc testable.
import { melanger, calculerScore } from './logique.js';

export class Session {
  /** options : mode, immediat (correction tout de suite), parQuestion (s), global (s) */
  constructor(questions, options = {}, maintenant = Date.now, hasard = Math.random) {
    Object.assign(this, { mode: '', immediat: false, parQuestion: 0, global: 0 }, options);
    this.questions = questions; this.maintenant = maintenant; this.i = 0; this.finie = false;
    // L'ordre des propositions change à chaque fois : on n'apprend pas la position.
    this.ordres = questions.map((q) => melanger(q.propositions.map((_, k) => k), hasard));
    this.reponses = questions.map(() => null); this.validees = questions.map(() => false);
    if (this.global) this.finGlobale = maintenant() + this.global * 1000;
    this.#armer();
  }
  #armer() { this.finQuestion = this.parQuestion ? this.maintenant() + this.parQuestion * 1000 : 0; }
  get question() { return this.questions[this.i]; }
  get validee() { return this.validees[this.i]; }
  /** Secondes restantes (jamais négatif), ou null sans chrono. */
  get reste() { const f = this.finQuestion || this.finGlobale; return f ? Math.max(0, Math.ceil((f - this.maintenant()) / 1000)) : null; }
  choisir(k) { if (this.finie || this.validee) return; this.reponses[this.i] = k; }
  valider() { if (!this.finie) this.validees[this.i] = true; return this.estJuste(this.i); }
  suivante() {
    if (this.finie) return;
    this.validees[this.i] = true;
    if (this.i + 1 >= this.questions.length) this.finie = true; else { this.i++; this.#armer(); }
  }
  /** À appeler régulièrement. Renvoie true si le temps écoulé a fait changer l'état. */
  tic() {
    if (this.finie) return false;
    if (this.finGlobale && this.maintenant() >= this.finGlobale) { this.validees[this.i] = true; this.finie = true; return true; }
    if (this.finQuestion && this.maintenant() >= this.finQuestion) { this.suivante(); return true; }
    return false;
  }
  estJuste(i) { return this.reponses[i] === this.questions[i].bonne; }
  get resultat() { return calculerScore(this.questions.map((q, i) => ({ grave: q.grave, juste: this.estJuste(i), repondu: this.reponses[i] !== null }))); }
}

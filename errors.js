/* Erreur métier : porte un code HTTP. */
export class RuleError extends Error {
  constructor(message, status = 422) {
    super(message);
    this.status = status;
  }
}

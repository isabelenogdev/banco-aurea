import { useState } from "react";
import { reviewRequest } from "../services/creditService";

export default function ReviewForm({ request, onDone, onCancel }) {
  const [decision, setDecision] = useState("approved");
  const [amount, setAmount] = useState(String(request.requested_amount));
  const [rate, setRate] = useState("2.5");
  const [installments, setInstallments] = useState(String(request.installments));
  const [justification, setJustification] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    if (justification.trim().length < 5) return setError("Informe uma justificativa com pelo menos 5 caracteres.");
    if (decision === "approved" && (Number(amount) <= 0 || Number(amount) > Number(request.requested_amount))) return setError("O valor aprovado não pode superar o solicitado.");
    setBusy(true);
    setError("");
    try {
      await reviewRequest({
        id: request.id, decision, justification,
        approved_amount: amount, monthly_interest: rate, installments
      });
      onDone();
    } catch (e) {
      setError(e.message || "Falha ao registrar análise.");
    } finally {
      setBusy(false);
    }
  }

  return <form onSubmit={submit} className="form-stack">
    <div className="alert alert-info">Solicitação de {Number(request.requested_amount).toLocaleString("pt-BR", {style:"currency",currency:"BRL"})} em nome de {request.profiles?.full_name || "Cliente"}.</div>
    <label>Decisão<select value={decision} onChange={e => setDecision(e.target.value)}>
      <option value="approved">Aprovar</option><option value="rejected">Reprovar</option>
    </select></label>
    {decision === "approved" && <div className="form-grid">
      <label>Valor aprovado (R$)<input type="number" min="0.01" max={request.requested_amount} step="0.01" value={amount} onChange={e => setAmount(e.target.value)} required /></label>
      <label>Juros mensais (%)<input type="number" min="0" max="100" step="0.01" value={rate} onChange={e => setRate(e.target.value)} required /></label>
      <label>Parcelas<input type="number" min="1" max="120" value={installments} onChange={e => setInstallments(e.target.value)} required /></label>
    </div>}
    <label>Justificativa da decisão<textarea rows="4" value={justification} onChange={e => setJustification(e.target.value)} maxLength="1000" required placeholder="Registre os fundamentos da decisão." /></label>
    {error && <div className="alert alert-error">{error}</div>}
    <div className="form-actions">
      <button type="button" className="button button-light" onClick={onCancel}>Cancelar</button>
      <button className="button button-primary" disabled={busy}>{busy ? "Registrando..." : "Registrar decisão"}</button>
    </div>
  </form>;
}

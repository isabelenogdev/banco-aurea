import { useEffect, useState } from "react";
import { getProducts, saveRequest } from "../services/creditService";

const initial = {
  requested_amount: "",
  installments: "12",
  monthly_income: "",
  employment_type: "CLT",
  purpose: ""
};

export default function RequestForm({ userId, existing, onSaved, onCancel }) {
  const [form, setForm] = useState(initial);
  const [productId, setProductId] = useState("");
  const [products, setProducts] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getProducts().then(items => {
      setProducts(items);
      if (items[0]) setProductId(items[0].id);
    }).catch(e => setError(e.message));
  }, []);

  useEffect(() => {
    if (existing) {
      setForm({
        requested_amount: String(existing.requested_amount),
        installments: String(existing.installments),
        monthly_income: String(existing.monthly_income),
        employment_type: existing.employment_type,
        purpose: existing.purpose
      });
      setProductId(existing.product_id);
    }
  }, [existing]);

  const change = e => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError("");
    const amount = Number(form.requested_amount);
    const income = Number(form.monthly_income);
    const installments = Number(form.installments);
    if (!productId || !form.purpose.trim() || !form.employment_type) return setError("Preencha todos os campos.");
    if (!Number.isFinite(amount) || amount < 500 || amount > 20000) return setError("O valor deve estar entre R$ 500 e R$ 20.000.");
    if (!Number.isFinite(income) || income <= 0) return setError("Informe uma renda mensal válida.");
    if (!Number.isInteger(installments) || installments < 3 || installments > 36) return setError("Escolha de 3 a 36 parcelas.");
    setBusy(true);
    try {
      const payload = {
        user_id: userId,
        product_id: productId,
        requested_amount: amount,
        installments,
        monthly_income: income,
        employment_type: form.employment_type,
        purpose: form.purpose.trim(),
        status: "pending"
      };
      await saveRequest(payload, existing?.id);
      onSaved();
    } catch (e) {
      setError(e.message || "Não foi possível salvar a solicitação.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="form-stack">
      {error && <div className="alert alert-error">{error}</div>}
      <label>Modalidade<select value={productId} onChange={e => setProductId(e.target.value)} required>
        {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select></label>
      <div className="form-grid">
        <label>Valor solicitado (R$)<input name="requested_amount" type="number" min="500" max="20000" step="0.01" value={form.requested_amount} onChange={change} placeholder="Ex.: 5000" required /></label>
        <label>Quantidade de parcelas<select name="installments" value={form.installments} onChange={change}>
          {[3,6,9,12,18,24,30,36].map(n => <option key={n} value={n}>{n} vezes</option>)}
        </select></label>
        <label>Renda mensal (R$)<input name="monthly_income" type="number" min="1" step="0.01" value={form.monthly_income} onChange={change} placeholder="Ex.: 3500" required /></label>
        <label>Vínculo profissional<select name="employment_type" value={form.employment_type} onChange={change}>
          {["CLT", "Autônomo", "Servidor público", "Empresário", "Aposentado", "Outro"].map(x => <option key={x}>{x}</option>)}
        </select></label>
      </div>
      <label>Finalidade do empréstimo<textarea name="purpose" rows="3" maxLength="500" value={form.purpose} onChange={change} placeholder="Conte brevemente para que pretende utilizar o crédito." required /></label>
      <div className="form-actions">
        <button type="button" className="button button-light" onClick={onCancel}>Cancelar</button>
        <button className="button button-primary" disabled={busy}>{busy ? "Salvando..." : existing ? "Salvar alterações" : "Enviar solicitação"}</button>
      </div>
    </form>
  );
}

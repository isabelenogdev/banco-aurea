import { useEffect, useState, useCallback } from "react";
import { supabase } from "../lib/supabase";
import { getClientRequests, deleteRequest } from "../services/creditService";
import Brand from "../components/Brand";
import StatusBadge from "../components/StatusBadge";
import Modal from "../components/Modal";
import RequestForm from "../components/RequestForm";
import { Plus, LogOut, Wallet, FileText, Clock3, Trash2, Pencil, RefreshCw, ChevronRight } from "lucide-react";

const money = n => Number(n || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const date = s => new Date(s).toLocaleDateString("pt-BR");

export default function ClientDashboard({ session, profile }) {
  const [requests, setRequests] = useState([]);
  const [modal, setModal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setRequests(await getClientRequests(session.user.id)); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [session.user.id]);

  useEffect(() => { load(); }, [load]);

  async function remove(item) {
    if (!window.confirm("Deseja realmente excluir esta solicitação pendente?")) return;
    try { await deleteRequest(item.id); setNotice("Solicitação excluída."); await load(); }
    catch (e) { setError(e.message); }
  }

  function saved() { setModal(null); setNotice("Solicitação salva com sucesso."); load(); }

  return <div className="app-shell">
    <header className="topbar"><Brand compact/><div className="topbar-right"><span className="welcome">Olá, {profile.full_name?.split(" ")[0] || "cliente"}</span><button className="button button-light button-small" onClick={() => supabase.auth.signOut()}><LogOut size={16}/> Sair</button></div></header>
    <main className="dashboard">
      <div className="page-heading"><div><span className="eyebrow">ÁREA DO CLIENTE</span><h1>Seu crédito, sob controle.</h1><p className="muted">Acompanhe suas solicitações e consulte as atualizações.</p></div><button className="button button-primary" onClick={() => setModal({ type: "new" })}><Plus size={18}/> Solicitar crédito</button></div>
      {notice && <div className="alert alert-success">{notice}<button onClick={() => setNotice("")}>×</button></div>}
      {error && <div className="alert alert-error">{error}</div>}
      <div className="stats-grid">
        <div className="stat-card"><span className="stat-icon"><FileText/></span><span className="stat-label">Solicitações</span><strong>{requests.length}</strong></div>
        <div className="stat-card"><span className="stat-icon"><Clock3/></span><span className="stat-label">Em andamento</span><strong>{requests.filter(r => ["pending","under_review"].includes(r.status)).length}</strong></div>
        <div className="stat-card"><span className="stat-icon"><Wallet/></span><span className="stat-label">Aprovadas</span><strong>{requests.filter(r => r.status === "approved").length}</strong></div>
      </div>
      <section className="panel">
        <div className="panel-heading"><div><h2>Minhas solicitações</h2><p className="muted">Histórico de pedidos de empréstimo pessoal.</p></div><button className="icon-button" onClick={load} title="Atualizar"><RefreshCw size={18}/></button></div>
        {loading ? <div className="empty-state">Carregando solicitações...</div> : requests.length === 0 ? <div className="empty-state"><FileText size={32}/><h3>Nenhuma solicitação por aqui</h3><p>Quando você solicitar crédito, poderá acompanhar tudo nesta área.</p><button className="button button-primary" onClick={() => setModal({type:"new"})}>Fazer primeira solicitação</button></div> :
          <div className="request-list">{requests.map(r => <article className="request-row" key={r.id}>
            <div className="request-main"><span className="request-symbol"><Wallet size={20}/></span><div><strong>{r.credit_products?.name || "Empréstimo pessoal"}</strong><small>{date(r.created_at)} · {r.installments} parcelas</small></div></div>
            <div className="request-value"><strong>{money(r.requested_amount)}</strong><small>Valor solicitado</small></div>
            <StatusBadge status={r.status}/>
            <div className="row-actions">
              {r.status === "pending" && <><button className="icon-button" title="Editar" onClick={() => setModal({type:"edit", item:r})}><Pencil size={17}/></button><button className="icon-button danger-icon" title="Excluir" onClick={() => remove(r)}><Trash2 size={17}/></button></>}
              {r.status === "approved" && <button className="icon-button" title="Ver contrato" onClick={() => setModal({type:"details", item:r})}><ChevronRight/></button>}
              {r.status === "rejected" && <button className="icon-button" title="Ver decisão" onClick={() => setModal({type:"details", item:r})}><ChevronRight/></button>}
            </div>
          </article>)}</div>}
      </section>
      <p className="disclaimer">O Banco Áurea é uma instituição fictícia criada para fins acadêmicos. As solicitações não representam ofertas reais de crédito.</p>
    </main>
    {modal?.type === "new" && <Modal title="Nova solicitação de crédito" onClose={() => setModal(null)}><RequestForm userId={session.user.id} onSaved={saved} onCancel={() => setModal(null)}/></Modal>}
    {modal?.type === "edit" && <Modal title="Editar solicitação" onClose={() => setModal(null)}><RequestForm userId={session.user.id} existing={modal.item} onSaved={saved} onCancel={() => setModal(null)}/></Modal>}
    {modal?.type === "details" && <Modal title={modal.item.status === "approved" ? "Detalhes do contrato" : "Detalhes da decisão"} onClose={() => setModal(null)}>
      {modal.item.credit_contracts?.[0] ? <div className="details-list"><p>Valor aprovado <strong>{money(modal.item.credit_contracts[0].principal)}</strong></p><p>Parcelas <strong>{modal.item.credit_contracts[0].installments}x de {money(modal.item.credit_contracts[0].installment_amount)}</strong></p><p>Total estimado <strong>{money(modal.item.credit_contracts[0].total_amount)}</strong></p><p>Juros mensais <strong>{modal.item.credit_contracts[0].monthly_interest}%</strong></p></div> : <p>{modal.item.credit_analysis?.[0]?.justification || "Não há justificativa registrada."}</p>}
    </Modal>}
  </div>;
}

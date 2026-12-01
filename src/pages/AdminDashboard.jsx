import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { getAllRequests, getAdminStats } from "../services/creditService";
import Brand from "../components/Brand";
import StatusBadge from "../components/StatusBadge";
import Modal from "../components/Modal";
import ReviewForm from "../components/ReviewForm";
import { LogOut, RefreshCw, Search, ClipboardList, CheckCircle2, XCircle, Banknote, Eye } from "lucide-react";

const money = n => Number(n || 0).toLocaleString("pt-BR", {style:"currency",currency:"BRL"});
const date = s => new Date(s).toLocaleDateString("pt-BR");
export default function AdminDashboard({ profile }) {
  const [requests, setRequests] = useState([]);
  const [stats, setStats] = useState({total:0,pending:0,approved:0,rejected:0,requested:0});
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [rows, summary] = await Promise.all([getAllRequests(), getAdminStats()]);
      setRequests(rows); setStats(summary);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const filtered = requests.filter(r => (filter === "all" || r.status === filter) &&
    `${r.profiles?.full_name || ""} ${r.profiles?.cpf || ""} ${r.id}`.toLowerCase().includes(search.toLowerCase()));

  function done() { setModal(null); setNotice("Análise registrada com sucesso."); load(); }

  return <div className="app-shell">
    <header className="topbar"><Brand compact/><div className="topbar-right"><span className="admin-label">PAINEL ADMINISTRATIVO</span><span className="welcome">{profile.full_name || "Administrador"}</span><button className="button button-light button-small" onClick={() => supabase.auth.signOut()}><LogOut size={16}/> Sair</button></div></header>
    <main className="dashboard">
      <div className="page-heading"><div><span className="eyebrow">GESTÃO DE CRÉDITO</span><h1>Painel administrativo</h1><p className="muted">Gerencie e analise as solicitações dos clientes.</p></div><button className="button button-light" onClick={load}><RefreshCw size={17}/> Atualizar dados</button></div>
      {notice && <div className="alert alert-success">{notice}<button onClick={() => setNotice("")}>×</button></div>}
      {error && <div className="alert alert-error">{error}</div>}
      <div className="stats-grid stats-four">
        <div className="stat-card"><span className="stat-icon"><ClipboardList/></span><span className="stat-label">Solicitações totais</span><strong>{stats.total}</strong></div>
        <div className="stat-card"><span className="stat-icon"><Banknote/></span><span className="stat-label">Valor solicitado</span><strong className="stat-money">{money(stats.requested)}</strong></div>
        <div className="stat-card"><span className="stat-icon"><CheckCircle2/></span><span className="stat-label">Aprovadas</span><strong>{stats.approved}</strong></div>
        <div className="stat-card"><span className="stat-icon"><XCircle/></span><span className="stat-label">Reprovadas</span><strong>{stats.rejected}</strong></div>
      </div>
      <section className="panel">
        <div className="panel-heading"><div><h2>Solicitações de crédito</h2><p className="muted">{stats.pending} aguardando análise ou em análise.</p></div></div>
        <div className="toolbar">
          <div className="search-box"><Search size={17}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar por cliente, CPF ou protocolo"/></div>
          <select value={filter} onChange={e => setFilter(e.target.value)} aria-label="Filtrar status">
            <option value="all">Todos os status</option><option value="pending">Pendentes</option><option value="under_review">Em análise</option><option value="approved">Aprovadas</option><option value="rejected">Reprovadas</option>
          </select>
        </div>
        {loading ? <div className="empty-state">Carregando...</div> : filtered.length === 0 ? <div className="empty-state">Nenhuma solicitação encontrada.</div> :
          <div className="table-wrap"><table><thead><tr><th>Cliente</th><th>Valor</th><th>Renda mensal</th><th>Data</th><th>Status</th><th>Ação</th></tr></thead><tbody>
            {filtered.map(r => <tr key={r.id}><td><strong>{r.profiles?.full_name || "Cliente"}</strong><small className="table-sub">{r.profiles?.cpf || "CPF não informado"}</small></td><td>{money(r.requested_amount)}</td><td>{money(r.monthly_income)}</td><td>{date(r.created_at)}</td><td><StatusBadge status={r.status}/></td><td>
              {["pending","under_review"].includes(r.status) ? <button className="button button-primary button-small" onClick={() => setModal(r)}>Analisar</button> : <button className="icon-button" title="Ver detalhes" onClick={() => setModal({...r, readOnly:true})}><Eye size={17}/></button>}
            </td></tr>)}
          </tbody></table></div>}
      </section>
      <p className="disclaimer">Dados apresentados exclusivamente para demonstração acadêmica. A decisão registrada não representa análise financeira real.</p>
    </main>
    {modal && !modal.readOnly && <Modal title="Analisar solicitação" onClose={() => setModal(null)}><ReviewForm request={modal} onDone={done} onCancel={() => setModal(null)}/></Modal>}
    {modal?.readOnly && <Modal title="Registro da solicitação" onClose={() => setModal(null)}>
      <div className="details-list"><p>Cliente <strong>{modal.profiles?.full_name}</strong></p><p>CPF <strong>{modal.profiles?.cpf}</strong></p><p>Valor solicitado <strong>{money(modal.requested_amount)}</strong></p><p>Renda mensal <strong>{money(modal.monthly_income)}</strong></p><p>Finalidade <strong>{modal.purpose}</strong></p><p>Status <StatusBadge status={modal.status}/></p><p>Justificativa <strong>{modal.credit_analysis?.[0]?.justification || "—"}</strong></p></div>
    </Modal>}
  </div>;
}

const labels = {
  pending: "Pendente",
  under_review: "Em análise",
  approved: "Aprovado",
  rejected: "Reprovado"
};
export default function StatusBadge({ status }) {
  return <span className={`status status-${status}`}>{labels[status] || status}</span>;
}

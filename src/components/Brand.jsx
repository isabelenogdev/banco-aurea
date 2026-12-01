import { Landmark } from "lucide-react";

export default function Brand({ compact = false }) {
  return (
    <div className={`brand ${compact ? "brand-compact" : ""}`}>
      <span className="brand-mark"><Landmark size={22} /></span>
      <span><strong>ÁUREA</strong><small>BANCO DIGITAL</small></span>
    </div>
  );
}

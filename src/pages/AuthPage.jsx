import { useState } from "react";
import { supabase } from "../lib/supabase";
import Brand from "../components/Brand";
import { ArrowRight, LockKeyhole, Mail, UserRound } from "lucide-react";

export default function AuthPage() {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ full_name: "", cpf: "", phone: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const change = e => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      if (mode === "signup") {
        const cpf = form.cpf.replace(/\D/g, "");
        if (form.full_name.trim().length < 3) throw new Error("Informe seu nome completo.");
        if (cpf.length !== 11) throw new Error("O CPF deve conter 11 números.");
        if (form.password.length < 6) throw new Error("A senha deve ter pelo menos 6 caracteres.");
        const { data, error } = await supabase.auth.signUp({
          email: form.email, password: form.password,
          options: { data: { full_name: form.full_name.trim(), cpf, phone: form.phone.trim() } }
        });
        if (error) throw error;
        setMessage(data.session ? "Cadastro realizado. Você já pode acessar sua conta." : "Cadastro realizado. Verifique seu e-mail para confirmar a conta antes de entrar.");
        setMode("login");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: form.email, password: form.password });
        if (error) throw error;
      }
    } catch (e) { setError(e.message || "Não foi possível concluir a operação."); }
    finally { setBusy(false); }
  }

  return <main className="auth-layout">
    <section className="auth-aside">
      <Brand />
      <div className="auth-pitch">
        <span className="eyebrow">BANCO ÁUREA · CRÉDITO PESSOAL</span>
        <h1>Seus planos merecem um novo começo.</h1>
        <p>Uma experiência simples para solicitar e acompanhar seu crédito em um só lugar.</p>
        <div className="pitch-note"><LockKeyhole size={18}/> Seus dados são protegidos por autenticação e políticas de acesso.</div>
      </div>
      <small className="aside-footer">Plataforma demonstrativa para fins acadêmicos.</small>
    </section>
    <section className="auth-main">
      <div className="auth-card">
        <div className="mobile-brand"><Brand /></div>
        <span className="eyebrow">{mode === "login" ? "BEM-VINDO DE VOLTA" : "ABRA SUA CONTA"}</span>
        <h2>{mode === "login" ? "Acesse sua conta" : "Crie seu cadastro"}</h2>
        <p className="muted">{mode === "login" ? "Entre para acompanhar suas solicitações." : "Preencha os dados para começar."}</p>
        {message && <div className="alert alert-success">{message}</div>}
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={submit} className="form-stack">
          {mode === "signup" && <>
            <label>Nome completo<input name="full_name" value={form.full_name} onChange={change} placeholder="Seu nome" autoComplete="name" required /></label>
            <div className="form-grid">
              <label>CPF<input name="cpf" value={form.cpf} onChange={change} placeholder="Somente números" inputMode="numeric" maxLength="14" required /></label>
              <label>Telefone<input name="phone" value={form.phone} onChange={change} placeholder="(00) 00000-0000" /></label>
            </div>
          </>}
          <label><span className="label-icon"><Mail size={15}/> E-mail</span><input name="email" type="email" value={form.email} onChange={change} placeholder="voce@email.com" autoComplete="email" required /></label>
          <label><span className="label-icon"><LockKeyhole size={15}/> Senha</span><input name="password" type="password" value={form.password} onChange={change} placeholder="Mínimo de 6 caracteres" autoComplete={mode === "login" ? "current-password" : "new-password"} required /></label>
          <button className="button button-primary button-full" disabled={busy}>{busy ? "Aguarde..." : mode === "login" ? "Entrar" : "Criar conta"} <ArrowRight size={17}/></button>
        </form>
        <p className="auth-switch">{mode === "login" ? "Ainda não tem uma conta?" : "Já possui cadastro?"} <button onClick={() => {setMode(mode === "login" ? "signup" : "login"); setError(""); setMessage("");}}>{mode === "login" ? "Cadastre-se" : "Fazer login"}</button></p>
      </div>
    </section>
  </main>;
}

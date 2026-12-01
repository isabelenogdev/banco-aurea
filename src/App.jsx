import { useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { supabase, supabaseConfigured } from "./lib/supabase";
import AuthPage from "./pages/AuthPage";
import ClientDashboard from "./pages/ClientDashboard";
import AdminDashboard from "./pages/AdminDashboard";

function SetupMessage() {
  return <main className="setup-screen"><div className="setup-card"><h1>Banco Áurea</h1><h2>Configure a conexão com o Supabase</h2><p>Crie o arquivo <code>.env.local</code> na raiz do projeto e informe:</p><pre>VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co{"\n"}VITE_SUPABASE_ANON_KEY=SUA_CHAVE_ANON_PUBLICA</pre><p>Depois reinicie o servidor de desenvolvimento.</p></div></main>;
}

function Loading() { return <div className="loading-screen"><div className="loader"/><p>Carregando Banco Áurea...</p></div>; }

export default function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState("");

  useEffect(() => {
    if (!supabaseConfigured) { setLoading(false); return; }
    let alive = true;
    supabase.auth.getSession().then(({ data }) => {
      if (alive) setSession(data.session);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setProfile(null);
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    let alive = true;
    async function loadProfile() {
      if (!session?.user) { setProfile(null); setLoading(false); return; }
      setLoading(true); setProfileError("");
      const { data, error } = await supabase.from("profiles")
        .select("id, full_name, role").eq("id", session.user.id).single();
      if (!alive) return;
      if (error) setProfileError(error.message);
      else setProfile(data);
      setLoading(false);
    }
    loadProfile();
    return () => { alive = false; };
  }, [session]);

  if (!supabaseConfigured) return <SetupMessage/>;
  if (loading) return <Loading/>;
  if (!session) return <AuthPage/>;
  if (profileError || !profile) return <main className="setup-screen"><div className="setup-card"><h2>Não foi possível carregar seu perfil</h2><p>{profileError || "Perfil não encontrado."}</p><p>Confira se o script SQL foi executado no Supabase e tente novamente.</p><button className="button button-primary" onClick={() => supabase.auth.signOut()}>Sair e tentar novamente</button></div></main>;

  return <Routes>
    <Route path="/" element={profile.role === "admin" ? <AdminDashboard profile={profile}/> : <ClientDashboard session={session} profile={profile}/>}/>
    <Route path="*" element={<Navigate to="/" replace/>}/>
  </Routes>;
}

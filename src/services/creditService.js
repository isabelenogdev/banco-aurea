import { supabase } from "../lib/supabase";

export async function getProfile(userId) {
  const { data, error } = await supabase.from("profiles")
    .select("id, full_name, cpf, phone, role").eq("id", userId).single();
  if (error) throw error;
  return data;
}

export async function getProducts() {
  const { data, error } = await supabase.from("credit_products")
    .select("*").eq("active", true).order("name");
  if (error) throw error;
  return data || [];
}

export async function getClientRequests(userId) {
  const { data, error } = await supabase.from("credit_requests")
    .select("*, credit_products(name), credit_analysis(*), credit_contracts(*)")
    .eq("user_id", userId).order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function getAllRequests() {
  const { data, error } = await supabase.from("credit_requests")
    .select("*, profiles!credit_requests_user_id_fkey(full_name, cpf, phone), credit_products(name), credit_analysis(*), credit_contracts(*)")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function saveRequest(payload, id) {
  if (id) {
    const { data, error } = await supabase.from("credit_requests")
      .update(payload).eq("id", id).select().single();
    if (error) throw error;
    return data;
  }
  const { data, error } = await supabase.from("credit_requests")
    .insert(payload).select().single();
  if (error) throw error;
  return data;
}

export async function deleteRequest(id) {
  const { error } = await supabase.from("credit_requests").delete().eq("id", id);
  if (error) throw error;
}

export async function reviewRequest(values) {
  const { error } = await supabase.rpc("review_credit_request", {
    p_request_id: values.id,
    p_decision: values.decision,
    p_justification: values.justification,
    p_approved_amount: values.decision === "approved" ? Number(values.approved_amount) : null,
    p_monthly_interest: values.decision === "approved" ? Number(values.monthly_interest) : null,
    p_installments: values.decision === "approved" ? Number(values.installments) : null
  });
  if (error) throw error;
}

export async function getAdminStats() {
  const { data, error } = await supabase.from("credit_requests").select("status, requested_amount");
  if (error) throw error;
  const rows = data || [];
  return {
    total: rows.length,
    pending: rows.filter(x => x.status === "pending" || x.status === "under_review").length,
    approved: rows.filter(x => x.status === "approved").length,
    rejected: rows.filter(x => x.status === "rejected").length,
    requested: rows.reduce((sum, x) => sum + Number(x.requested_amount), 0)
  };
}

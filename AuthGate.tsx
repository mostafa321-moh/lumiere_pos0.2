"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

export type UserRole = "owner" | "manager" | "cashier";

export interface StaffProfile {
  id: string;
  full_name: string;
  role: UserRole;
  branch_name: string | null;
  is_active: boolean;
}

export function AuthGate({
  children,
}: {
  children: (profile: StaffProfile, onSignOut: () => Promise<void>) => React.ReactNode;
}) {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<StaffProfile | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function loadUserProfile(userId: string) {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name, branch_name, is_active, roles(name)")
      .eq("id", userId)
      .single();

    if (error || !data || !data.is_active) {
      setProfile(null);
      return;
    }

    const roleObj = Array.isArray(data.roles) ? data.roles[0] : data.roles;
    const roleName = (roleObj?.name as UserRole) || "cashier";

    setProfile({
      id: data.id,
      full_name: data.full_name,
      role: roleName,
      branch_name: data.branch_name,
      is_active: data.is_active,
    });
  }

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      if (data.session?.user) {
        await loadUserProfile(data.session.user.id);
      }
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!mounted) return;
      if (session?.user) {
        await loadUserProfile(session.user.id);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error || !data.user) {
      setErrorMsg("تعذر تسجيل الدخول. تأكد من البريد الإلكتروني وكلمة المرور.");
      setSubmitting(false);
      return;
    }

    await loadUserProfile(data.user.id);
    setSubmitting(false);
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    setProfile(null);
  }

  if (loading) {
    return (
      <div dir="rtl" className="min-h-screen bg-[#FBF9F5] text-[#1F1B18] flex items-center justify-center p-6">
        <div className="bg-white border border-[#E8E1D5] rounded-2xl px-8 py-6 text-center shadow-sm">
          <p className="text-lg font-semibold">جاري تحميل نظام Lumiere Care POS...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div dir="rtl" className="min-h-screen bg-[#FBF9F5] text-[#1F1B18] flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md bg-white border border-[#E8E1D5] rounded-3xl p-7 shadow-sm space-y-5"
        >
          <div className="text-center space-y-1">
            <h1 className="text-2xl font-bold tracking-tight">Lumiere Care POS</h1>
            <p className="text-sm text-[#6E655F]">Your Beauty, Our Care — تسجيل دخول الموظفين والمالك</p>
          </div>

          {errorMsg && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl p-3">
              {errorMsg}
            </div>
          )}

          <div className="space-y-2">
            <label className="block text-sm font-medium">البريد الإلكتروني</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full h-12 px-4 rounded-xl border border-[#DDD4C7] bg-[#FBF9F5] focus:outline-none focus:border-[#8C6D46]"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium">كلمة المرور</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full h-12 px-4 rounded-xl border border-[#DDD4C7] bg-[#FBF9F5] focus:outline-none focus:border-[#8C6D46]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 rounded-xl bg-[#1F1B18] text-[#FBF9F5] font-semibold text-base hover:opacity-95 disabled:opacity-50"
          >
            {submitting ? "جاري الدخول..." : "تسجيل الدخول"}
          </button>
        </form>
      </div>
    );
  }

  return <>{children(profile, handleSignOut)}</>;
}

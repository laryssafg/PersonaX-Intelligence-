import React, { createContext, useContext, useState, useEffect } from "react";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { User, UserRole } from "../types";

interface Company {
  id: string;
  name: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isSupabaseConfigured: boolean;
  companies: Company[];
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  registerCompanyUser: (
    name: string, 
    email: string, 
    role: UserRole, 
    companyId: string,
    password?: string,
    phone?: string
  ) => Promise<{ success: boolean; error?: string }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Safe Supabase Config Detection
const supabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL;
const supabaseAnonKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY;
const isSupabaseConfigured = !!(
  supabaseUrl && 
  supabaseAnonKey && 
  supabaseUrl !== "YOUR_SUPABASE_URL" && 
  supabaseAnonKey !== "YOUR_SUPABASE_ANON_KEY" &&
  supabaseUrl.trim() !== "" &&
  supabaseAnonKey.trim() !== ""
);

export const supabase: SupabaseClient | null = isSupabaseConfigured 
  ? createClient(supabaseUrl, supabaseAnonKey) 
  : null;

// Initial seed companies for local simulation
const initialCompanies: Company[] = [
  { id: "company_001", name: "Renner" },
  { id: "company_002", name: "Torcida Prime" }
];

// Initial seed users for local simulation
const seedUsers = [
  {
    id: "user_001",
    name: "Laryssa Ferreira",
    email: "laryssaferreira@personax.com",
    password: "19122002",
    role: "super_admin" as UserRole,
    company_id: null
  },
  {
    id: "user_002",
    name: "Renner Admin",
    email: "admin@renner.com",
    password: "12345678",
    role: "manager" as UserRole,
    company_id: "company_001"
  },
  {
    id: "user_003",
    name: "Renner Marketing",
    email: "marketing@renner.com",
    password: "12345678",
    role: "marketing" as UserRole,
    company_id: "company_001"
  },
  {
    id: "user_004",
    name: "Torcida Prime Admin",
    email: "admin@torcidaprime.com",
    password: "12345678",
    role: "manager" as UserRole,
    company_id: "company_002"
  },
  {
    id: "user_005",
    name: "Torcida Prime Marketing",
    email: "marketing@torcidaprime.com",
    password: "12345678",
    role: "marketing" as UserRole,
    company_id: "company_002"
  }
];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [companies, setCompanies] = useState<Company[]>(initialCompanies);
  const [localUsers, setLocalUsers] = useState<typeof seedUsers>(seedUsers);

  // Load companies & local simulation data on startup
  useEffect(() => {
    const savedCompanies = localStorage.getItem("px_companies");
    if (savedCompanies) {
      setCompanies(JSON.parse(savedCompanies));
    } else {
      localStorage.setItem("px_companies", JSON.stringify(initialCompanies));
    }

    const savedLocalUsers = localStorage.getItem("px_local_users");
    if (savedLocalUsers) {
      setLocalUsers(JSON.parse(savedLocalUsers));
    } else {
      localStorage.setItem("px_local_users", JSON.stringify(seedUsers));
    }
  }, []);

  useEffect(() => {
    const initializeAuth = async () => {
      if (isSupabaseConfigured && supabase) {
        try {
          // 1. Get current session from Supabase
          const { data: { session }, error: sessionErr } = await supabase.auth.getSession();
          if (sessionErr) throw sessionErr;

          if (session?.user) {
            // 2. Fetch role and company metadata from public.users table
            const { data: profile, error: profileErr } = await supabase
              .from("users")
              .select("role, company_id, name, email")
              .eq("id", session.user.id)
              .single();

            if (profile) {
              setUser({
                id: session.user.id,
                name: profile.name,
                email: profile.email,
                role: profile.role as UserRole,
                company_id: profile.company_id
              });
            } else {
              // Fallback metadata if profile row isn't found
              setUser({
                id: session.user.id,
                name: session.user.user_metadata?.name || session.user.email || "",
                email: session.user.email || "",
                role: (session.user.user_metadata?.role || "manager") as UserRole,
                company_id: session.user.user_metadata?.company_id || null
              });
            }
          }
        } catch (err) {
          console.error("Error retrieving Supabase session:", err);
        } finally {
          setLoading(false);
        }

        // Listen for Auth changes in Supabase
        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
          if (session?.user) {
            try {
              const { data: profile } = await supabase
                .from("users")
                .select("role, company_id, name, email")
                .eq("id", session.user.id)
                .single();

              if (profile) {
                setUser({
                  id: session.user.id,
                  name: profile.name,
                  email: profile.email,
                  role: profile.role as UserRole,
                  company_id: profile.company_id
                });
              } else {
                setUser({
                  id: session.user.id,
                  name: session.user.user_metadata?.name || session.user.email || "",
                  email: session.user.email || "",
                  role: (session.user.user_metadata?.role || "manager") as UserRole,
                  company_id: session.user.user_metadata?.company_id || null
                });
              }
            } catch (err) {
              console.error("Error on auth state change:", err);
            }
          } else {
            setUser(null);
          }
          setLoading(false);
        });

        return () => {
          subscription.unsubscribe();
        };
      } else {
        // Local Simulation mode: retrieve session from localStorage
        const storedSession = localStorage.getItem("px_session");
        if (storedSession) {
          try {
            setUser(JSON.parse(storedSession));
          } catch (e) {
            localStorage.removeItem("px_session");
          }
        }
        setLoading(false);
      }
    };

    initializeAuth();
  }, []);

  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        // Real Supabase login
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password
        });
        if (error) {
          return { success: false, error: error.message };
        }

        if (data.user) {
          // Fetch the user's role and company profiles
          const { data: profile } = await supabase
            .from("users")
            .select("role, company_id, name, email")
            .eq("id", data.user.id)
            .single();

          if (profile) {
            const loggedInUser: User = {
              id: data.user.id,
              name: profile.name,
              email: profile.email,
              role: profile.role as UserRole,
              company_id: profile.company_id
            };
            setUser(loggedInUser);
            return { success: true };
          } else {
            const loggedInUser: User = {
              id: data.user.id,
              name: data.user.user_metadata?.name || data.user.email || "",
              email: data.user.email || "",
              role: (data.user.user_metadata?.role || "manager") as UserRole,
              company_id: data.user.user_metadata?.company_id || null
            };
            setUser(loggedInUser);
            return { success: true };
          }
        }
        return { success: false, error: "Falha ao recuperar informações do usuário." };
      } else {
        // Local Simulation login
        const match = localUsers.find(
          u => u.email.toLowerCase() === email.toLowerCase() && u.password === password
        );
        if (match) {
          const loggedInUser: User = {
            id: match.id,
            name: match.name,
            email: match.email,
            role: match.role,
            company_id: match.company_id
          };
          setUser(loggedInUser);
          localStorage.setItem("px_session", JSON.stringify(loggedInUser));
          return { success: true };
        } else {
          return { success: false, error: "Email ou senha incorretos no sistema PersonaX." };
        }
      }
    } catch (err: any) {
      return { success: false, error: err.message || "Erro de login desconhecido." };
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    localStorage.removeItem("px_session");
    setLoading(false);
  };

  // Add a new user dynamically in local simulator (to test role-based management)
  const registerCompanyUser = async (
    name: string, 
    email: string, 
    role: UserRole, 
    companyId: string,
    password?: string,
    phone?: string
  ): Promise<{ success: boolean; error?: string }> => {
    if (isSupabaseConfigured && supabase) {
      // Real Supabase User registration via public user table trigger or auth sign up
      // Note: Full signup requires signup with company metadata
      try {
        const { error } = await supabase.auth.signUp({
          email,
          password: password || "password123",
          options: {
            data: {
              name,
              role,
              company_id: companyId,
              phone: phone || ""
            }
          }
        });
        if (error) return { success: false, error: error.message };
        return { success: true };
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    } else {
      // Local Simulation registration
      const emailExists = localUsers.some(u => u.email.toLowerCase() === email.toLowerCase());
      if (emailExists) {
        return { success: false, error: "Este email já está cadastrado." };
      }

      const newUser = {
        id: `user_${Date.now()}`,
        name,
        email,
        phone: phone || "",
        password: password || "password123",
        role,
        company_id: companyId === "null" || !companyId ? null : companyId
      };

      const updatedUsers = [...localUsers, newUser];
      setLocalUsers(updatedUsers);
      localStorage.setItem("px_local_users", JSON.stringify(updatedUsers));
      return { success: true };
    }
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      loading, 
      isSupabaseConfigured, 
      companies, 
      login, 
      logout,
      registerCompanyUser 
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

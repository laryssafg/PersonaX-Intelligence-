import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import OpenAI from "openai";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { Tenant, Client, Purchase, Campaign, SocialPost, Insight, Recommendation } from "./src/types";

dotenv.config();

const app = express();
const PORT = 3000;
const DB_FILE = path.join(process.cwd(), "db.json");

// Parse JSON bodies
app.use(express.json());

// Initialize Supabase Client for backend-side validation and DB queries
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;

const isSupabaseConfigured = !!(
  supabaseUrl &&
  supabaseServiceKey &&
  supabaseUrl !== "YOUR_SUPABASE_URL" &&
  supabaseServiceKey !== "YOUR_SUPABASE_SERVICE_ROLE_KEY" &&
  supabaseUrl.trim() !== "" &&
  supabaseServiceKey.trim() !== ""
);

const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseServiceKey!)
  : null;

const getSupabaseClient = (req?: any): SupabaseClient | null => {
  if (!isSupabaseConfigured) return null;
  const authHeader = req?.headers?.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.split(" ")[1];
    return createClient(supabaseUrl!, supabaseServiceKey!, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      },
      global: {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    });
  }
  return supabase;
};

if (isSupabaseConfigured) {
  console.log("Supabase Client initialized on the server with active configuration.");
} else {
  console.log("Supabase URL or Key not set. Running in Multi-Tenant Simulated Fallback mode.");
}

// Simulated active user list (matching frontend credentials)
const seedUsers = [
  {
    id: "user_001",
    name: "Laryssa Ferreira",
    email: "laryssaferreira@personax.com",
    password: "19122002",
    role: "super_admin",
    company_id: null
  },
  {
    id: "user_002",
    name: "Renner Admin",
    email: "admin@renner.com",
    password: "12345678",
    role: "manager",
    company_id: "company_001"
  },
  {
    id: "user_003",
    name: "Renner Marketing",
    email: "marketing@renner.com",
    password: "12345678",
    role: "marketing",
    company_id: "company_001"
  },
  {
    id: "user_004",
    name: "Torcida Prime Admin",
    email: "admin@torcidaprime.com",
    password: "12345678",
    role: "manager",
    company_id: "company_002"
  },
  {
    id: "user_005",
    name: "Torcida Prime Marketing",
    email: "marketing@torcidaprime.com",
    password: "12345678",
    role: "marketing",
    company_id: "company_002"
  }
];

// ====================================================
// SECURITY AND MULTI-TENANT MIDDLEWARES
// ====================================================

// Auth Middleware: validates real Supabase JWT session or simulates access
const authMiddleware = async (req: any, res: any, next: any) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ") && supabase) {
      const token = authHeader.split(" ")[1];
      const { data: { user }, error: authError } = await supabase.auth.getUser(token);
      if (authError || !user) {
        return res.status(401).json({ error: "Sessão inválida ou expirada no Supabase." });
      }

      // Fetch the role and company metadata from public.users table
      const { data: profile, error: profileError } = await supabase
        .from("users")
        .select("role, company_id, name, email")
        .eq("id", user.id)
        .single();

      if (profileError || !profile) {
        req.user = {
          id: user.id,
          name: user.user_metadata?.name || user.email || "",
          email: user.email || "",
          role: user.user_metadata?.role || "manager",
          company_id: user.user_metadata?.company_id || null
        };
      } else {
        req.user = {
          id: user.id,
          name: profile.name,
          email: profile.email,
          role: profile.role,
          company_id: profile.company_id
        };
      }
      return next();
    }

    // --- Local Simulation Fallback ---
    const tenantId = req.query.tenantId || req.body.tenantId;
    let role = "manager";
    let company_id = tenantId || "company_001";

    if (!tenantId || tenantId === "null") {
      role = "super_admin";
      company_id = null;
    }

    // Capture simulated active user from custom header if sent
    const simulatedEmail = req.headers["x-simulated-user-email"];
    if (simulatedEmail) {
      const matchedUser = seedUsers.find(u => u.email.toLowerCase() === (simulatedEmail as string).toLowerCase());
      if (matchedUser) {
        req.user = {
          id: matchedUser.id,
          name: matchedUser.name,
          email: matchedUser.email,
          role: matchedUser.role,
          company_id: matchedUser.company_id
        };
        return next();
      }
    }

    // Capture from headers if standard authentication is mock
    req.user = {
      id: "simulated_user_id",
      name: role === "super_admin" ? "Laryssa Ferreira" : "Admin Local",
      email: role === "super_admin" ? "laryssaferreira@personax.com" : "admin@renner.com",
      role,
      company_id
    };
    next();
  } catch (err) {
    console.error("Auth Middleware Error:", err);
    res.status(500).json({ error: "Erro interno no middleware de autenticação." });
  }
};

// Role Middleware: validates permissions based on user roles
const roleMiddleware = (allowedRoles: string[]) => {
  return (req: any, res: any, next: any) => {
    if (!req.user) {
      return res.status(401).json({ error: "Usuário não autenticado." });
    }
    // Super Admin has global access to all endpoints
    if (req.user.role === "super_admin") {
      return next();
    }
    if (allowedRoles.includes(req.user.role)) {
      return next();
    }
    res.status(403).json({ error: "Acesso negado: privilégios de função insuficientes para essa operação." });
  };
};

// Tenant Middleware: ensures correct data scoping and prevents cross-tenant access
const tenantMiddleware = (req: any, res: any, next: any) => {
  if (!req.user) {
    return res.status(401).json({ error: "Usuário não autenticado." });
  }

  if (req.user.role === "super_admin") {
    // Super admins can explicitly select any tenant or default to company_001
    req.company_id = req.query.tenantId || req.body.tenantId || "company_001";
  } else {
    // Other roles are locked to their own company_id
    req.company_id = req.user.company_id;
    
    // Override request parameters to enforce logical isolation
    if (req.query.tenantId) req.query.tenantId = req.user.company_id;
    if (req.body.tenantId) req.body.tenantId = req.user.company_id;
  }

  // If Supabase is configured, translate mock/simulated IDs (company_001 / company_002) to stable UUIDs
  if (isSupabaseConfigured && req.company_id) {
    if (req.company_id === "company_001") {
      req.company_id = "00000000-0000-0000-0000-000000000001";
    } else if (req.company_id === "company_002") {
      req.company_id = "00000000-0000-0000-0000-000000000002";
    }

    if (req.query.tenantId === "company_001") req.query.tenantId = "00000000-0000-0000-0000-000000000001";
    if (req.query.tenantId === "company_002") req.query.tenantId = "00000000-0000-0000-0000-000000000002";
    if (req.body.tenantId === "company_001") req.body.tenantId = "00000000-0000-0000-0000-000000000001";
    if (req.body.tenantId === "company_002") req.body.tenantId = "00000000-0000-0000-0000-000000000002";
  }

  next();
};

// Initialize OpenAI Client
let openaiClient: OpenAI | null = null;
const initOpenAI = () => {
  if (!openaiClient) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (apiKey && apiKey.trim() !== "") {
      try {
        openaiClient = new OpenAI({
          apiKey: apiKey,
        });
        console.log("OpenAI API client initialized successfully.");
      } catch (err) {
        console.error("Failed to initialize OpenAI Client:", err);
      }
    } else {
      console.log("OPENAI_API_KEY not found. Running with rule-based smart AI simulations.");
    }
  }
  return openaiClient;
};

// Seed Data
const initialTenants: Tenant[] = [
  {
    id: "tenant-1",
    tenant_id: "tenant_aura_001",
    name: "Aura Boutique & E-commerce",
    sector: "Moda & Varejo",
    plan: "Pro",
    status: "Ativa",
    logo: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=80&h=80&fit=crop&q=80",
    createdAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
    sales_channel: "E-commerce",
    currency: "BRL",
    timezone: "America/Sao_Paulo",
    language: "pt-BR",
    ai_modules: ["segmentacao", "recomendacoes", "campanhas", "social_media", "advisor"],
    ai_sensitivity: "Balanceada"
  },
  {
    id: "tenant-2",
    tenant_id: "tenant_nextech_002",
    name: "NexTech Software B2B",
    sector: "Tecnologia & SaaS",
    plan: "Enterprise",
    status: "Ativa",
    logo: "https://images.unsplash.com/photo-1551434678-e076c223a692?w=80&h=80&fit=crop&q=80",
    createdAt: new Date(Date.now() - 120 * 24 * 60 * 60 * 1000).toISOString(),
    sales_channel: "Omnichannel",
    currency: "BRL",
    timezone: "America/Sao_Paulo",
    language: "pt-BR",
    ai_modules: ["segmentacao", "recomendacoes", "campanhas", "social_media", "advisor"],
    ai_sensitivity: "Balanceada"
  }
];

const initialClients: Client[] = [
  // Tenant 1
  {
    id: "client-1",
    tenantId: "tenant-1",
    name: "Lucas Silva de Souza",
    email: "lucas.silva@gmail.com",
    city: "São Paulo",
    score: 135,
    segment: "VIP Elite",
    lastPurchaseDate: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
    recencyScore: 40,
    frequencyScore: 40,
    ticketScore: 30,
    engagementScore: 25,
    totalSpent: 3150,
    purchaseCount: 11,
  },
  {
    id: "client-2",
    tenantId: "tenant-1",
    name: "Mariana Costa Prado",
    email: "mariana.costa@hotmail.com",
    city: "Rio de Janeiro",
    score: 85,
    segment: "Loyal Customers",
    lastPurchaseDate: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
    recencyScore: 25,
    frequencyScore: 30,
    ticketScore: 20,
    engagementScore: 10,
    totalSpent: 1450,
    purchaseCount: 6,
  },
  {
    id: "client-3",
    tenantId: "tenant-1",
    name: "Roberto Almeida Filho",
    email: "robertonet@yahoo.com.br",
    city: "Belo Horizonte",
    score: 55,
    segment: "Promo Hunters",
    lastPurchaseDate: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000).toISOString(),
    recencyScore: 25,
    frequencyScore: 15,
    ticketScore: 10,
    engagementScore: 5,
    totalSpent: 420,
    purchaseCount: 3,
  },
  {
    id: "client-4",
    tenantId: "tenant-1",
    name: "Carla Dias Fernandes",
    email: "carla.dias@outlook.com",
    city: "Porto Alegre",
    score: 25,
    segment: "Churn Risk",
    lastPurchaseDate: new Date(Date.now() - 95 * 24 * 60 * 60 * 1000).toISOString(),
    recencyScore: 0,
    frequencyScore: 15,
    ticketScore: 5,
    engagementScore: 5,
    totalSpent: 180,
    purchaseCount: 2,
  },
  // Tenant 2
  {
    id: "client-5",
    tenantId: "tenant-2",
    name: "Dr. Arnaldo Rocha",
    email: "arnaldo@rochamed.com.br",
    city: "Brasília",
    score: 115,
    segment: "VIP Elite",
    lastPurchaseDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    recencyScore: 40,
    frequencyScore: 30,
    ticketScore: 40,
    engagementScore: 5,
    totalSpent: 18900,
    purchaseCount: 5,
  },
  {
    id: "client-6",
    tenantId: "tenant-2",
    name: "Fabiana Melo Vieira",
    email: "fabiana@vibeit.co",
    city: "Campinas",
    score: 75,
    segment: "Loyal Customers",
    lastPurchaseDate: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toISOString(),
    recencyScore: 25,
    frequencyScore: 30,
    ticketScore: 15,
    engagementScore: 5,
    totalSpent: 8700,
    purchaseCount: 4,
  },
  {
    id: "client-7",
    tenantId: "tenant-2",
    name: "Bruno Neves Mendes",
    email: "bruno.neves@gmail.com",
    city: "Salvador",
    score: 20,
    segment: "Churn Risk",
    lastPurchaseDate: new Date(Date.now() - 110 * 24 * 60 * 60 * 1000).toISOString(),
    recencyScore: 0,
    frequencyScore: 5,
    ticketScore: 10,
    engagementScore: 5,
    totalSpent: 1200,
    purchaseCount: 1,
  }
];

const initialPurchases: Purchase[] = [
  // Tenant 1
  {
    id: "p-1",
    tenantId: "tenant-1",
    clientId: "client-1",
    clientName: "Lucas Silva de Souza",
    amount: 320,
    date: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
    category: "Roupas Masculinas",
    items: ["Camisa Linho Premium", "Calça Chino Slim"]
  },
  {
    id: "p-2",
    tenantId: "tenant-1",
    clientId: "client-1",
    clientName: "Lucas Silva de Souza",
    amount: 150,
    date: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString(),
    category: "Acessórios",
    items: ["Cinto Couro Marrom"]
  },
  {
    id: "p-3",
    tenantId: "tenant-1",
    clientId: "client-2",
    clientName: "Mariana Costa Prado",
    amount: 450,
    date: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
    category: "Vestidos & Festas",
    items: ["Vestido Floral Seda"]
  },
  {
    id: "p-4",
    tenantId: "tenant-1",
    clientId: "client-3",
    clientName: "Roberto Almeida Filho",
    amount: 180,
    date: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000).toISOString(),
    category: "Calçados",
    items: ["Sandália Couro Confort"]
  },
  {
    id: "p-5",
    tenantId: "tenant-1",
    clientId: "client-4",
    clientName: "Carla Dias Fernandes",
    amount: 90,
    date: new Date(Date.now() - 95 * 24 * 60 * 60 * 1000).toISOString(),
    category: "Básicos",
    items: ["Blusa Algodão Branca"]
  },
  // Tenant 2
  {
    id: "p-6",
    tenantId: "tenant-2",
    clientId: "client-5",
    clientName: "Dr. Arnaldo Rocha",
    amount: 5000,
    date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    category: "Licenças Anuais",
    items: ["Licença Enterprise PersonaX Vendas"]
  },
  {
    id: "p-7",
    tenantId: "tenant-2",
    clientId: "client-6",
    clientName: "Fabiana Melo Vieira",
    amount: 2200,
    date: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toISOString(),
    category: "Consultoria",
    items: ["Workshop de Alinhamento de Tráfego"]
  }
];

const initialCampaigns: Campaign[] = [
  {
    id: "camp-1",
    tenantId: "tenant-1",
    name: "Lançamento Coleção Privé VIP",
    segment: "VIP Elite",
    channel: "email",
    subject: "Exclusivo: Nova Coleção de Inverno com 20% OFF",
    content: "Prezado(a), temos o prazer de convidar você, nosso cliente VIP Elite, para acessar em primeira mão nossa nova coleção. Use o cupom VIPELITE20 no checkout.",
    status: "Sent",
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    sentDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "camp-2",
    tenantId: "tenant-1",
    name: "Recuperação de Clientes Inativos",
    segment: "Churn Risk",
    channel: "whatsapp",
    content: "Olá! Sentimos sua falta aqui na Aura. Preparamos um presente exclusivo para você voltar: R$ 50 de desconto na sua próxima compra com o código VOLTAPRADO.",
    status: "Draft",
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  }
];

const initialSocialPosts: SocialPost[] = [
  {
    id: "post-1",
    tenantId: "tenant-1",
    title: "Dica de Moda: Cores Outono-Inverno",
    content: "Carrossel de 5 fotos mostrando composições elegantes com tons terrosos e azul-marinho.",
    caption: "O outono está aí e a elegância pede tons sóbrios com pontos de luz! Qual desses looks você usaria hoje? Deixe nos comentários! 👇✨",
    hashtags: ["moda", "lookoutono", "estiloclassico", "auraboutique"],
    date: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString(),
    channel: "instagram",
    status: "Scheduled"
  },
  {
    id: "post-2",
    tenantId: "tenant-1",
    title: "Depoimento de Cliente Satisfeito",
    content: "Card com depoimento em aspas de cliente VIP sobre a qualidade da seda dos novos vestidos.",
    caption: "Ver o sorriso e a satisfação de quem confia na nossa marca é o que nos move! Obrigado pelo carinho de sempre, vocês são nossa maior inspiração! ❤️",
    hashtags: ["satisfacao", "clientevip", "sedaexclusiva", "feedbackreal"],
    date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    channel: "instagram",
    status: "Draft"
  }
];

const initialInsights: Insight[] = [
  {
    id: "ins-1",
    tenantId: "tenant-1",
    type: "success",
    text: "Segmento 'VIP Elite' cresceu 15% nos últimos 30 dias. ROI de campanhas direcionadas atingiu 4.2x.",
    date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    read: false
  },
  {
    id: "ins-2",
    tenantId: "tenant-1",
    type: "warning",
    text: "Alerta de Churn: 3 clientes de alto valor não compram há mais de 60 dias. Sugerimos ativar campanha de Whatsapp.",
    date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    read: false
  }
];

// Helper to load or write Database
interface DBStructure {
  tenants: Tenant[];
  clients: Client[];
  purchases: Purchase[];
  campaigns: Campaign[];
  socialPosts: SocialPost[];
  insights: Insight[];
}

const loadDB = (): DBStructure => {
  let db: DBStructure;
  if (!fs.existsSync(DB_FILE)) {
    db = {
      tenants: initialTenants,
      clients: initialClients,
      purchases: initialPurchases,
      campaigns: initialCampaigns,
      socialPosts: initialSocialPosts,
      insights: initialInsights,
    };
  } else {
    try {
      const raw = fs.readFileSync(DB_FILE, "utf8");
      db = JSON.parse(raw);
    } catch (err) {
      console.error("Error reading database file, resetting:", err);
      db = {
        tenants: initialTenants,
        clients: initialClients,
        purchases: initialPurchases,
        campaigns: initialCampaigns,
        socialPosts: initialSocialPosts,
        insights: initialInsights,
      };
    }
  }

  // Ensure Renner (company_001) and Torcida Prime (company_002) are in tenants
  const hasRenner = db.tenants.some(t => t.id === "company_001");
  const hasTorcida = db.tenants.some(t => t.id === "company_002");

  if (!hasRenner) {
    db.tenants.push({
      id: "company_001",
      tenant_id: "tenant_renner_001",
      name: "Renner",
      legal_name: "Lojas Renner S.A.",
      cnpj: "92.754.738/0001-61",
      sector: "Moda & Varejo",
      plan: "Enterprise",
      status: "Ativa",
      logo: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=80&h=80&fit=crop&q=80",
      createdAt: new Date().toISOString(),
      sales_channel: "Omnichannel",
      currency: "BRL",
      timezone: "America/Sao_Paulo",
      language: "pt-BR",
      ai_modules: ["segmentacao", "recomendacoes", "campanhas", "social_media", "advisor"],
      ai_sensitivity: "Balanceada"
    });

    // Add Renner clients
    const rc1: Client = {
      id: "client-renner-1",
      tenantId: "company_001",
      name: "Fernanda Montenegro",
      email: "fernanda.silva@renner-vip.com",
      city: "Porto Alegre",
      score: 140,
      segment: "VIP Elite",
      lastPurchaseDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      recencyScore: 40,
      frequencyScore: 40,
      ticketScore: 30,
      engagementScore: 30,
      totalSpent: 4200,
      purchaseCount: 12
    };
    const rc2: Client = {
      id: "client-renner-2",
      tenantId: "company_001",
      name: "Clara Santos Cruz",
      email: "clara.santos@gmail.com",
      city: "São Paulo",
      score: 80,
      segment: "Loyal Customers",
      lastPurchaseDate: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
      recencyScore: 40,
      frequencyScore: 15,
      ticketScore: 15,
      engagementScore: 10,
      totalSpent: 1250,
      purchaseCount: 3
    };
    db.clients.push(rc1, rc2);

    // Add Renner purchase
    db.purchases.push({
      id: "p-renner-1",
      tenantId: "company_001",
      clientId: "client-renner-1",
      clientName: "Fernanda Montenegro",
      amount: 450,
      date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      category: "Moda Outono",
      items: ["Casaco Sobretudo Lã", "Bota Couro"]
    });

    // Add Renner campaign
    db.campaigns.push({
      id: "camp-renner-1",
      tenantId: "company_001",
      name: "Coleção Outono Elegante Renner",
      segment: "VIP Elite",
      channel: "email",
      subject: "Exclusivo Renner: Coleção de Outono",
      content: "Olá! Descubra em primeira mão os casacos de lã da nova estação Renner.",
      status: "Sent",
      createdAt: new Date().toISOString(),
      sentDate: new Date().toISOString()
    });

    // Add Renner insights
    db.insights.push({
      id: "ins-renner-1",
      tenantId: "company_001",
      type: "success",
      text: "Campanha 'Coleção Outono' de email obteve excelente retorno de vendas!",
      date: new Date().toISOString(),
      read: false
    });
  }

  if (!hasTorcida) {
    db.tenants.push({
      id: "company_002",
      tenant_id: "tenant_torcidaprime_002",
      name: "Torcida Prime",
      legal_name: "Torcida Prime Bebidas Ltda",
      cnpj: "18.345.922/0001-44",
      sector: "Alimentos & Bebidas",
      plan: "Pro",
      status: "Ativa",
      logo: "https://images.unsplash.com/photo-1551434678-e076c223a692?w=80&h=80&fit=crop&q=80",
      createdAt: new Date().toISOString(),
      sales_channel: "E-commerce",
      currency: "BRL",
      timezone: "America/Sao_Paulo",
      language: "pt-BR",
      ai_modules: ["segmentacao", "recomendacoes", "campanhas", "social_media", "advisor"],
      ai_sensitivity: "Balanceada"
    });

    // Add Torcida Prime clients
    const tc1: Client = {
      id: "client-torcida-1",
      tenantId: "company_002",
      name: "Marcus Vieira Sobrinho",
      email: "marcus.v@torcidaprime.com",
      city: "Rio de Janeiro",
      score: 130,
      segment: "VIP Elite",
      lastPurchaseDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      recencyScore: 40,
      frequencyScore: 40,
      ticketScore: 25,
      engagementScore: 25,
      totalSpent: 2800,
      purchaseCount: 9
    };
    db.clients.push(tc1);

    // Add Torcida Prime purchase
    db.purchases.push({
      id: "p-torcida-1",
      tenantId: "company_002",
      clientId: "client-torcida-1",
      clientName: "Marcus Vieira Sobrinho",
      amount: 120,
      date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      category: "Petiscos & Cervejas",
      items: ["Combo Torcida Prime", "Cerveja Artesanal IPA"]
    });

    // Add Torcida Prime campaign
    db.campaigns.push({
      id: "camp-torcida-1",
      tenantId: "company_002",
      name: "Futebol & Cerveja Gelada Torcida",
      segment: "All",
      channel: "whatsapp",
      content: "Olá! Hoje tem clássico e o combo Torcida Prime está com entrega grátis!",
      status: "Sent",
      createdAt: new Date().toISOString(),
      sentDate: new Date().toISOString()
    });

    // Add Torcida Prime insights
    db.insights.push({
      id: "ins-torcida-1",
      tenantId: "company_002",
      type: "info",
      text: "Promoção de futebol elevou o engajamento da Torcida Prime em 22%.",
      date: new Date().toISOString(),
      read: false
    });
  }

  // Save the updated database back to file
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf8");
  return db;
};

const saveDB = (data: DBStructure) => {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf8");
};

// Calculate and Reclassify client based on formula:
// Score = Recency + Frequency + Ticket + Engagement (capped at 150)
const computeClientScoreAndSegment = (client: Client, purchases: Purchase[]): Client => {
  const clientPurchases = purchases.filter(p => p.clientId === client.id);
  const count = clientPurchases.length;

  // 1. Recency
  let recencyScore = 0;
  if (count > 0) {
    const lastPurchase = new Date(Math.max(...clientPurchases.map(p => new Date(p.date).getTime())));
    const diffTime = Math.abs(Date.now() - lastPurchase.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    client.lastPurchaseDate = lastPurchase.toISOString();

    if (diffDays <= 15) recencyScore = 40;
    else if (diffDays <= 45) recencyScore = 25;
    else if (diffDays <= 90) recencyScore = 10;
    else recencyScore = 0;
  } else {
    recencyScore = 0;
  }

  // 2. Frequency
  let frequencyScore = 0;
  if (count >= 8) frequencyScore = 40;
  else if (count >= 4) frequencyScore = 30;
  else if (count >= 2) frequencyScore = 15;
  else if (count === 1) frequencyScore = 5;
  else frequencyScore = 0;

  // 3. Ticket Médio
  const totalSpent = clientPurchases.reduce((sum, p) => sum + p.amount, 0);
  const ticketMedio = count > 0 ? totalSpent / count : 0;
  let ticketScore = 0;

  if (ticketMedio >= 350) ticketScore = 40;
  else if (ticketMedio >= 150) ticketScore = 25;
  else if (ticketMedio >= 50) ticketScore = 10;
  else ticketScore = 5;

  // 4. Engagement Score (Calculated with safe defaults, starts at 15, increases with purchases up to 30)
  const baseEngagement = client.engagementScore || 15;
  const computedEngagement = Math.min(30, Math.max(0, baseEngagement + (count * 2) - (recencyScore === 0 ? 10 : 0)));

  const score = recencyScore + frequencyScore + ticketScore + computedEngagement;
  const finalScore = Math.min(150, score);

  // Classify
  // VIP Elite = 90–150
  // Loyal Customers = 65–89
  // Promo Hunters = 35–64
  // Churn Risk = 0–34
  let segment: 'VIP Elite' | 'Loyal Customers' | 'Promo Hunters' | 'Churn Risk' = 'Churn Risk';
  if (finalScore >= 90) segment = 'VIP Elite';
  else if (finalScore >= 65) segment = 'Loyal Customers';
  else if (finalScore >= 35) segment = 'Promo Hunters';

  return {
    ...client,
    score: finalScore,
    segment,
    recencyScore,
    frequencyScore,
    ticketScore,
    engagementScore: computedEngagement,
    totalSpent,
    purchaseCount: count,
  };
};

// ----------------------------------------------------
// API ROUTES
// ----------------------------------------------------

// Get all tenants
app.get("/api/tenants", authMiddleware, roleMiddleware(["super_admin"]), async (req: any, res: any) => {
  const client = getSupabaseClient(req);
  if (client) {
    try {
      const { data: companies, error } = await client.from("companies").select("*");
      if (error) throw error;
      const mapped: Tenant[] = (companies || []).map(c => ({
        id: c.id,
        tenant_id: c.tenant_id,
        name: c.name,
        legal_name: c.legal_name || c.name,
        cnpj: c.cnpj || "",
        sector: c.industry || "Varejo",
        plan: c.plan || "Basic",
        status: c.status || "Ativa",
        createdAt: c.created_at || new Date().toISOString(),
        sales_channel: c.sales_channel || "E-commerce",
        currency: c.currency || "BRL",
        timezone: c.timezone || "America/Sao_Paulo",
        language: "pt-BR",
        ai_modules: c.ai_modules || ["segmentacao", "recomendacoes", "campanhas", "social_media", "advisor"],
        ai_sensitivity: c.ai_sensitivity || "Balanceada"
      }));
      return res.json(mapped);
    } catch (err) {
      console.error("Supabase error listing companies:", err);
    }
  }

  const db = loadDB();
  res.json(db.tenants);
});

// Create tenant (Multi-tenant onboarding)
app.post("/api/tenants", authMiddleware, roleMiddleware(["super_admin"]), async (req: any, res: any) => {
  const { 
    name, 
    sector, 
    plan, 
    legal_name, 
    cnpj, 
    status, 
    sales_channel, 
    currency, 
    timezone, 
    language, 
    ai_modules, 
    ai_sensitivity,
    id: customId,
    tenant_id: customTenantId
  } = req.body;

  if (!name || !sector) {
    return res.status(400).json({ error: "Nome e Setor são obrigatórios" });
  }

  const id = customId || `tenant-${Date.now()}`;
  const cleanName = name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
  const tenant_id = customTenantId || `tenant_${cleanName || "company"}_${Math.floor(Math.random() * 900) + 100}`;

  const client = getSupabaseClient(req);
  if (client) {
    try {
      const { data, error } = await client.from("companies").insert({
        id,
        tenant_id,
        name,
        legal_name: legal_name || name,
        cnpj: cnpj || "",
        industry: sector,
        plan: plan || "Basic",
        status: status || "Ativa",
        sales_channel: sales_channel || "E-commerce",
        currency: currency || "BRL",
        timezone: timezone || "America/Sao_Paulo",
        ai_modules: ai_modules || ["segmentacao", "recomendacoes", "campanhas", "social_media", "advisor"],
        ai_sensitivity: ai_sensitivity || "Balanceada"
      }).select().single();

      if (error) throw error;

      const mapped: Tenant = {
        id: data.id,
        tenant_id: data.tenant_id,
        name: data.name,
        legal_name: data.legal_name || data.name,
        cnpj: data.cnpj || "",
        sector: data.industry || "Varejo",
        plan: data.plan || "Basic",
        status: data.status || "Ativa",
        createdAt: data.created_at || new Date().toISOString(),
        sales_channel: data.sales_channel || "E-commerce",
        currency: data.currency || "BRL",
        timezone: data.timezone || "America/Sao_Paulo",
        language: "pt-BR",
        ai_modules: data.ai_modules || ["segmentacao", "recomendacoes", "campanhas", "social_media", "advisor"],
        ai_sensitivity: data.ai_sensitivity || "Balanceada"
      };
      return res.json(mapped);
    } catch (err) {
      console.error("Supabase error creating company:", err);
    }
  }

  const db = loadDB();
  const newTenant: Tenant = {
    id,
    tenant_id,
    name,
    legal_name: legal_name || name,
    cnpj: cnpj || "",
    sector,
    plan: plan || "Basic",
    status: status || "Ativa",
    createdAt: new Date().toISOString(),
    sales_channel: sales_channel || "E-commerce",
    currency: currency || "BRL",
    timezone: timezone || "America/Sao_Paulo",
    language: language || "pt-BR",
    ai_modules: ai_modules || ["segmentacao", "recomendacoes", "campanhas", "social_media", "advisor"],
    ai_sensitivity: ai_sensitivity || "Balanceada"
  };

  db.tenants.push(newTenant);

  // Generate some automatic onboarding entities for the tenant
  const sampleClient: Client = {
    id: `client-${Date.now()}`,
    tenantId: id,
    name: "Cliente Demonstrativo",
    email: "suporte@personax.ai",
    city: "São Paulo",
    score: 85,
    segment: "Loyal Customers",
    lastPurchaseDate: new Date().toISOString(),
    recencyScore: 40,
    frequencyScore: 15,
    ticketScore: 20,
    engagementScore: 10,
    totalSpent: 300,
    purchaseCount: 2,
  };
  const samplePurchase: Purchase = {
    id: `p-${Date.now()}`,
    tenantId: id,
    clientId: sampleClient.id,
    clientName: sampleClient.name,
    amount: 150,
    date: new Date().toISOString(),
    category: "Vendas Online",
    items: ["Demonstração de Produto"]
  };
  db.clients.push(sampleClient);
  db.purchases.push(samplePurchase);

  const welcomeInsight: Insight = {
    id: `ins-${Date.now()}`,
    tenantId: id,
    type: "info",
    text: `Bem-vindo ao PersonaX Intelligence! Configurações concluídas com sucesso para a empresa ${name}.`,
    date: new Date().toISOString(),
    read: false
  };
  db.insights.push(welcomeInsight);

  saveDB(db);
  res.json(newTenant);
});

// Update tenant (Edit, block, activate, etc.)
app.put("/api/tenants/:id", authMiddleware, roleMiddleware(["super_admin"]), (req: any, res: any) => {
  const { id } = req.params;
  const db = loadDB();
  const idx = db.tenants.findIndex(t => t.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: "Empresa não encontrada" });
  }

  const existing = db.tenants[idx];
  db.tenants[idx] = {
    ...existing,
    ...req.body,
    id: existing.id, // Immutable ID
    tenant_id: existing.tenant_id // Immutable tenant_id
  };

  saveDB(db);
  res.json(db.tenants[idx]);
});

// Get tenant specific data
app.get("/api/data", authMiddleware, tenantMiddleware, async (req: any, res: any) => {
  const companyId = req.company_id;
  if (!companyId) {
    return res.status(400).json({ error: "tenantId/company_id é obrigatório" });
  }

  const client = getSupabaseClient(req);
  if (client) {
    try {
      const [custRes, purchRes, campRes] = await Promise.all([
        client.from("customers").select("*").eq("company_id", companyId),
        client.from("purchases").select("*").eq("company_id", companyId),
        client.from("campaigns").select("*").eq("company_id", companyId)
      ]);

      if (custRes.error) throw custRes.error;
      if (purchRes.error) throw purchRes.error;
      if (campRes.error) throw campRes.error;

      const clients: Client[] = (custRes.data || []).map(c => ({
        id: c.id,
        tenantId: c.company_id,
        name: c.name,
        email: c.email,
        city: c.city || "Não informada",
        score: c.score || 15,
        segment: c.segment || "Churn Risk",
        lastPurchaseDate: "-",
        recencyScore: 0,
        frequencyScore: 0,
        ticketScore: 0,
        engagementScore: 15,
        totalSpent: 0,
        purchaseCount: 0
      }));

      const purchases: Purchase[] = (purchRes.data || []).map(p => {
        const client = clients.find(c => c.id === p.customer_id);
        return {
          id: p.id,
          tenantId: p.company_id,
          clientId: p.customer_id,
          clientName: client ? client.name : "Cliente Desconhecido",
          amount: parseFloat(p.value) || 0,
          date: p.purchase_date || new Date().toISOString(),
          category: p.category || "Varejo",
          items: p.items || ["Produto"]
        };
      });

      const mappedClients = clients.map(c => computeClientScoreAndSegment(c, purchases));

      const campaigns: Campaign[] = (campRes.data || []).map(camp => ({
        id: camp.id,
        tenantId: camp.company_id,
        name: camp.title,
        segment: camp.segment,
        channel: camp.channel,
        content: camp.content,
        status: camp.status as any,
        createdAt: camp.created_at || new Date().toISOString(),
        sentDate: camp.sent_at || undefined
      }));

      const db = loadDB();
      const socialPosts = db.socialPosts.filter(s => s.tenantId === companyId);
      const insights = db.insights.filter(i => i.tenantId === companyId);
      const products = Array.from(new Set(purchases.flatMap(p => p.items)));

      return res.json({
        clients: mappedClients,
        purchases,
        campaigns,
        socialPosts,
        insights,
        products
      });
    } catch (err) {
      console.error("Error querying Supabase, falling back to local simulation:", err);
    }
  }

  const db = loadDB();
  const clients = db.clients.filter(c => c.tenantId === companyId);
  const purchases = db.purchases.filter(p => p.tenantId === companyId);
  const campaigns = db.campaigns.filter(c => c.tenantId === companyId);
  const socialPosts = db.socialPosts.filter(s => s.tenantId === companyId);
  const insights = db.insights.filter(i => i.tenantId === companyId);
  const products = Array.from(new Set(purchases.flatMap(p => p.items)));

  res.json({
    clients,
    purchases,
    campaigns,
    socialPosts,
    insights,
    products
  });
});

// Create client
app.post("/api/clients", authMiddleware, roleMiddleware(["super_admin", "manager"]), tenantMiddleware, async (req: any, res: any) => {
  const { tenantId, name, email, city, engagement } = req.body;
  if (!tenantId || !name || !email) {
    return res.status(400).json({ error: "Dados inválidos para registrar cliente" });
  }

  const id = crypto.randomUUID();

  const client = getSupabaseClient(req);
  if (client) {
    try {
      const { data, error } = await client.from("customers").insert({
        id,
        company_id: tenantId,
        name,
        email,
        city: city || "Não informada",
        score: 15,
        segment: "Churn Risk"
      }).select().single();

      if (error) throw error;
      return res.json({
        id: data.id,
        tenantId: data.company_id,
        name: data.name,
        email: data.email,
        city: data.city || "Não informada",
        score: data.score || 15,
        segment: data.segment || "Churn Risk",
        lastPurchaseDate: "-",
        recencyScore: 0,
        frequencyScore: 0,
        ticketScore: 0,
        engagementScore: parseInt(engagement) || 15,
        totalSpent: 0,
        purchaseCount: 0
      });
    } catch (err) {
      console.error("Supabase client insertion error:", err);
    }
  }

  const db = loadDB();
  const newClient: Client = {
    id,
    tenantId,
    name,
    email,
    city: city || "Não informada",
    score: 15, // Base initial score (starts with no purchases)
    segment: "Churn Risk",
    lastPurchaseDate: "-",
    recencyScore: 0,
    frequencyScore: 0,
    ticketScore: 0,
    engagementScore: parseInt(engagement) || 15,
    totalSpent: 0,
    purchaseCount: 0
  };

  db.clients.push(newClient);
  saveDB(db);

  res.json(newClient);
});

// Create/Register purchase (Auto-recalculates score, reclassifies segment, generates automated alert insight)
app.post("/api/purchases", authMiddleware, roleMiddleware(["super_admin", "manager"]), tenantMiddleware, async (req: any, res: any) => {
  const { tenantId, clientId, amount, category, items } = req.body;
  if (!tenantId || !clientId || !amount || !items || items.length === 0) {
    return res.status(400).json({ error: "Informações de compra incompletas." });
  }

  const pId = crypto.randomUUID();

  const supabaseClient = getSupabaseClient(req);
  if (supabaseClient) {
    try {
      const { data: customer, error: customerErr } = await supabaseClient
        .from("customers")
        .select("*")
        .eq("id", clientId)
        .eq("company_id", tenantId)
        .single();

      if (customerErr || !customer) {
        return res.status(404).json({ error: "Cliente não encontrado ou não pertence a este tenant." });
      }

      const { data: dbPurchase, error: purchaseErr } = await supabaseClient.from("purchases").insert({
        id: pId,
        company_id: tenantId,
        customer_id: clientId,
        value: parseFloat(amount),
        purchase_date: new Date().toISOString()
      }).select().single();

      if (purchaseErr) throw purchaseErr;

      const { data: allPurchases } = await supabaseClient
        .from("purchases")
        .select("*")
        .eq("customer_id", clientId)
        .eq("company_id", tenantId);

      const clientsTmp: Client = {
        id: customer.id,
        tenantId: customer.company_id,
        name: customer.name,
        email: customer.email,
        city: customer.city || "Não informada",
        score: customer.score || 15,
        segment: customer.segment || "Churn Risk",
        lastPurchaseDate: "-",
        recencyScore: 0,
        frequencyScore: 0,
        ticketScore: 0,
        engagementScore: 15,
        totalSpent: 0,
        purchaseCount: 0
      };

      const mappedPurchases: Purchase[] = (allPurchases || []).map(p => ({
        id: p.id,
        tenantId: p.company_id,
        clientId: p.customer_id,
        clientName: customer.name,
        amount: parseFloat(p.value) || 0,
        date: p.purchase_date,
        category: "Varejo",
        items: ["Produto"]
      }));

      const updatedClient = computeClientScoreAndSegment(clientsTmp, mappedPurchases);

      await supabaseClient.from("customers").update({
        score: updatedClient.score,
        segment: updatedClient.segment
      }).eq("id", clientId).eq("company_id", tenantId);

      const oldSegment = customer.segment || "Churn Risk";
      const newSegment = updatedClient.segment;
      let insightText = `Compra de R$ ${parseFloat(amount).toFixed(2)} registrada para ${customer.name}.`;

      if (oldSegment !== newSegment) {
        insightText += ` O cliente migrou do segmento [${oldSegment}] para o segmento premium [${newSegment}] devido à atualização do Score IA (${updatedClient.score} pontos).`;
      } else {
        insightText += ` Seu Score IA foi atualizado para ${updatedClient.score} pontos.`;
      }

      const newInsight: Insight = {
        id: `ins-${Date.now()}`,
        tenantId,
        type: oldSegment !== newSegment ? "success" : "info",
        text: insightText,
        date: new Date().toISOString(),
        read: false
      };

      const db = loadDB();
      db.insights.push(newInsight);
      saveDB(db);

      return res.json({
        purchase: {
          id: dbPurchase.id,
          tenantId: dbPurchase.company_id,
          clientId: dbPurchase.customer_id,
          clientName: customer.name,
          amount: parseFloat(dbPurchase.value) || 0,
          date: dbPurchase.purchase_date,
          category: category || "Varejo",
          items: Array.isArray(items) ? items : [items]
        },
        client: updatedClient,
        insight: newInsight
      });
    } catch (err) {
      console.error("Supabase purchase registry error:", err);
    }
  }

  const db = loadDB();

  const clientIdx = db.clients.findIndex(c => c.id === clientId && c.tenantId === tenantId);
  if (clientIdx === -1) {
    return res.status(404).json({ error: "Cliente não encontrado ou não pertence a este tenant." });
  }

  const client = db.clients[clientIdx];

  // Create purchase
  const newPurchase: Purchase = {
    id: pId,
    tenantId,
    clientId,
    clientName: client.name,
    amount: parseFloat(amount),
    date: new Date().toISOString(),
    category: category || "Varejo",
    items: Array.isArray(items) ? items : [items]
  };

  db.purchases.push(newPurchase);

  // Recalculate score & reclassify segment
  const updatedClient = computeClientScoreAndSegment(client, db.purchases);
  db.clients[clientIdx] = updatedClient;

  // Generate automated strategy insight (Rule-based real-time notification)
  const oldSegment = client.segment;
  const newSegment = updatedClient.segment;
  let insightText = `Compra de R$ ${parseFloat(amount).toFixed(2)} registrada para ${client.name}.`;

  if (oldSegment !== newSegment) {
    insightText += ` O cliente migrou do segmento [${oldSegment}] para o segmento premium [${newSegment}] devido à atualização do Score IA (${updatedClient.score} pontos).`;
  } else {
    insightText += ` Seu Score IA foi atualizado para ${updatedClient.score} pontos.`;
  }

  const newInsight: Insight = {
    id: `ins-${Date.now()}`,
    tenantId,
    type: oldSegment !== newSegment ? "success" : "info",
    text: insightText,
    date: new Date().toISOString(),
    read: false
  };
  db.insights.push(newInsight);

  saveDB(db);

  res.json({
    purchase: newPurchase,
    client: updatedClient,
    insight: newInsight
  });
});

// Delete client (convenience)
app.delete("/api/clients/:id", authMiddleware, roleMiddleware(["super_admin", "manager"]), tenantMiddleware, async (req: any, res: any) => {
  const { id } = req.params;
  const { tenantId } = req.query;
  if (!id || !tenantId) return res.status(400).json({ error: "Parâmetros insuficientes" });

  const client = getSupabaseClient(req);
  if (client) {
    try {
      await client.from("purchases").delete().eq("customer_id", id).eq("company_id", tenantId);
      const { error } = await client.from("customers").delete().eq("id", id).eq("company_id", tenantId);
      if (error) throw error;
      return res.json({ success: true });
    } catch (err) {
      console.error("Supabase delete customer error:", err);
    }
  }

  const db = loadDB();
  db.clients = db.clients.filter(c => !(c.id === id && c.tenantId === tenantId));
  db.purchases = db.purchases.filter(p => !(p.clientId === id && p.tenantId === tenantId));
  saveDB(db);
  res.json({ success: true });
});

// Bulk Import clients and purchases
app.post("/api/clients/bulk-import", authMiddleware, roleMiddleware(["super_admin", "manager"]), tenantMiddleware, async (req: any, res: any) => {
  const { tenantId, clients, purchases, overwrite } = req.body;
  if (!tenantId || !Array.isArray(clients) || !Array.isArray(purchases)) {
    return res.status(400).json({ error: "Dados inválidos para importação em lote." });
  }

  const client = getSupabaseClient(req);
  if (client) {
    try {
      if (overwrite) {
        await client.from("purchases").delete().eq("company_id", tenantId);
        await client.from("customers").delete().eq("company_id", tenantId);
      }

      // Generate actual secure UUIDs for all clients being imported
      const clientUuidMap = new Map<string, string>();
      const dbCustomers = clients.map((c: any) => {
        const generatedUuid = crypto.randomUUID();
        // Keep a mapping from old ID to the new proper UUID
        if (c.id) {
          clientUuidMap.set(c.id, generatedUuid);
        }
        return {
          id: generatedUuid,
          company_id: tenantId,
          name: c.name,
          email: c.email,
          city: c.city || "Não informada",
          score: c.score || 15,
          segment: c.segment || "Churn Risk"
        };
      });

      if (dbCustomers.length > 0) {
        const { error } = await client.from("customers").insert(dbCustomers);
        if (error) throw error;
      }

      const dbPurchases = purchases.map((p: any) => {
        // Translate client ID to its newly generated UUID, fallback if already UUID
        const customer_id = clientUuidMap.get(p.clientId) || p.clientId;
        return {
          id: crypto.randomUUID(),
          company_id: tenantId,
          customer_id,
          value: parseFloat(p.amount) || 0,
          purchase_date: p.date || new Date().toISOString()
        };
      });

      if (dbPurchases.length > 0) {
        const { error } = await client.from("purchases").insert(dbPurchases);
        if (error) throw error;
      }

      const { data: refreshedCustomers } = await client.from("customers").select("*").eq("company_id", tenantId);
      const { data: refreshedPurchases } = await client.from("purchases").select("*").eq("company_id", tenantId);

      const clientsMapped: Client[] = (refreshedCustomers || []).map(c => ({
        id: c.id,
        tenantId: c.company_id,
        name: c.name,
        email: c.email,
        city: c.city || "Não informada",
        score: c.score || 15,
        segment: c.segment || "Churn Risk",
        lastPurchaseDate: "-",
        recencyScore: 0,
        frequencyScore: 0,
        ticketScore: 0,
        engagementScore: 15,
        totalSpent: 0,
        purchaseCount: 0
      }));

      const purchasesMapped: Purchase[] = (refreshedPurchases || []).map(p => {
        const cl = clientsMapped.find(c => c.id === p.customer_id);
        // Look up original purchase info to restore custom attributes (category, items)
        const orig = purchases.find((x: any) => {
          const originalClientUuid = clientUuidMap.get(x.clientId);
          return x.clientId === cl?.id || originalClientUuid === cl?.id;
        });

        return {
          id: p.id,
          tenantId: p.company_id,
          clientId: p.customer_id,
          clientName: cl ? cl.name : "Cliente Desconhecido",
          amount: parseFloat(p.value) || 0,
          date: p.purchase_date,
          category: orig?.category || "Varejo",
          items: Array.isArray(orig?.items) ? orig.items : [orig?.items || "Produto"]
        };
      });

      for (const cl of clientsMapped) {
        const recalculated = computeClientScoreAndSegment(cl, purchasesMapped);
        await client.from("customers").update({
          score: recalculated.score,
          segment: recalculated.segment
        }).eq("id", cl.id).eq("company_id", tenantId);
      }

      const newInsight: Insight = {
        id: `ins-${Date.now()}`,
        tenantId,
        type: "success",
        text: `Importação em lote concluída! ${clients.length} clientes e ${purchases.length} compras processados, cruzados e segmentados automaticamente com IA no Supabase.`,
        date: new Date().toISOString(),
        read: false
      };

      const db = loadDB();
      db.insights.push(newInsight);
      saveDB(db);

      return res.json({
        success: true,
        importedClientsCount: clients.length,
        importedPurchasesCount: purchases.length,
        insight: newInsight
      });
    } catch (err) {
      console.error("Supabase bulk import error:", err);
    }
  }

  const db = loadDB();

  // If overwrite, filter out existing clients and purchases for this tenant
  if (overwrite) {
    db.clients = db.clients.filter(c => c.tenantId !== tenantId);
    db.purchases = db.purchases.filter(p => p.tenantId !== tenantId);
  }

  // Process and add the new clients and purchases
  const processedClients: Client[] = clients.map((c: any) => {
    return {
      id: c.id || `client-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      tenantId,
      name: c.name,
      email: c.email,
      city: c.city || "Não informada",
      score: c.score || 15,
      segment: c.segment || "Churn Risk",
      lastPurchaseDate: c.lastPurchaseDate || "-",
      recencyScore: c.recencyScore || 0,
      frequencyScore: c.frequencyScore || 0,
      ticketScore: c.ticketScore || 0,
      engagementScore: c.engagementScore || 15,
      totalSpent: c.totalSpent || 0,
      purchaseCount: c.purchaseCount || 0
    };
  });

  const processedPurchases: Purchase[] = purchases.map((p: any) => {
    // Find client name in incoming clients or existing DB
    const client = processedClients.find(c => c.id === p.clientId) || db.clients.find(c => c.id === p.clientId && c.tenantId === tenantId);
    return {
      id: p.id || `p-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      tenantId,
      clientId: p.clientId,
      clientName: client ? client.name : "Cliente Desconhecido",
      amount: parseFloat(p.amount) || 0,
      date: p.date || new Date().toISOString(),
      category: p.category || "Varejo",
      items: Array.isArray(p.items) ? p.items : [p.items || "Produto"]
    };
  });

  // Calculate scores and segments for the clients
  const allTenantPurchases = [
    ...processedPurchases,
    ...(overwrite ? [] : db.purchases.filter(p => p.tenantId === tenantId))
  ];

  const finalClients = processedClients.map(c => {
    return computeClientScoreAndSegment(c, allTenantPurchases);
  });

  // If merging, update existing or add new
  if (!overwrite) {
    finalClients.forEach(newC => {
      const idx = db.clients.findIndex(c => c.email.toLowerCase() === newC.email.toLowerCase() && c.tenantId === tenantId);
      if (idx !== -1) {
        // Merge score calculation with existing
        db.clients[idx] = { ...db.clients[idx], ...newC };
      } else {
        db.clients.push(newC);
      }
    });
    db.purchases.push(...processedPurchases);
  } else {
    db.clients.push(...finalClients);
    db.purchases.push(...processedPurchases);
  }

  // Create an automated success insight for the dashboard / alerts feed
  const newInsight: Insight = {
    id: `ins-${Date.now()}`,
    tenantId,
    type: "success",
    text: `Importação em lote concluída! ${finalClients.length} clientes e ${processedPurchases.length} compras processados, cruzados e segmentados automaticamente com IA.`,
    date: new Date().toISOString(),
    read: false
  };
  db.insights.push(newInsight);

  saveDB(db);

  res.json({
    success: true,
    importedClientsCount: finalClients.length,
    importedPurchasesCount: processedPurchases.length,
    insight: newInsight
  });
});

// ----------------------------------------------------
// AI SERVICE ROUTERS (GEMINI INTEGRATION)
// ----------------------------------------------------

// Chatbot executive advisor endpoint
app.post("/api/ai/advisor", authMiddleware, roleMiddleware(["super_admin", "manager"]), tenantMiddleware, async (req: any, res: any) => {
  const { tenantId, message, chatHistory } = req.body;
  if (!tenantId || !message) {
    return res.status(400).json({ error: "tenantId e message são obrigatórios" });
  }

  // Load context from tenant
  const db = loadDB();
  const tenant = db.tenants.find(t => t.id === tenantId);
  const clients = db.clients.filter(c => c.tenantId === tenantId);
  const purchases = db.purchases.filter(p => p.tenantId === tenantId);

  // Compute stats to send in context
  const totalRevenue = purchases.reduce((sum, p) => sum + p.amount, 0);
  const clientCount = clients.length;
  const ticketMedio = clientCount > 0 ? totalRevenue / purchases.length : 0;

  const segmentCounts = {
    'VIP Elite': clients.filter(c => c.segment === 'VIP Elite').length,
    'Loyal Customers': clients.filter(c => c.segment === 'Loyal Customers').length,
    'Promo Hunters': clients.filter(c => c.segment === 'Promo Hunters').length,
    'Churn Risk': clients.filter(c => c.segment === 'Churn Risk').length,
  };

  const revenueBySegment = clients.reduce((acc, c) => {
    acc[c.segment] = (acc[c.segment] || 0) + c.totalSpent;
    return acc;
  }, {} as Record<string, number>);

  const systemInstruction = `Você é o Advisor Executivo da plataforma SaaS "PersonaX Intelligence".
Seu objetivo é ajudar Gestores e Super Admins a tomar decisões corporativas extremamente estratégicas com base nos dados reais de seus clientes.
Seja profissional, corporativo, visionário e use dados literais fornecidos.

DADOS REAIS DA EMPRESA ATUAL (${tenant ? tenant.name : 'Empresa'}):
- Total de Receita Acumulada: R$ ${totalRevenue.toFixed(2)}
- Ticket Médio por Compra: R$ ${ticketMedio.toFixed(2)}
- Clientes Ativos Totais: ${clientCount}
- Distribuição de Segmentação IA de Clientes:
  - VIP Elite (score 90-150): ${segmentCounts['VIP Elite']} clientes (Faturamento acumulado: R$ ${(revenueBySegment['VIP Elite'] || 0).toFixed(2)})
  - Loyal Customers (score 65-89): ${segmentCounts['Loyal Customers']} clientes (Faturamento acumulado: R$ ${(revenueBySegment['Loyal Customers'] || 0).toFixed(2)})
  - Promo Hunters (score 35-64): ${segmentCounts['Promo Hunters']} clientes (Faturamento acumulado: R$ ${(revenueBySegment['Promo Hunters'] || 0).toFixed(2)})
  - Churn Risk (score 0-34): ${segmentCounts['Churn Risk']} clientes (Faturamento acumulado: R$ ${(revenueBySegment['Churn Risk'] || 0).toFixed(2)})

Lista de Clientes Detalhada:
${JSON.stringify(clients.map(c => ({ nome: c.name, score: c.score, segmento: c.segment, faturamentoTotal: c.totalSpent, compras: c.purchaseCount })), null, 2)}

Responda em português de forma clara, utilizando bullet points para facilitar a leitura. Dê conselhos práticos e insights reais sobre retenção de clientes, diminuição de churn e aumento de ROI.`;

  const openai = initOpenAI();
  if (openai) {
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemInstruction },
          ...chatHistory.map((h: any) => ({
            role: h.sender === "user" ? "user" : "assistant",
            content: h.text
          })),
          { role: "user", content: message }
        ],
        temperature: 0.7,
      });

      const responseText = response.choices[0]?.message?.content || "Desculpe, não consegui processar essa resposta.";
      return res.json({ reply: responseText });
    } catch (err: any) {
      console.error("OpenAI Advisor API Error:", err);
      // Fallback response inside error handler
      return res.json({
        reply: `### Análise Estratégica Fallback (Offline)

Detectamos uma flutuação ou indisponibilidade temporária de conexão com o satélite da IA, mas processei sua consulta localmente nos seus dados de negócio:

1. **Análise de Faturamento**: Seu faturamento total de R$ ${totalRevenue.toFixed(2)} é impulsionado majoritariamente pelo segmento **VIP Elite** (${segmentCounts['VIP Elite']} clientes).
2. **Recomendação Prioritária**: Temos atualmente **${segmentCounts['Churn Risk']} clientes em Risco de Churn**. Recomendamos ativar uma campanha promocional direcionada de reengajamento via Whatsapp para reduzir esse risco.
3. **Plano de Ação**: 
   - Aumentar o ticket médio de R$ ${ticketMedio.toFixed(2)} incentivando Cross-selling para os **Loyal Customers**.
   - Criar incentivos VIP com experiências de marca personalizadas.`
      });
    }
  } else {
    // Elegant fallback simulation
    const simulatedAnswers = [
      `### Insights Executivos de Vendas para ${tenant ? tenant.name : 'sua Empresa'}

Analisando a estrutura dos seus dados de vendas, aqui estão as principais observações estratégicas:

1. **Concentração de Faturamento**:
   * O maior volume financeiro acumulado provém dos seus clientes **VIP Elite** (${segmentCounts['VIP Elite']} ativos). Cada um deles tem alta recorrência e representam a espinha dorsal do seu negócio.
2. **Mitigação de Churn**:
   * Você possui atualmente **${segmentCounts['Churn Risk']} clientes em Churn Risk**. Isso representa potenciais vendas perdidas. Propomos uma campanha automatizada de cupom de reativação via **Push** ou **WhatsApp**.
3. **Alavancagem de Ticket Médio**:
   * Seu ticket médio atual é de **R$ ${ticketMedio.toFixed(2)}**. Oferecer frete grátis ou pacotes de produtos em compras acima de R$ ${(ticketMedio * 1.3).toFixed(0)} elevará esse KPI substancialmente.`,
      `### Como otimizar as vendas com inteligência de dados?

Aqui está um roadmap personalizado baseado nos clientes cadastrados:

* **Estratégia VIP**: Ofereça atendimento humanizado em 1 via para o segmento VIP Elite. Eles têm pontuações de engajamento saudáveis e respondem muito bem a lançamentos exclusivos.
* **Loyal Customers**: Crie um clube de pontos. Eles precisam de um pequeno empurrão para se tornarem VIPs de elite.
* **Promo Hunters**: Evite enviar promoções em massa. Use IA para recomendar cupons específicos apenas para itens com margem alta.`
    ];

    const randomAnswer = simulatedAnswers[Math.floor(Math.random() * simulatedAnswers.length)];
    return res.json({ reply: randomAnswer });
  }
});

// Campaign generation endpoint
app.post("/api/ai/generate-campaign", authMiddleware, roleMiddleware(["super_admin", "manager", "marketing"]), tenantMiddleware, async (req: any, res: any) => {
  const { tenantId, name, segment, channel } = req.body;
  if (!tenantId || !segment || !channel) {
    return res.status(400).json({ error: "Faltando parâmetros de campanha" });
  }

  // Find business details
  let tenantName = "PersonaX Brand";
  let tenantSector = "Varejo";

  const client = getSupabaseClient(req);
  if (client) {
    try {
      const { data: comp } = await client.from("companies").select("*").eq("id", tenantId).single();
      if (comp) {
        tenantName = comp.name;
        tenantSector = comp.industry || "Varejo";
      }
    } catch (e) {
      console.error(e);
    }
  } else {
    const db = loadDB();
    const tenant = db.tenants.find(t => t.id === tenantId);
    if (tenant) {
      tenantName = tenant.name;
      tenantSector = tenant.sector || "Varejo";
    }
  }

  const prompt = `Gere o texto completo de uma campanha de marketing personalizada para a empresa "${tenantName}" no setor de "${tenantSector}".
Público Alvo (Segmento IA): "${segment}"
Canal de Comunicação: "${channel}" (pode ser email, whatsapp ou push)

Siga estas regras para cada canal:
- Para email: Gere um campo "Assunto" forte com gatilho mental e um corpo de email sofisticado em HTML/Markdown.
- Para whatsapp: Use emojis apropriados, parágrafos curtos, chamadas diretas para ação e um tom persuasivo e amigável.
- Para push: Mensagem curta de no máximo 150 caracteres, impactante e com urgência.

Formato de saída:
Se for email, retorne primeiro uma linha escrita "ASSUNTO: <assunto>" e depois o corpo.
Se for whatsapp ou push, retorne o texto direto.`;

  let subject = "Campanha Gerada pela IA";
  let content = "";

  const openai = initOpenAI();
  if (openai) {
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.8,
      });
      const generated = response.choices[0]?.message?.content || "";

      content = generated;
      if (channel === "email" && generated.toUpperCase().startsWith("ASSUNTO:")) {
        const lines = generated.split("\n");
        subject = lines[0].replace(/ASSUNTO:/i, "").trim();
        content = lines.slice(1).join("\n").trim();
      }
    } catch (err) {
      console.error("OpenAI Campaign API Error:", err);
    }
  }

  // Fallback if Gemini unavailable
  if (!content) {
    if (channel === "email") {
      subject = segment === "VIP Elite"
        ? "⭐ Convite Exclusivo: Preview da Nova Coleção de Luxo"
        : segment === "Churn Risk"
        ? "❤️ Sentimos sua falta! Volte hoje com cupom de R$ 50"
        : "🔥 Novas ofertas selecionadas especialmente para você!";
      content = `Prezado cliente, \n\nSabemos que você aprecia qualidade e atenção personalizada. Por ser parte essencial do nosso segmento **${segment}**, preparamos um benefício incrível.\n\nUse o cupom especial **SaaSX${segment.replace(/\s+/g, '').toUpperCase()}** e desfrute de condições imbatíveis em todo o site.\n\nAtenciosamente,\nEquipe de Marketing e Vendas`;
    } else if (channel === "whatsapp") {
      content = segment === "VIP Elite"
        ? "Olá! Tudo bem? ✨ Como você é um dos nossos clientes VIP Elite, gostaríamos de compartilhar em primeiríssima mão nosso novo catálogo! Acesse o link exclusivo para garantir os melhores itens antes de todo mundo: https://bit.ly/prive-vip 🚀"
        : "Olá! Faz algum tempo que não nos vemos. 🥺 Preparamos um presente especial para sua volta: frete grátis em todo o site + R$ 30,00 de desconto no cupom VOLTAJA. Clique aqui: https://bit.ly/cupom-volta";
    } else {
      content = segment === "VIP Elite"
        ? "Exclusivo VIP: Lançamento de novos produtos com pré-venda liberada agora!"
        : "Última chance! Cupom com 15% de desconto expira em 2 horas. Aproveite!";
    }
  }

  const campaignId = crypto.randomUUID();

  if (client) {
    try {
      const { data, error } = await client.from("campaigns").insert({
        id: campaignId,
        company_id: tenantId,
        title: name || `IA - ${segment} [${channel.toUpperCase()}]`,
        channel,
        content: channel === "email" ? `Assunto: ${subject}\n\n${content}` : content,
        status: "Draft"
      }).select().single();

      if (error) throw error;
      return res.json({
        id: data.id,
        tenantId: data.company_id,
        name: data.title,
        segment: segment,
        channel: data.channel,
        content: data.content,
        status: data.status,
        createdAt: data.created_at
      });
    } catch (err) {
      console.error("Supabase campaign insertion error:", err);
    }
  }

  const db = loadDB();
  const newCampaign: Campaign = {
    id: campaignId,
    tenantId,
    name: name || `IA - ${segment} [${channel.toUpperCase()}]`,
    segment,
    channel,
    subject: channel === "email" ? subject : undefined,
    content: content,
    status: "Draft",
    createdAt: new Date().toISOString()
  };

  db.campaigns.push(newCampaign);
  saveDB(db);

  res.json(newCampaign);
});

// Post campaign trigger
app.post("/api/campaigns/send", authMiddleware, roleMiddleware(["super_admin", "manager", "marketing"]), tenantMiddleware, async (req: any, res: any) => {
  const { id, tenantId } = req.body;
  if (!id || !tenantId) return res.status(400).json({ error: "Faltando parâmetros" });

  const client = getSupabaseClient(req);
  if (client) {
    try {
      const { data, error } = await client.from("campaigns").update({
        status: "Sent",
        sent_at: new Date().toISOString()
      }).eq("id", id).eq("company_id", tenantId).select().single();

      if (error) throw error;

      // Create log/insight in local simulation or log
      const sentInsight: Insight = {
        id: `ins-${Date.now()}`,
        tenantId,
        type: "info",
        text: `Campanha "${data.title}" disparada com sucesso para o canal ${data.channel.toUpperCase()}.`,
        date: new Date().toISOString(),
        read: false
      };
      const db = loadDB();
      db.insights.push(sentInsight);
      saveDB(db);

      return res.json({
        id: data.id,
        tenantId: data.company_id,
        name: data.title,
        segment: "Clientes Segmentados",
        channel: data.channel,
        content: data.content,
        status: data.status as any,
        createdAt: data.created_at,
        sentDate: data.sent_at
      });
    } catch (err) {
      console.error("Supabase update campaign status error:", err);
    }
  }

  const db = loadDB();
  const campaignIdx = db.campaigns.findIndex(c => c.id === id && c.tenantId === tenantId);
  if (campaignIdx === -1) return res.status(404).json({ error: "Campanha não encontrada" });

  db.campaigns[campaignIdx].status = "Sent";
  db.campaigns[campaignIdx].sentDate = new Date().toISOString();

  // Create an insight log
  const sentInsight: Insight = {
    id: `ins-${Date.now()}`,
    tenantId,
    type: "info",
    text: `Campanha "${db.campaigns[campaignIdx].name}" disparada com sucesso para o canal ${db.campaigns[campaignIdx].channel.toUpperCase()} (${db.campaigns[campaignIdx].segment}).`,
    date: new Date().toISOString(),
    read: false
  };
  db.insights.push(sentInsight);

  saveDB(db);
  res.json(db.campaigns[campaignIdx]);
});

// Social Media AI generator
app.post("/api/ai/generate-social", authMiddleware, roleMiddleware(["super_admin", "manager", "marketing"]), tenantMiddleware, async (req: any, res: any) => {
  const { tenantId, theme, channel } = req.body;
  if (!tenantId || !theme || !channel) {
    return res.status(400).json({ error: "Faltando parâmetros para post social" });
  }

  let tenantName = "PersonaX Brand";
  let tenantSector = "Varejo Corporativo";

  const client = getSupabaseClient(req);
  if (client) {
    try {
      const { data: comp } = await client.from("companies").select("*").eq("id", tenantId).single();
      if (comp) {
        tenantName = comp.name;
        tenantSector = comp.industry || "Varejo Corporativo";
      }
    } catch (e) {
      console.error(e);
    }
  } else {
    const db = loadDB();
    const tenant = db.tenants.find(t => t.id === tenantId);
    if (tenant) {
      tenantName = tenant.name;
      tenantSector = tenant.sector || "Varejo Corporativo";
    }
  }

  const prompt = `Gere uma publicação corporativa elegante para redes sociais da empresa "${tenantName}" do ramo de "${tenantSector}".
Canal: "${channel}" (Instagram, LinkedIn, Facebook ou Twitter)
Tema da Postagem: "${theme}"

Retorne o seguinte formato JSON:
{
  "title": "Título conciso da ideia do post",
  "content": "Instruções visuais para a imagem ou vídeo do post",
  "caption": "Legenda persuasiva e cativante incluindo emojis adequados",
  "hashtags": ["lista", "de", "hashtags", "sem", "o", "simbolo", "de", "hashtag"]
}

Retorne APENAS o JSON puro. Sem blocos de código ou markdown como \`\`\`json.`;

  let title = `Post IA: ${theme}`;
  let content = `Arte elegante com os dizeres: "${theme}".`;
  let caption = `Abordagem para "${theme}" foca em otimizar resultados.`;
  let hashtags = ["marketing", "SaaS"];

  const openai = initOpenAI();
  if (openai) {
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
        temperature: 0.8
      });
      const responseText = response.choices[0]?.message?.content || "{}";
      const parsed = JSON.parse(responseText.trim());
      title = parsed.title || title;
      content = parsed.content || content;
      caption = parsed.caption || caption;
      hashtags = parsed.hashtags || hashtags;
    } catch (err) {
      console.error("OpenAI Social API Error:", err);
    }
  }

  const db = loadDB();
  const newPost: SocialPost = {
    id: `post-${Date.now()}`,
    tenantId,
    title,
    content,
    caption,
    hashtags,
    date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(), // scheduled for 2 days from now
    channel: channel.toLowerCase() as any,
    status: "Scheduled"
  };

  db.socialPosts.push(newPost);
  saveDB(db);

  res.json(newPost);
});

// Social media status updater
app.post("/api/social/publish", authMiddleware, roleMiddleware(["super_admin", "manager", "marketing"]), tenantMiddleware, (req: any, res: any) => {
  const { id, tenantId } = req.body;
  if (!id || !tenantId) return res.status(400).json({ error: "Parâmetros insuficientes" });

  const db = loadDB();
  const postIdx = db.socialPosts.findIndex(s => s.id === id && s.tenantId === tenantId);
  if (postIdx === -1) return res.status(404).json({ error: "Post não encontrado" });

  db.socialPosts[postIdx].status = "Published";
  db.socialPosts[postIdx].date = new Date().toISOString();

  saveDB(db);
  res.json(db.socialPosts[postIdx]);
});

// Recommendation engine endpoint
app.post("/api/ai/recommendations", authMiddleware, roleMiddleware(["super_admin", "manager", "marketing"]), tenantMiddleware, async (req: any, res: any) => {
  const { tenantId } = req.body;
  if (!tenantId) return res.status(400).json({ error: "tenantId é requerido" });

  let clients: Client[] = [];
  let purchases: Purchase[] = [];

  const client = getSupabaseClient(req);
  if (client) {
    try {
      const [custRes, purchRes] = await Promise.all([
        client.from("customers").select("*").eq("company_id", tenantId),
        client.from("purchases").select("*").eq("company_id", tenantId)
      ]);
      if (custRes.data) {
        clients = custRes.data.map(c => ({
          id: c.id,
          tenantId: c.company_id,
          name: c.name,
          email: c.email,
          city: c.city || "Não informada",
          score: c.score || 15,
          segment: c.segment || "Churn Risk",
          lastPurchaseDate: "-",
          recencyScore: 0,
          frequencyScore: 0,
          ticketScore: 0,
          engagementScore: 15,
          totalSpent: 0,
          purchaseCount: 0
        }));
      }
      if (purchRes.data) {
        purchases = purchRes.data.map(p => {
          const cl = clients.find(c => c.id === p.customer_id);
          return {
            id: p.id,
            tenantId: p.company_id,
            clientId: p.customer_id,
            clientName: cl ? cl.name : "Cliente Desconhecido",
            amount: parseFloat(p.value) || 0,
            date: p.purchase_date,
            category: "Varejo",
            items: ["Produto"]
          };
        });
      }
    } catch (e) {
      console.error(e);
    }
  }

  if (clients.length === 0) {
    const db = loadDB();
    clients = db.clients.filter(c => c.tenantId === tenantId);
    purchases = db.purchases.filter(p => p.tenantId === tenantId);
  }

  // Generate recommendations for top 4 clients
  const targetClients = clients.slice(0, 4);

  const productList = Array.from(new Set(purchases.flatMap(p => p.items)));
  if (productList.length === 0) {
    productList.push("Produto Prime", "Oferta Vip", "Kit Especial");
  }

  const prompt = `Analise a base de clientes e recomende produtos adequados baseados no histórico fornecido.
Produtos Disponíveis: ${JSON.stringify(productList)}
Clientes: ${JSON.stringify(targetClients.map(c => ({ id: c.id, nome: c.name, segmento: c.segment, faturamento: c.totalSpent })))}
Compras Recentes: ${JSON.stringify(purchases.map(p => ({ clientId: p.clientId, items: p.items, valor: p.amount })))}

Retorne um JSON contendo uma lista de recomendações. O formato exato do JSON deve ser:
[
  {
    "clientId": "id_do_cliente",
    "clientName": "nome_do_cliente",
    "recommendedProducts": ["Produto 1", "Produto 2"],
    "reason": "Explicação curta e persuasiva do porquê esse produto se adequa ao comportamento e segmento de compra dele.",
    "confidence": 92
  }
]

Retorne APENAS o JSON puro. Sem blocos de código markdown ou tags.`;

  const openai = initOpenAI();
  if (openai) {
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
        temperature: 0.7
      });

      const responseText = response.choices[0]?.message?.content || "[]";
      const parsed = JSON.parse(responseText.trim());
      return res.json(parsed);
    } catch (err) {
      console.error("OpenAI Recommendations API Error, using fallback:", err);
    }
  }

  // Fallback recommendations if offline
  const fallbacks: Recommendation[] = targetClients.map((c, idx) => {
    const isFashion = purchases.some(p => p.category.includes("Roupa") || p.category.includes("Vestido"));
    const recs = isFashion
      ? [["Bolsa de Couro Saffiano", "Blazer Alfaiataria Navy"], ["Sapatos Oxford Premium", "Relógio de Pulso Chrono"], ["Óculos de Sol Aviador", "Lenço Seda Estampada"]][idx % 3]
      : [["Serviço de Auditoria Cloud", "Plano Corporativo Plus"], ["Consultoria Semestral SEO", "Workshop Conversion Rate"], ["Suporte SLA 24/7", "Add-on AI Analytics"]][idx % 3];

    return {
      id: `rec-${idx}-${Date.now()}`,
      clientId: c.id,
      clientName: c.name,
      recommendedProducts: recs,
      reason: c.segment === "VIP Elite"
        ? "Cliente de altíssimo padrão com histórico de compras premium. Recomenda-se itens exclusivos de alta margem."
        : c.segment === "Churn Risk"
        ? "Cliente inativo há algum tempo. Itens de ticket médio combinados com descontos fortes de reengajamento são ideais."
        : "Recomendado com base nas últimas categorias acessadas e comportamento de compras de recorrência periódica.",
      confidence: Math.floor(Math.random() * 20) + 75
    };
  });

  res.json(fallbacks);
});


// ----------------------------------------------------
// VITE CLIENT ROUTING / PRODUCTION SETUP
// ----------------------------------------------------

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`PersonaX Intelligence is listening on http://localhost:${PORT}`);
  });
}

startServer();

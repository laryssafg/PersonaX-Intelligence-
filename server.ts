import express from "express";
import path from "path";
import fs from "fs";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { Tenant, Client, Purchase, Campaign, SocialPost, Insight, Recommendation } from "./src/types";

dotenv.config();

const app = express();
const PORT = 3000;
const DB_FILE = path.join(process.cwd(), "db.json");

// Parse JSON bodies
app.use(express.json());

// Initialize Gemini Client
let ai: GoogleGenAI | null = null;
const initGemini = () => {
  if (!ai) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && apiKey !== "MY_GEMINI_API_KEY") {
      try {
        ai = new GoogleGenAI({
          apiKey: apiKey,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build',
            }
          }
        });
        console.log("Gemini API client initialized successfully.");
      } catch (err) {
        console.error("Failed to initialize Gemini Client:", err);
      }
    } else {
      console.log("GEMINI_API_KEY not found or is placeholder. Running with rule-based smart AI simulations.");
    }
  }
  return ai;
};

// Seed Data
const initialTenants: Tenant[] = [
  {
    id: "tenant-1",
    name: "Aura Boutique & E-commerce",
    sector: "Moda & Varejo",
    plan: "Pro",
    logo: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=80&h=80&fit=crop&q=80",
    createdAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "tenant-2",
    name: "NexTech Software B2B",
    sector: "Tecnologia & SaaS",
    plan: "Enterprise",
    logo: "https://images.unsplash.com/photo-1551434678-e076c223a692?w=80&h=80&fit=crop&q=80",
    createdAt: new Date(Date.now() - 120 * 24 * 60 * 60 * 1000).toISOString(),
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
  if (!fs.existsSync(DB_FILE)) {
    const defaultDB: DBStructure = {
      tenants: initialTenants,
      clients: initialClients,
      purchases: initialPurchases,
      campaigns: initialCampaigns,
      socialPosts: initialSocialPosts,
      insights: initialInsights,
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(defaultDB, null, 2), "utf8");
    return defaultDB;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, "utf8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("Error reading database file, resetting:", err);
    const defaultDB: DBStructure = {
      tenants: initialTenants,
      clients: initialClients,
      purchases: initialPurchases,
      campaigns: initialCampaigns,
      socialPosts: initialSocialPosts,
      insights: initialInsights,
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(defaultDB, null, 2), "utf8");
    return defaultDB;
  }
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
app.get("/api/tenants", (req, res) => {
  const db = loadDB();
  res.json(db.tenants);
});

// Create tenant (Multi-tenant onboarding)
app.post("/api/tenants", (req, res) => {
  const { name, sector, plan } = req.body;
  if (!name || !sector) {
    return res.status(400).json({ error: "Nome e Setor são obrigatórios" });
  }
  const db = loadDB();
  const id = `tenant-${Date.now()}`;
  const newTenant: Tenant = {
    id,
    name,
    sector,
    plan: plan || "Basic",
    createdAt: new Date().toISOString()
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

// Get tenant specific data
app.get("/api/data", (req, res) => {
  const { tenantId } = req.query;
  if (!tenantId) {
    return res.status(400).json({ error: "tenantId é obrigatório" });
  }
  const db = loadDB();

  const clients = db.clients.filter(c => c.tenantId === tenantId);
  const purchases = db.purchases.filter(p => p.tenantId === tenantId);
  const campaigns = db.campaigns.filter(c => c.tenantId === tenantId);
  const socialPosts = db.socialPosts.filter(s => s.tenantId === tenantId);
  const insights = db.insights.filter(i => i.tenantId === tenantId);

  // Dynamic products list for suggestions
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
app.post("/api/clients", (req, res) => {
  const { tenantId, name, email, city, engagement } = req.body;
  if (!tenantId || !name || !email) {
    return res.status(400).json({ error: "Dados inválidos para registrar cliente" });
  }

  const db = loadDB();
  const id = `client-${Date.now()}`;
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
app.post("/api/purchases", (req, res) => {
  const { tenantId, clientId, amount, category, items } = req.body;
  if (!tenantId || !clientId || !amount || !items || items.length === 0) {
    return res.status(400).json({ error: "Informações de compra incompletas." });
  }

  const db = loadDB();

  const clientIdx = db.clients.findIndex(c => c.id === clientId && c.tenantId === tenantId);
  if (clientIdx === -1) {
    return res.status(404).json({ error: "Cliente não encontrado ou não pertence a este tenant." });
  }

  const client = db.clients[clientIdx];

  // Create purchase
  const pId = `p-${Date.now()}`;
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
app.delete("/api/clients/:id", (req, res) => {
  const { id } = req.params;
  const { tenantId } = req.query;
  if (!id || !tenantId) return res.status(400).json({ error: "Parâmetros insuficientes" });

  const db = loadDB();
  db.clients = db.clients.filter(c => !(c.id === id && c.tenantId === tenantId));
  db.purchases = db.purchases.filter(p => !(p.clientId === id && p.tenantId === tenantId));
  saveDB(db);
  res.json({ success: true });
});

// ----------------------------------------------------
// AI SERVICE ROUTERS (GEMINI INTEGRATION)
// ----------------------------------------------------

// Chatbot executive advisor endpoint
app.post("/api/ai/advisor", async (req, res) => {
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

  const gemini = initGemini();
  if (gemini) {
    try {
      const response = await gemini.models.generateContent({
        model: "gemini-3.5-flash",
        contents: [
          ...chatHistory.map((h: any) => ({
            role: h.sender === "user" ? "user" : "model",
            parts: [{ text: h.text }]
          })),
          { role: "user", parts: [{ text: message }] }
        ],
        config: {
          systemInstruction,
          temperature: 0.7,
        }
      });

      const responseText = response.text || "Desculpe, não consegui processar essa resposta.";
      return res.json({ reply: responseText });
    } catch (err: any) {
      console.error("Gemini Advisor API Error:", err);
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
app.post("/api/ai/generate-campaign", async (req, res) => {
  const { tenantId, name, segment, channel } = req.body;
  if (!tenantId || !segment || !channel) {
    return res.status(400).json({ error: "Faltando parâmetros de campanha" });
  }

  const db = loadDB();
  const tenant = db.tenants.find(t => t.id === tenantId);

  const prompt = `Gere o texto completo de uma campanha de marketing personalizada para a empresa "${tenant ? tenant.name : 'PersonaX Brand'}" no setor de "${tenant ? tenant.sector : 'Varejo'}".
Público Alvo (Segmento IA): "${segment}"
Canal de Comunicação: "${channel}" (pode ser email, whatsapp ou push)

Siga estas regras para cada canal:
- Para email: Gere um campo "Assunto" forte com gatilho mental e um corpo de email sofisticado em HTML/Markdown.
- Para whatsapp: Use emojis apropriados, parágrafos curtos, chamadas diretas para ação e um tom persuasivo e amigável.
- Para push: Mensagem curta de no máximo 150 caracteres, impactante e com urgência.

Formato de saída:
Se for email, retorne primeiro uma linha escrita "ASSUNTO: <assunto>" e depois o corpo.
Se for whatsapp ou push, retorne o texto direto.`;

  const gemini = initGemini();
  if (gemini) {
    try {
      const response = await gemini.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          temperature: 0.8,
        }
      });
      const generated = response.text || "";

      // Save as draft in local database
      let subject = "Campanha Gerada pela IA";
      let content = generated;

      if (channel === "email" && generated.toUpperCase().startsWith("ASSUNTO:")) {
        const lines = generated.split("\n");
        subject = lines[0].replace(/ASSUNTO:/i, "").trim();
        content = lines.slice(1).join("\n").trim();
      }

      const newCampaign: Campaign = {
        id: `camp-${Date.now()}`,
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

      return res.json(newCampaign);
    } catch (err) {
      console.error("Gemini Campaign API Error:", err);
    }
  }

  // Fallback if Gemini unavailable
  let simulatedSubject = "";
  let simulatedContent = "";

  if (channel === "email") {
    simulatedSubject = segment === "VIP Elite"
      ? "⭐ Convite Exclusivo: Preview da Nova Coleção de Luxo"
      : segment === "Churn Risk"
      ? "❤️ Sentimos sua falta! Volte hoje com cupom de R$ 50"
      : "🔥 Novas ofertas selecionadas especialmente para você!";
    simulatedContent = `Prezado cliente, 

Sabemos que você aprecia qualidade e atenção personalizada. Por ser parte essencial do nosso segmento **${segment}**, preparamos um benefício incrível.

Use o cupom especial **SaaSX${segment.replace(/\s+/g, '').toUpperCase()}** e desfrute de condições imbatíveis em todo o site.

Atenciosamente,
Equipe de Marketing e Vendas`;
  } else if (channel === "whatsapp") {
    simulatedContent = segment === "VIP Elite"
      ? "Olá! Tudo bem? ✨ Como você é um dos nossos clientes VIP Elite, gostaríamos de compartilhar em primeiríssima mão nosso novo catálogo! Acesse o link exclusivo para garantir os melhores itens antes de todo mundo: https://bit.ly/prive-vip 🚀"
      : "Olá! Faz algum tempo que não nos vemos. 🥺 Preparamos um presente especial para sua volta: frete grátis em todo o site + R$ 30,00 de desconto no cupom VOLTAJA. Clique aqui: https://bit.ly/cupom-volta";
  } else {
    simulatedContent = segment === "VIP Elite"
      ? "Exclusivo VIP: Lançamento de novos produtos com pré-venda liberada agora!"
      : "Última chance! Cupom com 15% de desconto expira em 2 horas. Aproveite!";
  }

  const newCampaign: Campaign = {
    id: `camp-${Date.now()}`,
    tenantId,
    name: name || `IA - ${segment} [${channel.toUpperCase()}]`,
    segment,
    channel,
    subject: channel === "email" ? simulatedSubject : undefined,
    content: simulatedContent,
    status: "Draft",
    createdAt: new Date().toISOString()
  };

  db.campaigns.push(newCampaign);
  saveDB(db);

  res.json(newCampaign);
});

// Post campaign trigger
app.post("/api/campaigns/send", (req, res) => {
  const { id, tenantId } = req.body;
  if (!id || !tenantId) return res.status(400).json({ error: "Faltando parâmetros" });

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
app.post("/api/ai/generate-social", async (req, res) => {
  const { tenantId, theme, channel } = req.body;
  if (!tenantId || !theme || !channel) {
    return res.status(400).json({ error: "Faltando parâmetros para post social" });
  }

  const db = loadDB();
  const tenant = db.tenants.find(t => t.id === tenantId);

  const prompt = `Gere uma publicação corporativa elegante para redes sociais da empresa "${tenant ? tenant.name : 'PersonaX Client'}" do ramo de "${tenant ? tenant.sector : 'Varejo Corporativo'}".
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

  const gemini = initGemini();
  if (gemini) {
    try {
      const response = await gemini.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          temperature: 0.8
        }
      });

      const parsed = JSON.parse(response.text.trim());

      const newPost: SocialPost = {
        id: `post-${Date.now()}`,
        tenantId,
        title: parsed.title || `Post - ${theme}`,
        content: parsed.content || "Visual corporativo inteligente.",
        caption: parsed.caption || "Legenda em desenvolvimento.",
        hashtags: parsed.hashtags || ["sucesso", "SaaS", "marketing"],
        date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(), // scheduled for 2 days from now
        channel: channel.toLowerCase() as any,
        status: "Scheduled"
      };

      db.socialPosts.push(newPost);
      saveDB(db);

      return res.json(newPost);
    } catch (err) {
      console.error("Gemini Social API Error, using fallback:", err);
    }
  }

  // Fallback post
  const mockHashtags = ["personax", "negocios", theme.toLowerCase().replace(/\s+/g, ""), "inteligencia"];
  const newPost: SocialPost = {
    id: `post-${Date.now()}`,
    tenantId,
    title: `Post IA: ${theme}`,
    content: `Arte elegante em tons escuros e neon cyan com os dizeres: "${theme}". Logotipo sutil da empresa no canto inferior.`,
    caption: `No ecossistema corporativo atual, a inteligência de dados dita o sucesso. 💡\n\nNossa abordagem para "${theme}" foca exatamente em otimizar a experiência do cliente e maximizar os resultados reais de marketing e retenção. Se você quer de fato transformar dados em ações estratégicas, você precisa de processos refinados.\n\nFale conosco para agendar uma demonstração exclusiva! 🚀`,
    hashtags: mockHashtags,
    date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    channel: channel.toLowerCase() as any,
    status: "Scheduled"
  };

  db.socialPosts.push(newPost);
  saveDB(db);

  res.json(newPost);
});

// Social media status updater
app.post("/api/social/publish", (req, res) => {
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
app.post("/api/ai/recommendations", async (req, res) => {
  const { tenantId } = req.body;
  if (!tenantId) return res.status(400).json({ error: "tenantId é requerido" });

  const db = loadDB();
  const clients = db.clients.filter(c => c.tenantId === tenantId);
  const purchases = db.purchases.filter(p => p.tenantId === tenantId);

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

  const gemini = initGemini();
  if (gemini) {
    try {
      const response = await gemini.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          temperature: 0.7
        }
      });

      const parsed = JSON.parse(response.text.trim());
      return res.json(parsed);
    } catch (err) {
      console.error("Gemini Recommendations API Error, using fallback:", err);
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

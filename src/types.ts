export interface Tenant {
  id: string;
  tenant_id: string; // generated automatic key, e.g. tenant_renner_001
  name: string;      // Nome Fantasia
  legal_name?: string; // Razão Social
  cnpj?: string;
  sector: string;    // Setor de Atuação
  plan: 'Basic' | 'Pro' | 'Enterprise';
  status: 'Ativa' | 'Inativa' | 'Bloqueada';
  logo?: string;
  createdAt: string;
  
  // Seção 3 - Configurações da IA
  sales_channel?: 'Loja Física' | 'E-commerce' | 'Marketplace' | 'Omnichannel';
  currency?: 'BRL' | 'USD' | 'EUR';
  timezone?: string;
  language?: string;
  ai_modules?: string[]; // e.g. ['segmentacao', 'recomendacoes', 'campanhas', 'social_media', 'advisor']
  ai_sensitivity?: 'Conservadora' | 'Balanceada' | 'Agressiva';
}

export type UserRole = 'super_admin' | 'manager' | 'marketing';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  password_hash?: string; // or simulated password
  role: UserRole;
  company_id?: string | null; // Null or empty for super_admin
}

export interface Client {
  id: string;
  tenantId: string;
  name: string;
  email: string;
  city: string;
  score: number; // calculated 0 - 150
  segment: 'VIP Elite' | 'Loyal Customers' | 'Promo Hunters' | 'Churn Risk';
  lastPurchaseDate: string;
  recencyScore: number;
  frequencyScore: number;
  ticketScore: number;
  engagementScore: number;
  totalSpent: number;
  purchaseCount: number;
}

export interface Purchase {
  id: string;
  tenantId: string;
  clientId: string;
  clientName: string; // convenient caching
  amount: number;
  date: string;
  category: string;
  items: string[];
}

export interface Campaign {
  id: string;
  tenantId: string;
  name: string;
  segment: 'VIP Elite' | 'Loyal Customers' | 'Promo Hunters' | 'Churn Risk' | 'All';
  channel: 'email' | 'whatsapp' | 'push';
  subject?: string;
  content: string;
  status: 'Draft' | 'Sent';
  createdAt: string;
  sentDate?: string;
}

export interface SocialPost {
  id: string;
  tenantId: string;
  title: string;
  content: string;
  caption: string;
  hashtags: string[];
  date: string;
  channel: 'instagram' | 'linkedin' | 'facebook' | 'twitter';
  status: 'Draft' | 'Scheduled' | 'Published';
}

export interface Insight {
  id: string;
  tenantId: string;
  type: 'info' | 'success' | 'warning' | 'danger';
  text: string;
  date: string;
  read: boolean;
}

export interface ChatMessage {
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export interface Recommendation {
  id: string;
  clientId: string;
  clientName: string;
  recommendedProducts: string[];
  reason: string;
  confidence: number; // percentage
}

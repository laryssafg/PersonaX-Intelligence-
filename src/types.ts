export interface Tenant {
  id: string;
  name: string;
  sector: string;
  plan: 'Basic' | 'Pro' | 'Enterprise';
  logo?: string;
  createdAt: string;
}

export type UserRole = 'SUPER_ADMIN' | 'COMPANY_MANAGER';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  tenantId?: string; // Empty for Super Admin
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

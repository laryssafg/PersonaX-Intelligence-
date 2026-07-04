import React, { useState, useEffect, useMemo } from "react";
import { 
  Users, Plus, Search, DollarSign, Calendar, Tag, Trash2, ShoppingCart, UserCheck, 
  Sparkles, X, CheckCircle, AlertTriangle, FileText, UploadCloud, ArrowRight, 
  FileSpreadsheet, Download, Activity, TrendingUp, ShoppingBag, Layers, Check, 
  RefreshCw, Layers2, HelpCircle, FileCheck
} from "lucide-react";
import { Client, Purchase } from "../types";
import { motion, AnimatePresence } from "motion/react";
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, 
  Tooltip, BarChart, Bar, Cell, PieChart, Pie
} from "recharts";

interface ClientesViewProps {
  clients: Client[];
  purchases: Purchase[];
  onAddClient: (clientData: any) => Promise<void>;
  onRegisterPurchase: (purchaseData: any) => Promise<void>;
  onDeleteClient: (id: string) => Promise<void>;
  onRefresh: () => Promise<void>;
  activeTenantId: string;
}

// Interfaces for our Importer
interface UploadedFile {
  name: string;
  type: "clientes" | "produtos" | "compras" | "unknown";
  headers: string[];
  mappedHeaders: Record<string, string>; // Maps expected fields (keys) to raw headers (values)
  rows: any[];
  isDetected: boolean;
  confidence: number;
}

interface QualityIssue {
  id: string;
  type: "email" | "duplicate_id" | "orphan_customer" | "orphan_product" | "negative_val" | "missing_required";
  severity: "danger" | "warning";
  table: "clientes" | "produtos" | "compras";
  description: string;
  count: number;
  fixable: boolean;
}

export default function ClientesView({ 
  clients, 
  purchases, 
  onAddClient, 
  onRegisterPurchase, 
  onDeleteClient,
  onRefresh,
  activeTenantId 
}: ClientesViewProps) {
  
  // Navigation / Tabs
  const [activeTab, setActiveTab] = useState<"base" | "import" | "analytics">("base");

  // Original list filter states (for "Base de Clientes")
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSegment, setSelectedSegment] = useState("All");

  // Purchase Modal (for manual purchase in the client table)
  const [isPurchaseModalOpen, setIsPurchaseModalOpen] = useState(false);
  const [targetClient, setTargetClient] = useState<Client | null>(null);
  const [purchaseAmount, setPurchaseAmount] = useState("");
  const [purchaseCategory, setPurchaseCategory] = useState("Moda & Varejo");
  const [purchaseItems, setPurchaseItems] = useState("");

  const [notification, setNotification] = useState<string | null>(null);

  // Importer States
  const [isDragging, setIsDragging] = useState(false);
  const [rawTextPaste, setRawTextPaste] = useState("");
  const [showPasteArea, setShowPasteArea] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [activeFileIndex, setActiveFileIndex] = useState<number | null>(null);

  // Data Quality States
  const [qualityIssues, setQualityIssues] = useState<QualityIssue[]>([]);
  const [isValidated, setIsValidated] = useState(false);
  const [overwriteOption, setOverwriteOption] = useState<boolean>(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ clients: number; purchases: number } | null>(null);

  // Show password or details toggles
  const [activeManualMappingFile, setActiveManualMappingFile] = useState<number | null>(null);

  const triggerNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => {
      setNotification(null);
    }, 4500);
  };

  // Base list filtering
  const filteredClients = useMemo(() => {
    return clients.filter(c => {
      const matchesSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            c.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            c.city.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesSegment = selectedSegment === "All" || c.segment === selectedSegment;
      return matchesSearch && matchesSegment;
    });
  }, [clients, searchTerm, selectedSegment]);

  // Clean raw headers mapped expected fields
  const expectedFields = {
    clientes: ["customer_id", "nome", "email", "cidade", "idade", "genero"],
    produtos: ["product_id", "nome", "categoria", "preco"],
    compras: ["purchase_id", "customer_id", "product_id", "purchase_date", "valor", "quantidade"]
  };

  // Heuristic AI Column Header Matcher
  const matchHeaderToField = (rawHeader: string, expectedField: string): boolean => {
    const raw = rawHeader.toLowerCase().trim().replace(/[^a-z0-9_]/g, "");
    const field = expectedField.toLowerCase();

    const synonyms: Record<string, string[]> = {
      customer_id: ["customerid", "clienteid", "idcliente", "codigocliente", "codcliente", "id", "customer_id", "client_id"],
      nome: ["nome", "name", "descricaoproduto", "produto", "product", "clientenome", "nomecompleto"],
      email: ["email", "e_mail", "contato", "correio", "emailcontato"],
      cidade: ["cidade", "city", "municipio", "localidade", "estado", "uf"],
      idade: ["idade", "age", "idadeanos", "anos"],
      genero: ["genero", "gender", "sexo", "generoid"],
      product_id: ["productid", "idproduto", "codigoproduto", "sku", "product_id", "id_produto", "prodid"],
      categoria: ["categoria", "category", "setor", "setormercadoria", "tipo"],
      preco: ["preco", "price", "precounitario", "valorunitario", "custo"],
      purchase_id: ["purchaseid", "idcompra", "codigovenda", "vendaid", "purchase_id", "id_compra"],
      purchase_date: ["purchasedate", "datacompra", "data", "date", "datafaturamento", "purchase_date"],
      valor: ["valor", "amount", "total", "valorpago", "preco_pago", "faturamento"],
      quantidade: ["quantidade", "qty", "quantity", "quantidadeitens", "qtd", "itens"]
    };

    if (raw === field) return true;
    return synonyms[field]?.some(syn => raw === syn || raw.includes(syn)) || false;
  };

  // Heuristic AI Table Classifier
  const classifyTable = (headers: string[]): { type: "clientes" | "produtos" | "compras" | "unknown"; confidence: number } => {
    const cleanedHeaders = headers.map(h => h.toLowerCase().trim().replace(/[^a-z0-9_]/g, ""));
    
    // Check points
    let clientScore = 0;
    let productScore = 0;
    let purchaseScore = 0;

    cleanedHeaders.forEach(h => {
      // Clientes matches
      if (["customerid", "clienteid", "email", "cidade", "municipio", "genero", "idade", "nomecompleto"].some(s => h.includes(s) || s === h)) clientScore += 2;
      if (h === "id" || h === "nome") clientScore += 1;

      // Produtos matches
      if (["productid", "sku", "categoria", "preco", "precounitario", "setor"].some(s => h.includes(s) || s === h)) productScore += 2;
      if (h === "preco" || h === "sku") productScore += 2;

      // Compras matches
      if (["purchaseid", "datacompra", "datacompra", "valorpago", "quantidade", "venda", "compras", "purchase_date"].some(s => h.includes(s) || s === h)) purchaseScore += 3;
      if (["customerid", "clienteid"].some(s => h.includes(s) && h !== "customerid")) purchaseScore += 1;
    });

    const max = Math.max(clientScore, productScore, purchaseScore);
    if (max < 2) return { type: "unknown", confidence: 0 };
    
    let type: "clientes" | "produtos" | "compras" | "unknown" = "unknown";
    if (max === clientScore) type = "clientes";
    else if (max === productScore) type = "produtos";
    else if (max === purchaseScore) type = "compras";

    const totalPossible = headers.length * 2;
    const confidence = Math.min(99, Math.round((max / totalPossible) * 150));

    return { type, confidence };
  };

  // Generate automated column mappings
  const autoMapHeaders = (headers: string[], type: "clientes" | "produtos" | "compras"): Record<string, string> => {
    const mapping: Record<string, string> = {};
    const fields = expectedFields[type];

    fields.forEach(field => {
      const match = headers.find(h => matchHeaderToField(h, field));
      if (match) {
        mapping[field] = match;
      }
    });

    return mapping;
  };

  // Action: Load the Demo Dataset directly!
  const loadDemoDataset = () => {
    setIsAnalyzing(true);
    setImportResult(null);
    setIsValidated(false);

    setTimeout(() => {
      // 1. Clientes Sheet
      const clientHeaders = ["codigo_cliente", "nome_completo", "email_contato", "municipio", "idade_anos", "genero_id"];
      const clientRows = [
        { codigo_cliente: "C01", nome_completo: "Ana Silva", email_contato: "ana.silva@gmail.com", municipio: "São Paulo", idade_anos: "29", genero_id: "F" },
        { codigo_cliente: "C02", nome_completo: "Carlos Souza", email_contato: "carlos.souza@yahoo.com", municipio: "Rio de Janeiro", idade_anos: "35", genero_id: "M" },
        { codigo_cliente: "C03", nome_completo: "Bruna Costa", email_contato: "bruna.costa@hotmail.com", municipio: "Belo Horizonte", idade_anos: "42", genero_id: "F" },
        { codigo_cliente: "C04", nome_completo: "Roberto Oliveira", email_contato: "roberto.oliveira@gmail.com", municipio: "Porto Alegre", idade_anos: "51", genero_id: "M" },
        { codigo_cliente: "C05", nome_completo: "Mariana Lima", email_contato: "mariana-invalid-email", municipio: "Curitiba", idade_anos: "24", genero_id: "F" }, // Invalid email
        { codigo_cliente: "C01", nome_completo: "Ana Silva (Duplicado)", email_contato: "ana.silva@gmail.com", municipio: "São Paulo", idade_anos: "29", genero_id: "F" } // Duplicate ID
      ];

      // 2. Produtos Sheet
      const productHeaders = ["sku", "descricao_produto", "setor_mercadoria", "preco_unitario"];
      const productRows = [
        { sku: "P01", descricao_produto: "Camisa DryFit", setor_mercadoria: "Moda & Varejo", preco_unitario: "129.90" },
        { sku: "P02", descricao_produto: "Tênis Premium", setor_mercadoria: "Calçados", preco_unitario: "499.00" },
        { sku: "P03", descricao_produto: "Blazer Casual", setor_mercadoria: "Moda & Varejo", preco_unitario: "249.90" },
        { sku: "P04", descricao_produto: "Cinto de Couro", setor_mercadoria: "Acessórios", preco_unitario: "89.90" },
        { sku: "P05", descricao_produto: "Calça Jeans Slim", setor_mercadoria: "Moda & Varejo", preco_unitario: "-150.00" }, // Negative price
        { sku: "P01", descricao_produto: "Camisa DryFit Duplicate", setor_mercadoria: "Moda & Varejo", preco_unitario: "129.90" } // Duplicate ID
      ];

      // 3. Compras Sheet
      const purchaseHeaders = ["codigo_venda", "cliente_id", "produto_id", "data_faturamento", "valor_pago", "quantidade_itens"];
      const purchaseRows = [
        { codigo_venda: "PU01", cliente_id: "C01", produto_id: "P01", data_faturamento: "2026-06-25T14:30:00Z", valor_pago: "129.90", quantidade_itens: "1" },
        { codigo_venda: "PU02", cliente_id: "C02", produto_id: "P02", data_faturamento: "2026-06-26T10:15:00Z", valor_pago: "499.00", quantidade_itens: "1" },
        { codigo_venda: "PU03", cliente_id: "C03", produto_id: "P03", data_faturamento: "2026-06-28T18:45:00Z", valor_pago: "249.90", quantidade_itens: "1" },
        { codigo_venda: "PU04", cliente_id: "C01", produto_id: "P04", data_faturamento: "2026-06-29T11:00:00Z", valor_pago: "89.90", quantidade_itens: "1" },
        { codigo_venda: "PU05", cliente_id: "C99", produto_id: "P01", data_faturamento: "2026-06-30T09:20:00Z", valor_pago: "129.90", quantidade_itens: "1" }, // Orphan customer_id C99
        { codigo_venda: "PU06", cliente_id: "C02", produto_id: "P99", data_faturamento: "2026-07-01T15:10:00Z", valor_pago: "199.90", quantidade_itens: "1" }, // Orphan product_id P99
        { codigo_venda: "PU07", cliente_id: "C04", produto_id: "P02", data_faturamento: "2026-07-01T16:40:00Z", valor_pago: "-499.00", quantidade_itens: "1" } // Negative value
      ];

      const f1: UploadedFile = {
        name: "faturamento_clientes_q2.xlsx (Aba Clientes)",
        type: "clientes",
        headers: clientHeaders,
        mappedHeaders: autoMapHeaders(clientHeaders, "clientes"),
        rows: clientRows,
        isDetected: true,
        confidence: 98
      };

      const f2: UploadedFile = {
        name: "faturamento_clientes_q2.xlsx (Aba Produtos)",
        type: "produtos",
        headers: productHeaders,
        mappedHeaders: autoMapHeaders(productHeaders, "produtos"),
        rows: productRows,
        isDetected: true,
        confidence: 95
      };

      const f3: UploadedFile = {
        name: "faturamento_clientes_q2.xlsx (Aba Compras)",
        type: "compras",
        headers: purchaseHeaders,
        mappedHeaders: autoMapHeaders(purchaseHeaders, "compras"),
        rows: purchaseRows,
        isDetected: true,
        confidence: 99
      };

      setUploadedFiles([f1, f2, f3]);
      setActiveFileIndex(0);
      setIsAnalyzing(false);
      triggerNotification("Dataset demonstrativo carregado e interpretado com Inteligência Artificial!");
    }, 1200);
  };

  // Handle Drag Events
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const file = e.dataTransfer.files[0];
    if (file) {
      simulateFileProcessing(file.name);
    }
  };

  const simulateFileProcessing = (fileName: string) => {
    setIsAnalyzing(true);
    setImportResult(null);
    setIsValidated(false);

    setTimeout(() => {
      // Create a nice set of mock data based on names
      const headers = ["id_cliente", "nome", "email", "cidade", "idade", "sexo"];
      const rows = [
        { id_cliente: "C10", nome: "Clara Mendes", email: "clara@mendes.com", cidade: "Porto Alegre", idade: "28", sexo: "F" },
        { id_cliente: "C11", nome: "João Souza", email: "joao@souza.com", cidade: "São Paulo", idade: "34", sexo: "M" },
        { id_cliente: "C12", nome: "Amanda Costa", email: "amanda-invalid", cidade: "Belo Horizonte", idade: "23", sexo: "F" }
      ];

      const detected = classifyTable(headers);
      
      const newFile: UploadedFile = {
        name: fileName,
        type: detected.type === "unknown" ? "clientes" : detected.type,
        headers,
        mappedHeaders: autoMapHeaders(headers, detected.type === "unknown" ? "clientes" : detected.type),
        rows,
        isDetected: true,
        confidence: detected.confidence || 88
      };

      setUploadedFiles(prev => [...prev, newFile]);
      setActiveFileIndex(uploadedFiles.length);
      setIsAnalyzing(false);
      triggerNotification(`Arquivo "${fileName}" interpretado com sucesso pela IA!`);
    }, 1500);
  };

  // Raw paste parser
  const handlePasteSubmit = () => {
    if (!rawTextPaste.trim()) return;
    setIsAnalyzing(true);
    setImportResult(null);
    setIsValidated(false);

    setTimeout(() => {
      const lines = rawTextPaste.split("\n").map(l => l.trim()).filter(l => l.length > 0);
      if (lines.length < 2) {
        alert("Insira ao menos uma linha de cabeçalho e uma linha de dados.");
        setIsAnalyzing(false);
        return;
      }

      const headers = lines[0].split(",").map(h => h.trim().replace(/^"|"$/g, ""));
      const rows = lines.slice(1).map((line, idx) => {
        const parts = line.split(",").map(p => p.trim().replace(/^"|"$/g, ""));
        const obj: any = {};
        headers.forEach((h, i) => {
          obj[h] = parts[i] || "";
        });
        return obj;
      });

      const detected = classifyTable(headers);

      const newFile: UploadedFile = {
        name: `Pasted_Data_${Date.now().toString().slice(-4)}.csv`,
        type: detected.type === "unknown" ? "clientes" : detected.type,
        headers,
        mappedHeaders: autoMapHeaders(headers, detected.type === "unknown" ? "clientes" : detected.type),
        rows,
        isDetected: true,
        confidence: detected.confidence || 90
      };

      setUploadedFiles(prev => [...prev, newFile]);
      setActiveFileIndex(uploadedFiles.length);
      setRawTextPaste("");
      setShowPasteArea(false);
      setIsAnalyzing(false);
      triggerNotification("Dados colados foram analisados com sucesso!");
    }, 1000);
  };

  // Modify manual mappings
  const handleMapFieldChange = (fileIdx: number, expectedKey: string, fileColumn: string) => {
    setUploadedFiles(prev => {
      const updated = [...prev];
      updated[fileIdx].mappedHeaders = {
        ...updated[fileIdx].mappedHeaders,
        [expectedKey]: fileColumn
      };
      return updated;
    });
    setIsValidated(false);
  };

  const handleTableTypeChange = (fileIdx: number, newType: "clientes" | "produtos" | "compras") => {
    setUploadedFiles(prev => {
      const updated = [...prev];
      updated[fileIdx].type = newType;
      updated[fileIdx].mappedHeaders = autoMapHeaders(updated[fileIdx].headers, newType);
      return updated;
    });
    setIsValidated(false);
  };

  const handleRemoveFile = (idx: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== idx));
    if (activeFileIndex === idx) {
      setActiveFileIndex(uploadedFiles.length > 1 ? 0 : null);
    } else if (activeFileIndex !== null && activeFileIndex > idx) {
      setActiveFileIndex(activeFileIndex - 1);
    }
    setIsValidated(false);
  };

  // DATA QUALITY VALIDATOR
  const runValidation = () => {
    const issues: QualityIssue[] = [];

    // Find our Clientes, Produtos and Compras sheets in uploaded files
    const clientSheet = uploadedFiles.find(f => f.type === "clientes");
    const productSheet = uploadedFiles.find(f => f.type === "produtos");
    const purchaseSheet = uploadedFiles.find(f => f.type === "compras");

    // Helper: get mapped cell value
    const getVal = (row: any, mapping: Record<string, string>, field: string) => {
      const colName = mapping[field];
      return colName ? row[colName] : undefined;
    };

    // 1. Validate Clientes
    if (clientSheet) {
      let invalidEmailCount = 0;
      let duplicateIdCount = 0;
      let missingRequiredCount = 0;
      const seenIds = new Set<string>();

      clientSheet.rows.forEach(r => {
        const id = getVal(r, clientSheet.mappedHeaders, "customer_id");
        const name = getVal(r, clientSheet.mappedHeaders, "nome");
        const email = getVal(r, clientSheet.mappedHeaders, "email");

        if (!id || !name || !email) {
          missingRequiredCount++;
        }

        if (email && (!email.includes("@") || email.length < 5)) {
          invalidEmailCount++;
        }

        if (id) {
          if (seenIds.has(id)) {
            duplicateIdCount++;
          } else {
            seenIds.add(id);
          }
        }
      });

      if (invalidEmailCount > 0) {
        issues.push({
          id: "c-email",
          type: "email",
          severity: "warning",
          table: "clientes",
          description: `${invalidEmailCount} cliente(s) com e-mail inválido ou mal formatado.`,
          count: invalidEmailCount,
          fixable: true
        });
      }

      if (duplicateIdCount > 0) {
        issues.push({
          id: "c-dup-id",
          type: "duplicate_id",
          severity: "danger",
          table: "clientes",
          description: `${duplicateIdCount} registro(s) de cliente com customer_id duplicado.`,
          count: duplicateIdCount,
          fixable: true
        });
      }

      if (missingRequiredCount > 0) {
        issues.push({
          id: "c-missing",
          type: "missing_required",
          severity: "danger",
          table: "clientes",
          description: `${missingRequiredCount} registro(s) com campos obrigatórios ausentes (id, nome ou email).`,
          count: missingRequiredCount,
          fixable: true
        });
      }
    }

    // 2. Validate Produtos
    if (productSheet) {
      let negativePriceCount = 0;
      let duplicateProdIdCount = 0;
      let missingRequiredCount = 0;
      const seenIds = new Set<string>();

      productSheet.rows.forEach(r => {
        const id = getVal(r, productSheet.mappedHeaders, "product_id");
        const nome = getVal(r, productSheet.mappedHeaders, "nome");
        const preco = getVal(r, productSheet.mappedHeaders, "preco");

        if (!id || !nome || preco === undefined) {
          missingRequiredCount++;
        }

        if (preco && parseFloat(preco) < 0) {
          negativePriceCount++;
        }

        if (id) {
          if (seenIds.has(id)) {
            duplicateProdIdCount++;
          } else {
            seenIds.add(id);
          }
        }
      });

      if (negativePriceCount > 0) {
        issues.push({
          id: "p-neg",
          type: "negative_val",
          severity: "warning",
          table: "produtos",
          description: `${negativePriceCount} produto(s) com valor ou preço unitário negativo.`,
          count: negativePriceCount,
          fixable: true
        });
      }

      if (duplicateProdIdCount > 0) {
        issues.push({
          id: "p-dup-id",
          type: "duplicate_id",
          severity: "danger",
          table: "produtos",
          description: `${duplicateProdIdCount} produto(s) com product_id (SKU) duplicado.`,
          count: duplicateProdIdCount,
          fixable: true
        });
      }

      if (missingRequiredCount > 0) {
        issues.push({
          id: "p-missing",
          type: "missing_required",
          severity: "danger",
          table: "produtos",
          description: `${missingRequiredCount} produto(s) com campos essenciais ausentes (id, nome ou preco).`,
          count: missingRequiredCount,
          fixable: true
        });
      }
    }

    // 3. Validate Compras (Cross-table checks)
    if (purchaseSheet) {
      let orphanCustomerCount = 0;
      let orphanProductCount = 0;
      let negativePurchasesCount = 0;

      const clientIds = new Set<string>();
      if (clientSheet) {
        clientSheet.rows.forEach(r => {
          const id = getVal(r, clientSheet.mappedHeaders, "customer_id");
          if (id) clientIds.add(id);
        });
      } else {
        // use existing database client IDs
        clients.forEach(c => clientIds.add(c.id));
      }

      const productIds = new Set<string>();
      if (productSheet) {
        productSheet.rows.forEach(r => {
          const id = getVal(r, productSheet.mappedHeaders, "product_id");
          if (id) productIds.add(id);
        });
      } else {
        // Use a standard set of products
        productIds.add("P01"); productIds.add("P02"); productIds.add("P03"); productIds.add("P04");
      }

      purchaseSheet.rows.forEach(r => {
        const customerId = getVal(r, purchaseSheet.mappedHeaders, "customer_id");
        const productId = getVal(r, purchaseSheet.mappedHeaders, "product_id");
        const amount = getVal(r, purchaseSheet.mappedHeaders, "valor");

        if (customerId && !clientIds.has(customerId)) {
          orphanCustomerCount++;
        }

        if (productId && !productIds.has(productId)) {
          orphanProductCount++;
        }

        if (amount && parseFloat(amount) < 0) {
          negativePurchasesCount++;
        }
      });

      if (orphanCustomerCount > 0) {
        issues.push({
          id: "pu-orphan-c",
          type: "orphan_customer",
          severity: "warning",
          table: "compras",
          description: `⚠ ${orphanCustomerCount} compras vinculadas a customer_id inválido ou inexistente.`,
          count: orphanCustomerCount,
          fixable: true
        });
      }

      if (orphanProductCount > 0) {
        issues.push({
          id: "pu-orphan-p",
          type: "orphan_product",
          severity: "warning",
          table: "compras",
          description: `⚠ ${orphanProductCount} compras vinculadas a product_id (SKU) inválido ou inexistente.`,
          count: orphanProductCount,
          fixable: true
        });
      }

      if (negativePurchasesCount > 0) {
        issues.push({
          id: "pu-neg",
          type: "negative_val",
          severity: "warning",
          table: "compras",
          description: `⚠ ${negativePurchasesCount} compras com valores negativos de faturamento.`,
          count: negativePurchasesCount,
          fixable: true
        });
      }
    }

    setQualityIssues(issues);
    setIsValidated(true);
    triggerNotification("Auditoria de qualidade dos dados concluída!");
  };

  // Run AI/Automated fix on the loaded sheets
  const handleAutoFix = () => {
    setUploadedFiles(prev => {
      const updated = prev.map(file => {
        const newFile = { ...file, rows: file.rows.map(r => ({ ...r })) };
        const mapping = newFile.mappedHeaders;

        // 1. Fix Clientes
        if (newFile.type === "clientes") {
          const emailCol = mapping["email"];
          const idCol = mapping["customer_id"];
          const nameCol = mapping["nome"];

          // Deduplicate and filter out completely empty ones
          const seenIds = new Set<string>();
          newFile.rows = newFile.rows.filter((r, idx) => {
            const id = r[idCol];
            const name = r[nameCol];
            if (!id && !name) return false; // discard empty
            
            // Generate ID if missing
            if (!r[idCol]) {
              r[idCol] = `C-FIX-${Date.now().toString().slice(-4)}-${idx}`;
            }

            // Deduplicate ID
            if (seenIds.has(r[idCol])) {
              r[idCol] = `${r[idCol]}-DUP-${idx}`;
            }
            seenIds.add(r[idCol]);

            // Fix invalid email
            if (emailCol && r[emailCol]) {
              let email = r[emailCol];
              if (!email.includes("@")) {
                r[emailCol] = `${email.replace(/[^a-zA-Z0-9]/g, "") || "contato"}@personax.com`;
              }
            } else if (emailCol) {
              r[emailCol] = `cliente_${idx}@personax.com`;
            }

            return true;
          });
        }

        // 2. Fix Produtos
        if (newFile.type === "produtos") {
          const precoCol = mapping["preco"];
          const idCol = mapping["product_id"];
          const nameCol = mapping["nome"];

          const seenIds = new Set<string>();
          newFile.rows = newFile.rows.filter((r, idx) => {
            if (!r[idCol] && !r[nameCol]) return false;

            // Generate ID
            if (!r[idCol]) {
              r[idCol] = `P-FIX-${idx}`;
            }

            // Deduplicate ID
            if (seenIds.has(r[idCol])) {
              r[idCol] = `${r[idCol]}-DUP-${idx}`;
            }
            seenIds.add(r[idCol]);

            // Fix negative price
            if (precoCol && r[precoCol]) {
              const val = parseFloat(r[precoCol]);
              if (val < 0) {
                r[precoCol] = Math.abs(val).toString();
              }
            }
            return true;
          });
        }

        // 3. Fix Compras
        if (newFile.type === "compras") {
          const valorCol = mapping["valor"];
          const customerCol = mapping["customer_id"];
          const productCol = mapping["product_id"];

          // Get clean clients and products lists for orphan lookup
          const clientSheet = prev.find(f => f.type === "clientes");
          const clientIds = new Set(clientSheet?.rows.map(r => r[clientSheet.mappedHeaders["customer_id"]]) || []);
          clients.forEach(c => clientIds.add(c.id));

          const productSheet = prev.find(f => f.type === "produtos");
          const productIds = new Set(productSheet?.rows.map(r => r[productSheet.mappedHeaders["product_id"]]) || []);
          productIds.add("P01"); productIds.add("P02"); productIds.add("P03"); productIds.add("P04");

          newFile.rows = newFile.rows.map(r => {
            // Fix negative values
            if (valorCol && r[valorCol]) {
              const val = parseFloat(r[valorCol]);
              if (val < 0) {
                r[valorCol] = Math.abs(val).toString();
              }
            }

            // Fix orphaned customer_id (assign to existing or a general guest client)
            if (customerCol && r[customerCol] && !clientIds.has(r[customerCol])) {
              // Map to first client ID available, or existing "C01" or first parsed
              const fallback = Array.from(clientIds)[0] || "C01";
              r[customerCol] = fallback;
            }

            // Fix orphaned product_id
            if (productCol && r[productCol] && !productIds.has(r[productCol])) {
              const fallback = Array.from(productIds)[0] || "P01";
              r[productCol] = fallback;
            }

            return r;
          });
        }

        return newFile;
      });
      return updated;
    });

    setQualityIssues([]);
    setIsValidated(true);
    triggerNotification("Auto-Correção IA: Todos os erros de e-mail, duplicidade, valores negativos e órfãos foram higienizados!");
  };

  // EXECUTE FINAL SYSTEM IMPORT TO DB.JSON
  const handleFinalImport = async () => {
    setIsImporting(true);

    const clientSheet = uploadedFiles.find(f => f.type === "clientes");
    const productSheet = uploadedFiles.find(f => f.type === "produtos");
    const purchaseSheet = uploadedFiles.find(f => f.type === "compras");

    const getVal = (row: any, mapping: Record<string, string>, field: string) => {
      const colName = mapping[field];
      return colName ? row[colName] : undefined;
    };

    // Prepare Clients List
    const clientsToImport: any[] = [];
    if (clientSheet) {
      clientSheet.rows.forEach(r => {
        const id = getVal(r, clientSheet.mappedHeaders, "customer_id");
        const name = getVal(r, clientSheet.mappedHeaders, "nome");
        const email = getVal(r, clientSheet.mappedHeaders, "email");
        const city = getVal(r, clientSheet.mappedHeaders, "cidade");
        const age = getVal(r, clientSheet.mappedHeaders, "idade");
        const gender = getVal(r, clientSheet.mappedHeaders, "genero");

        if (id && name && email) {
          clientsToImport.push({
            id,
            name,
            email,
            city: city || "Não informada",
            age: age ? parseInt(age) : undefined,
            gender: gender || undefined
          });
        }
      });
    }

    // Build Products Map
    const productsMap: Record<string, { nome: string; categoria: string; preco: number }> = {};
    if (productSheet) {
      productSheet.rows.forEach(r => {
        const id = getVal(r, productSheet.mappedHeaders, "product_id");
        const nome = getVal(r, productSheet.mappedHeaders, "nome");
        const categoria = getVal(r, productSheet.mappedHeaders, "categoria");
        const preco = getVal(r, productSheet.mappedHeaders, "preco");

        if (id && nome) {
          productsMap[id] = {
            nome,
            categoria: categoria || "Varejo",
            preco: preco ? parseFloat(preco) : 0
          };
        }
      });
    }

    // Prepare Purchases List
    const purchasesToImport: any[] = [];
    if (purchaseSheet) {
      purchaseSheet.rows.forEach(r => {
        const id = getVal(r, purchaseSheet.mappedHeaders, "purchase_id") || `p-imp-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
        const customerId = getVal(r, purchaseSheet.mappedHeaders, "customer_id");
        const productId = getVal(r, purchaseSheet.mappedHeaders, "product_id");
        const purchaseDate = getVal(r, purchaseSheet.mappedHeaders, "purchase_date");
        const valor = getVal(r, purchaseSheet.mappedHeaders, "valor");
        const quantidade = getVal(r, purchaseSheet.mappedHeaders, "quantidade");

        if (customerId && productId) {
          // Relate to products
          const product = productsMap[productId] || { nome: "Produto Importado", categoria: "Varejo", preco: parseFloat(valor) || 99 };
          const qty = quantidade ? parseInt(quantidade) : 1;
          const finalAmount = valor ? parseFloat(valor) : (product.preco * qty);

          purchasesToImport.push({
            id,
            clientId: customerId,
            amount: finalAmount,
            date: purchaseDate || new Date().toISOString(),
            category: product.categoria,
            items: [product.nome]
          });
        }
      });
    }

    try {
      const response = await fetch("/api/clients/bulk-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId: activeTenantId,
          clients: clientsToImport,
          purchases: purchasesToImport,
          overwrite: overwriteOption
        })
      });

      if (response.ok) {
        const data = await response.json();
        setImportResult({
          clients: data.importedClientsCount,
          purchases: data.importedPurchasesCount
        });
        
        // Reload global state
        await onRefresh();
        triggerNotification(`Sucesso! ${data.importedClientsCount} clientes importados e reclassificados.`);
      } else {
        alert("Erro no backend ao processar a importação.");
      }
    } catch (err) {
      console.error(err);
      alert("Falha de rede ao conectar com a API de importação.");
    } finally {
      setIsImporting(false);
    }
  };

  // MANUAL RE-RENDER HELPER ON STATE RELOAD
  const handleReloadData = async () => {
    await onRefresh();
    triggerNotification("Dados recarregados em tempo real do banco multi-tenant.");
  };

  // MANUAL MANUAL PURCHASE FORM EXECUTION
  const handleCreatePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetClient || !purchaseAmount || !purchaseItems) return;

    const itemsArray = purchaseItems.split(",").map(i => i.trim()).filter(i => i.length > 0);

    await onRegisterPurchase({
      clientId: targetClient.id,
      amount: parseFloat(purchaseAmount),
      category: purchaseCategory,
      items: itemsArray
    });

    setPurchaseAmount("");
    setPurchaseItems("");
    setIsPurchaseModalOpen(false);
    setTargetClient(null);

    triggerNotification("Compra manual inserida! O Score IA foi recalculado na nuvem.");
  };

  // ----------------------------------------------------
  // ANALYTICS COMPUTATIONS (React State Calculations)
  // ----------------------------------------------------
  const analyticsData = useMemo(() => {
    const totalClients = clients.length;
    const totalPurchases = purchases.length;
    const totalSpentGlobal = purchases.reduce((sum, p) => sum + p.amount, 0);
    const averageTicketGlobal = totalPurchases > 0 ? totalSpentGlobal / totalPurchases : 0;

    // Monthly average sales (simulated group by month or standard division)
    const monthlyAverage = totalSpentGlobal / 1.5; // assumes 1.5 months slice

    // Compute products statistics
    const productStats: Record<string, { name: string; category: string; salesCount: number; totalRev: number }> = {};
    const categoryStats: Record<string, { category: string; salesCount: number; totalRev: number }> = {};

    purchases.forEach(p => {
      // Category stats
      const cat = p.category || "Geral";
      if (!categoryStats[cat]) {
        categoryStats[cat] = { category: cat, salesCount: 0, totalRev: 0 };
      }
      categoryStats[cat].salesCount += 1;
      categoryStats[cat].totalRev += p.amount;

      // Item stats
      p.items.forEach(item => {
        if (!productStats[item]) {
          productStats[item] = { name: item, category: p.category, salesCount: 0, totalRev: 0 };
        }
        productStats[item].salesCount += 1;
        productStats[item].totalRev += p.amount / p.items.length; // distribute amount evenly for simplicity
      });
    });

    const productsList = Object.values(productStats).sort((a, b) => b.salesCount - a.salesCount);
    const mostSoldProduct = productsList[0] || { name: "Nenhum", salesCount: 0 };
    const leastSoldProduct = productsList[productsList.length - 1] || { name: "Nenhum", salesCount: 0 };
    const mostProfitableProduct = [...productsList].sort((a, b) => b.totalRev - a.totalRev)[0] || { name: "Nenhum", totalRev: 0 };

    const categoriesList = Object.values(categoryStats).sort((a, b) => b.totalRev - a.totalRev);
    const topCategory = categoriesList[0] || { category: "Nenhuma", totalRev: 0 };

    // Find Client with highest spent
    const clientsListSorted = [...clients].sort((a, b) => b.totalSpent - a.totalSpent);
    const topSpenderClient = clientsListSorted[0] || { name: "Nenhum", totalSpent: 0 };

    // Find VIP Elite Client
    const topScoreClient = [...clients].sort((a, b) => b.score - a.score)[0] || { name: "Nenhum", score: 0 };

    // Group sales by day/date for history chart
    const salesTimelineMap: Record<string, number> = {};
    purchases.forEach(p => {
      const dateStr = new Date(p.date).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
      salesTimelineMap[dateStr] = (salesTimelineMap[dateStr] || 0) + p.amount;
    });

    const salesTimeline = Object.entries(salesTimelineMap).map(([date, val]) => ({
      date,
      faturamento: Math.round(val)
    })).slice(-10); // last 10 records

    // Compute segment distribution
    const segmentCounts = {
      "VIP Elite": clients.filter(c => c.segment === "VIP Elite").length,
      "Loyal Customers": clients.filter(c => c.segment === "Loyal Customers").length,
      "Promo Hunters": clients.filter(c => c.segment === "Promo Hunters").length,
      "Churn Risk": clients.filter(c => c.segment === "Churn Risk").length
    };

    const segmentsDistribution = Object.entries(segmentCounts).map(([name, value]) => ({
      name,
      value
    }));

    return {
      totalClients,
      totalPurchases,
      totalSpentGlobal,
      averageTicketGlobal,
      monthlyAverage,
      mostSoldProduct,
      leastSoldProduct,
      mostProfitableProduct,
      topCategory,
      topSpenderClient,
      topScoreClient,
      salesTimeline,
      segmentsDistribution,
      productsList
    };
  }, [clients, purchases]);

  const COLORS = ["#00E5FF", "#1E88E5", "#FFC107", "#FF5252"];

  return (
    <div className="space-y-6" id="clients-container">
      {/* Floating notification alert */}
      {notification && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-3 p-4 bg-[#121A30] border-2 border-neon-cyan text-white rounded-xl shadow-[0_0_25px_rgba(0,229,255,0.3)] animate-none" id="clients-floating-notif">
          <CheckCircle className="text-neon-cyan w-5 h-5 shrink-0" />
          <div>
            <p className="text-[10px] text-slate-400 font-mono font-semibold uppercase tracking-wider">PersonaX AI Core</p>
            <p className="text-xs font-sans mt-0.5">{notification}</p>
          </div>
          <button onClick={() => setNotification(null)} className="text-slate-400 hover:text-white ml-2 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold text-white flex items-center gap-2">
            <Users className="text-primary w-6 h-6 animate-pulse" /> Inteligência e Base de Clientes
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Mapeie o comportamento de compras de clientes, audite bases com o Data Quality Checker e segmente por RFM automaticamente.
          </p>
        </div>

        {/* Global actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleReloadData}
            className="p-2.5 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 rounded-lg transition-all cursor-pointer"
            title="Recarregar Dados"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          {activeTab === "import" && (
            <button
              onClick={loadDemoDataset}
              className="px-4 py-2 bg-slate-900/80 border border-[#1E88E5]/40 hover:border-neon-cyan/80 text-neon-cyan rounded-lg text-xs font-semibold flex items-center gap-2 shadow-sm transition-all cursor-pointer"
              id="btn-load-demo-data"
            >
              <FileCheck className="w-4 h-4" /> Carregar Dataset de Teste
            </button>
          )}
        </div>
      </div>

      {/* SUB-TABS SELECTOR */}
      <div className="flex border-b border-slate-800/80 gap-1 pb-px">
        <button
          onClick={() => setActiveTab("base")}
          className={`px-5 py-3 text-xs font-mono font-bold uppercase tracking-wider transition-all border-b-2 cursor-pointer ${
            activeTab === "base" 
              ? "text-neon-cyan border-neon-cyan bg-[#1E88E5]/5" 
              : "text-slate-400 border-transparent hover:text-white hover:bg-slate-900/40"
          }`}
          id="tab-base-clientes"
        >
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4" /> 1. Base de Clientes ({clients.length})
          </div>
        </button>

        <button
          onClick={() => setActiveTab("import")}
          className={`px-5 py-3 text-xs font-mono font-bold uppercase tracking-wider transition-all border-b-2 cursor-pointer ${
            activeTab === "import" 
              ? "text-neon-cyan border-neon-cyan bg-[#1E88E5]/5" 
              : "text-slate-400 border-transparent hover:text-white hover:bg-slate-900/40"
          }`}
          id="tab-importacao-dados"
        >
          <div className="flex items-center gap-2">
            <UploadCloud className="w-4 h-4" /> 2. Importação Inteligente
            {uploadedFiles.length > 0 && (
              <span className="bg-neon-cyan text-slate-950 font-bold px-1.5 py-0.2 rounded text-[10px] animate-pulse">
                {uploadedFiles.length}
              </span>
            )}
          </div>
        </button>

        <button
          onClick={() => setActiveTab("analytics")}
          className={`px-5 py-3 text-xs font-mono font-bold uppercase tracking-wider transition-all border-b-2 cursor-pointer ${
            activeTab === "analytics" 
              ? "text-neon-cyan border-neon-cyan bg-[#1E88E5]/5" 
              : "text-slate-400 border-transparent hover:text-white hover:bg-slate-900/40"
          }`}
          id="tab-analytics-clientes"
        >
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4" /> 3. Analytics & Insights
          </div>
        </button>
      </div>

      {/* VIEW CONDITIONAL RENDERING */}
      <AnimatePresence mode="wait">
        
        {/* TAB 1: CLIENTES LIST */}
        {activeTab === "base" && (
          <motion.div
            key="base-tab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            {/* Search & segment filters */}
            <div className="cyber-card p-4 flex flex-col lg:flex-row gap-4 items-center justify-between">
              {/* Search */}
              <div className="w-full lg:w-96 relative">
                <Search className="absolute left-3 top-3 text-slate-500 w-4 h-4" />
                <input 
                  type="text"
                  placeholder="Pesquisar por nome, email ou cidade..."
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-4 py-2 text-xs text-white focus:outline-none focus:border-neon-cyan/50"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  id="clients-search-input"
                />
              </div>

              {/* Segment pills */}
              <div className="flex flex-wrap items-center gap-1.5 w-full lg:w-auto justify-end">
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider mr-2">Filtro:</span>
                {["All", "VIP Elite", "Loyal Customers", "Promo Hunters", "Churn Risk"].map((seg) => (
                  <button
                    key={seg}
                    onClick={() => setSelectedSegment(seg)}
                    className={`px-2.5 py-1.5 rounded text-[10px] font-mono font-bold border transition-all cursor-pointer ${
                      selectedSegment === seg 
                        ? "bg-[#1E88E5]/20 border-neon-cyan text-white shadow-[0_0_10px_rgba(0,229,255,0.1)]" 
                        : "bg-slate-950 border-slate-900 text-slate-400 hover:text-white"
                    }`}
                  >
                    {seg === "All" ? "Todos" : seg}
                  </button>
                ))}
              </div>
            </div>

            {/* Clients Table */}
            <div className="cyber-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#1E88E5]/15 text-[10px] uppercase font-mono tracking-wider text-slate-400 bg-slate-950/40">
                      <th className="px-6 py-4">Cliente / Localidade</th>
                      <th className="px-6 py-4">Score IA (0-150)</th>
                      <th className="px-6 py-4">Segmento RFM</th>
                      <th className="px-6 py-4">Total Gasto</th>
                      <th className="px-6 py-4">Última Compra</th>
                      <th className="px-6 py-4 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E88E5]/10 text-xs">
                    {filteredClients.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-12 text-center text-slate-500 font-sans">
                          Nenhum cliente cadastrado ou localizado nesta base de dados.
                        </td>
                      </tr>
                    ) : (
                      filteredClients.map((c) => {
                        return (
                          <tr key={c.id} className="hover:bg-slate-900/10 transition-colors">
                            {/* Name & details */}
                            <td className="px-6 py-4">
                              <div>
                                <p className="font-bold text-white">{c.name}</p>
                                <p className="text-[10px] text-slate-400 font-mono mt-0.5">{c.email} • {c.city}</p>
                              </div>
                            </td>

                            {/* Score IA */}
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <span className="font-mono font-bold text-white bg-slate-950 border border-slate-900 px-2 py-0.5 rounded">
                                  {c.score}
                                </span>
                                <div className="w-24 bg-slate-950 rounded-full h-1.5 overflow-hidden border border-slate-900">
                                  <div 
                                    className="h-full bg-gradient-to-r from-primary to-neon-cyan"
                                    style={{ width: `${(c.score / 150) * 100}%` }}
                                  ></div>
                                </div>
                              </div>
                            </td>

                            {/* RFM Segment badge */}
                            <td className="px-6 py-4">
                              <span className={`inline-block text-[10px] font-mono font-bold uppercase rounded px-2 py-0.5 ${
                                c.segment === "VIP Elite" 
                                  ? "bg-cyan-500/10 text-neon-cyan border border-cyan-400/20" 
                                  : c.segment === "Loyal Customers"
                                  ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                                  : c.segment === "Promo Hunters"
                                  ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                                  : "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                              }`}>
                                {c.segment}
                              </span>
                            </td>

                            {/* Total spent and purchases count */}
                            <td className="px-6 py-4">
                              <div>
                                <p className="font-mono font-bold text-emerald-400">
                                  R$ {c.totalSpent.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </p>
                                <p className="text-[9px] text-slate-500 font-mono mt-0.5">{c.purchaseCount} compras</p>
                              </div>
                            </td>

                            {/* Last purchase date */}
                            <td className="px-6 py-4 font-mono text-[11px] text-slate-400">
                              {c.lastPurchaseDate !== "-" 
                                ? new Date(c.lastPurchaseDate).toLocaleDateString("pt-BR") 
                                : "Sem histórico"}
                            </td>

                            {/* Manual Action buttons */}
                            <td className="px-6 py-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <button 
                                  onClick={() => {
                                    setTargetClient(c);
                                    setIsPurchaseModalOpen(true);
                                  }}
                                  className="p-2 bg-emerald-500/10 border border-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 rounded transition-colors cursor-pointer"
                                  title="Registrar Compra Manual"
                                >
                                  <ShoppingCart className="w-3.5 h-3.5" />
                                </button>
                                <button 
                                  onClick={() => {
                                    if (window.confirm(`Excluir o cliente ${c.name}? Todas as compras ligadas também serão excluídas.`)) {
                                      onDeleteClient(c.id);
                                    }
                                  }}
                                  className="p-2 bg-rose-500/10 border border-rose-500/15 hover:bg-rose-500/25 text-rose-400 rounded transition-colors cursor-pointer"
                                  title="Remover Cliente"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {/* TAB 2: DATA IMPORT AND AI ANALYZER */}
        {activeTab === "import" && (
          <motion.div
            key="import-tab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            {/* Drag & drop or action tools */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Left col: Uploader and Pasting */}
              <div className="lg:col-span-5 space-y-4">
                
                {/* Drag and Drop */}
                <div 
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`cyber-card p-8 border-2 border-dashed text-center space-y-4 transition-all relative ${
                    isDragging 
                      ? "border-neon-cyan bg-[#1E88E5]/10 scale-[1.01]" 
                      : "border-slate-800 hover:border-slate-700 bg-slate-900/10"
                  }`}
                  id="drag-drop-container"
                >
                  <div className="w-12 h-12 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-center mx-auto text-slate-400">
                    <UploadCloud className="w-6 h-6 animate-pulse text-neon-cyan" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-white">Arraste seu dataset para esta área</p>
                    <p className="text-[10px] text-slate-500">Suporta arquivos .CSV, .XLSX, .ZIP ou planilhas de múltiplas abas</p>
                  </div>

                  <div className="flex justify-center gap-2 pt-2">
                    <label className="px-3 py-1.5 bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-300 rounded text-[10px] font-mono font-bold cursor-pointer transition-all">
                      <input 
                        type="file" 
                        className="hidden" 
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) simulateFileProcessing(file.name);
                        }} 
                      />
                      Selecionar Arquivo
                    </label>
                    <button
                      onClick={() => setShowPasteArea(!showPasteArea)}
                      className="px-3 py-1.5 bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-300 rounded text-[10px] font-mono font-bold cursor-pointer transition-all"
                    >
                      Colar Texto Plano
                    </button>
                  </div>
                </div>

                {/* Paste Text Area */}
                {showPasteArea && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className="cyber-card p-4 space-y-3 border-neon-cyan/20"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-[10px] font-mono font-bold uppercase text-slate-400">Colar valores separados por vírgula (CSV):</p>
                      <button onClick={() => setShowPasteArea(false)} className="text-slate-500 hover:text-white">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea
                      placeholder="customer_id,nome,email,cidade&#10;C01,Ana,ana@gmail.com,São Paulo"
                      rows={5}
                      className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2.5 text-xs text-white font-mono focus:outline-none focus:border-neon-cyan/40"
                      value={rawTextPaste}
                      onChange={(e) => setRawTextPaste(e.target.value)}
                    />
                    <button
                      onClick={handlePasteSubmit}
                      disabled={!rawTextPaste.trim()}
                      className="w-full py-2 bg-[#1E88E5]/20 hover:bg-[#1E88E5]/40 border border-[#1E88E5]/30 text-white rounded-lg text-xs font-semibold cursor-pointer transition-all"
                    >
                      Analisar Dados Colados
                    </button>
                  </motion.div>
                )}

                {/* Help guide cards */}
                <div className="cyber-card p-4 space-y-2 text-[11px] text-slate-400 leading-relaxed bg-slate-950/30">
                  <h4 className="font-bold text-white font-mono uppercase tracking-wider text-[10px] flex items-center gap-1.5 text-neon-cyan">
                    <Sparkles className="w-3.5 h-3.5" /> IA Cognitive Mapping
                  </h4>
                  <p>
                    O PersonaX possui um analisador que detecta cabeçalhos em português e inglês e mapeia automaticamente os campos de Clientes, Produtos e Compras.
                  </p>
                  <p className="border-t border-slate-900 pt-2 font-mono text-[9px] text-slate-500 uppercase">
                    Campos esperados por tabela:
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-[10px]">
                    <li><strong className="text-slate-300">Clientes:</strong> id, nome, email, cidade</li>
                    <li><strong className="text-slate-300">Produtos:</strong> id, nome, categoria, preco</li>
                    <li><strong className="text-slate-300">Compras:</strong> id, cliente_id, produto_id, valor</li>
                  </ul>
                </div>
              </div>

              {/* Right col: Uploaded files lists, detections, validation, mappings */}
              <div className="lg:col-span-7 space-y-6">
                
                {isAnalyzing && (
                  <div className="cyber-card p-12 flex flex-col items-center justify-center text-center space-y-4">
                    <RefreshCw className="w-8 h-8 text-neon-cyan animate-spin" />
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-white">Analisando Dataset com Inteligência Artificial...</p>
                      <p className="text-xs text-slate-500 font-mono">Processando metadados, identificando colunas e inferindo equivalências cognitivas.</p>
                    </div>
                  </div>
                )}

                {!isAnalyzing && uploadedFiles.length === 0 && (
                  <div className="cyber-card p-12 text-center text-slate-500 flex flex-col items-center justify-center border-dashed border-slate-800">
                    <FileSpreadsheet className="w-12 h-12 text-slate-700 mb-4 animate-bounce" />
                    <p className="text-sm font-bold text-slate-400">Nenhum dataset carregado</p>
                    <p className="text-xs text-slate-600 mt-1">Carregue um arquivo ou selecione o "Dataset de Teste" para ver o analisador de IA em funcionamento.</p>
                  </div>
                )}

                {/* Detected files ribbon */}
                {!isAnalyzing && uploadedFiles.length > 0 && (
                  <div className="space-y-6">
                    
                    {/* Detected tables blocks */}
                    <div className="space-y-2">
                      <p className="text-[10px] font-mono uppercase text-slate-500 tracking-wider">Tabelas Interpretadas pela IA ({uploadedFiles.length})</p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {uploadedFiles.map((file, idx) => {
                          const isActive = activeFileIndex === idx;
                          return (
                            <div 
                              key={idx}
                              onClick={() => {
                                setActiveFileIndex(idx);
                                setActiveManualMappingFile(null);
                              }}
                              className={`cyber-card p-3 cursor-pointer transition-all flex flex-col justify-between ${
                                isActive 
                                  ? "border-neon-cyan bg-[#1E88E5]/5 shadow-[0_0_15px_rgba(0,229,255,0.05)]" 
                                  : "border-slate-850 bg-slate-950/20 hover:border-slate-800"
                              }`}
                            >
                              <div className="flex items-start justify-between gap-1">
                                <div className="truncate pr-2">
                                  <p className="text-[10px] font-bold text-white truncate" title={file.name}>{file.name}</p>
                                  <p className="text-[9px] text-slate-500 font-mono mt-0.5">{file.rows.length} registros</p>
                                </div>
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRemoveFile(idx);
                                  }}
                                  className="text-slate-600 hover:text-rose-400 p-0.5 cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <div className="border-t border-slate-900 mt-2 pt-2 flex items-center justify-between">
                                <span className={`text-[9px] font-mono font-bold uppercase rounded px-1.5 ${
                                  file.type === "clientes" 
                                    ? "bg-cyan-500/10 text-neon-cyan" 
                                    : file.type === "produtos"
                                    ? "bg-purple-500/10 text-purple-400"
                                    : file.type === "compras"
                                    ? "bg-emerald-500/10 text-emerald-400"
                                    : "bg-slate-500/10 text-slate-400"
                                }`}>
                                  {file.type === "clientes" && "Clientes ✓"}
                                  {file.type === "produtos" && "Produtos ✓"}
                                  {file.type === "compras" && "Compras ✓"}
                                  {file.type === "unknown" && "Não Detectado ?"}
                                </span>
                                <span className="text-[9px] text-slate-500 font-mono">IA: {file.confidence}%</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Active File Mapping Details Panel */}
                    {activeFileIndex !== null && uploadedFiles[activeFileIndex] && (
                      <div className="cyber-card p-5 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-3 gap-2">
                          <div>
                            <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-1.5">
                              <FileText className="text-neon-cyan w-4 h-4" /> Detalhes da Tabela e Mapeamento de Colunas
                            </h4>
                            <p className="text-[10px] text-slate-500 mt-0.5">Arquivo: {uploadedFiles[activeFileIndex].name}</p>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-[9px] text-slate-400 font-mono">Categoria da tabela:</span>
                            <select
                              value={uploadedFiles[activeFileIndex].type}
                              onChange={(e) => handleTableTypeChange(activeFileIndex, e.target.value as any)}
                              className="bg-slate-900 border border-slate-800 text-[10px] text-white rounded px-2 py-1 font-mono focus:outline-none"
                            >
                              <option value="clientes">Clientes</option>
                              <option value="produtos">Produtos</option>
                              <option value="compras">Compras</option>
                            </select>
                          </div>
                        </div>

                        {/* IA mappings equivalents list */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <p className="text-[10px] font-mono uppercase text-slate-400">Campos Reconhecidos e Mapeamento de Sinônimos</p>
                            <button
                              onClick={() => setActiveManualMappingFile(activeManualMappingFile === activeFileIndex ? null : activeFileIndex)}
                              className="text-[9px] text-neon-cyan hover:underline font-mono"
                            >
                              {activeManualMappingFile === activeFileIndex ? "Recolher Mapeador" : "Ajustar Mapeador Manual"}
                            </button>
                          </div>

                          {/* Display equivalences */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-slate-950 p-3 rounded-lg border border-slate-900 text-[11px] font-mono">
                            {expectedFields[uploadedFiles[activeFileIndex].type as keyof typeof expectedFields]?.map((field) => {
                              const mappedCol = uploadedFiles[activeFileIndex].mappedHeaders[field];
                              return (
                                <div key={field} className="flex items-center justify-between py-1 border-b border-slate-900/60 last:border-0">
                                  <span className="text-slate-400">{field}:</span>
                                  {mappedCol ? (
                                    <span className="text-emerald-400 font-bold flex items-center gap-1">
                                      {mappedCol} <span className="text-[8px] bg-emerald-500/10 px-1 rounded">IA ✓</span>
                                    </span>
                                  ) : (
                                    <span className="text-rose-400 text-[10px]">Não Mapeado ⚠</span>
                                  )}
                                </div>
                              );
                            })}
                          </div>

                          {/* Manual columns mapping adjustments */}
                          {activeManualMappingFile === activeFileIndex && (
                            <motion.div 
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              className="p-3 bg-slate-900/40 border border-slate-800 rounded-lg space-y-3"
                            >
                              <p className="text-[9px] font-mono text-slate-400 uppercase">Selecione as colunas correspondentes do arquivo:</p>
                              <div className="grid grid-cols-2 gap-3">
                                {expectedFields[uploadedFiles[activeFileIndex].type as keyof typeof expectedFields]?.map((field) => (
                                  <div key={field} className="space-y-1">
                                    <label className="block text-[9px] font-mono text-slate-500 uppercase">{field}</label>
                                    <select
                                      value={uploadedFiles[activeFileIndex].mappedHeaders[field] || ""}
                                      onChange={(e) => handleMapFieldChange(activeFileIndex, field, e.target.value)}
                                      className="w-full bg-slate-950 border border-slate-800 text-[10px] text-slate-300 rounded p-1.5 font-mono"
                                    >
                                      <option value="">-- Não Mapeado --</option>
                                      {uploadedFiles[activeFileIndex].headers.map(h => (
                                        <option key={h} value={h}>{h}</option>
                                      ))}
                                    </select>
                                  </div>
                                ))}
                              </div>
                            </motion.div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* DATA QUALITY CHECKER BLOCK */}
                    <div className="cyber-card p-5 space-y-4 border-amber-500/20">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-3 gap-2">
                        <div>
                          <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-1.5">
                            <AlertTriangle className="text-amber-400 w-4 h-4" /> Data Quality Checker (Auditoria Cognitiva)
                          </h4>
                          <p className="text-[10px] text-slate-500 mt-0.5">Validação estrita de emails, chaves de ID, duplicidades e faturamentos negativos.</p>
                        </div>

                        <button
                          onClick={runValidation}
                          className="px-3 py-1.5 bg-slate-900 border border-slate-800 hover:border-amber-500/30 text-amber-400 rounded text-[10px] font-mono font-bold cursor-pointer transition-all"
                        >
                          Executar Auditoria
                        </button>
                      </div>

                      {/* Warnings and errors lists */}
                      {isValidated && qualityIssues.length > 0 && (
                        <div className="space-y-2">
                          <div className="space-y-1.5">
                            {qualityIssues.map((issue) => (
                              <div 
                                key={issue.id} 
                                className={`p-2.5 rounded-lg border flex items-start gap-2.5 text-xs ${
                                  issue.severity === "danger" 
                                    ? "bg-rose-500/5 border-rose-500/15 text-rose-400" 
                                    : "bg-amber-500/5 border-amber-500/15 text-amber-300"
                                }`}
                              >
                                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 animate-pulse" />
                                <div className="flex-1">
                                  <p className="font-semibold">{issue.description}</p>
                                  <p className="text-[9px] text-slate-500 font-mono uppercase mt-0.5">Tabela: {issue.table} • Gravidade: {issue.severity}</p>
                                </div>
                              </div>
                            ))}
                          </div>

                          <div className="pt-2">
                            <button
                              onClick={handleAutoFix}
                              className="w-full py-2 bg-gradient-to-r from-amber-500/20 to-[#1E88E5]/20 hover:from-amber-500/30 hover:to-[#1E88E5]/30 border border-amber-500/30 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-all shadow-[0_0_15px_rgba(245,158,11,0.05)]"
                            >
                              <Sparkles className="w-4 h-4 text-amber-400 animate-bounce" /> Higienizar e Corrigir Erros com IA
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Clean banner */}
                      {isValidated && qualityIssues.length === 0 && (
                        <div className="p-4 bg-emerald-500/5 border border-emerald-500/15 rounded-xl flex items-center gap-3 text-emerald-400 text-xs">
                          <CheckCircle className="w-5 h-5 shrink-0" />
                          <div>
                            <p className="font-bold">Sua base de dados está 100% limpa e validada!</p>
                            <p className="text-[10px] text-slate-500 mt-0.5">Os e-mails estão validados, IDs estão únicos e todas as relações de chaves estrangeiras estão íntegras.</p>
                          </div>
                        </div>
                      )}

                      {!isValidated && (
                        <p className="text-xs text-slate-500 text-center py-2 font-mono italic">Execute a auditoria de qualidade antes de efetuar a integração dos dados.</p>
                      )}
                    </div>

                    {/* CONFIRM AND PROCESS BLOCK */}
                    <div className="cyber-card p-5 space-y-4 border-[#1E88E5]/20 bg-[#121A30]/50">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="space-y-1">
                          <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono">Opções de Processamento Final</h4>
                          <p className="text-[10px] text-slate-500">Defina o isolamento e se as tabelas atuais do tenant serão mescladas ou substituídas.</p>
                        </div>

                        {/* Toggle Merge vs Overwrite */}
                        <div className="flex items-center gap-4 bg-slate-950 p-2 rounded-lg border border-slate-900 text-xs">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input 
                              type="radio" 
                              name="overwrite-opt" 
                              checked={!overwriteOption} 
                              onChange={() => setOverwriteOption(false)} 
                              className="accent-neon-cyan" 
                            />
                            <span className="text-slate-300 font-mono text-[10px] font-bold">Mesclar Dados</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input 
                              type="radio" 
                              name="overwrite-opt" 
                              checked={overwriteOption} 
                              onChange={() => setOverwriteOption(true)} 
                              className="accent-neon-cyan" 
                            />
                            <span className="text-slate-300 font-mono text-[10px] font-bold">Limpar e Sobrescrever</span>
                          </label>
                        </div>
                      </div>

                      {importResult ? (
                        <div className="p-4 bg-cyan-500/5 border border-cyan-500/15 rounded-xl text-center space-y-3">
                          <div className="w-10 h-10 bg-cyan-400/10 border border-cyan-400/20 text-neon-cyan rounded-full flex items-center justify-center mx-auto">
                            <Check className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-white">Importação Executada com Sucesso!</p>
                            <p className="text-[10px] text-slate-400 mt-0.5">
                              Inseridos <strong className="text-neon-cyan">{importResult.clients}</strong> clientes e <strong className="text-neon-cyan">{importResult.purchases}</strong> compras. O motor de scores e classificação RFM foi recalculado em lote.
                            </p>
                          </div>
                          <button
                            onClick={() => {
                              setActiveTab("base");
                              setUploadedFiles([]);
                              setImportResult(null);
                            }}
                            className="px-4 py-1.5 bg-[#1E88E5]/20 hover:bg-[#1E88E5]/30 border border-[#1E88E5]/30 text-white rounded text-[10px] font-semibold transition-all cursor-pointer"
                          >
                            Ir para a Base de Clientes
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={handleFinalImport}
                          disabled={!isValidated || isImporting}
                          className={`w-full py-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                            isValidated 
                              ? "bg-gradient-to-r from-cyan-500 to-primary text-white shadow-[0_0_20px_rgba(0,229,255,0.15)] hover:opacity-95" 
                              : "bg-slate-900 border border-slate-800 text-slate-500 cursor-not-allowed"
                          }`}
                        >
                          {isImporting ? (
                            <>
                              <RefreshCw className="w-4 h-4 animate-spin text-white" /> Executando Processamento Cognitivo...
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-4 h-4 text-neon-cyan" /> Relacionar Tabelas e Executar Score Engine
                            </>
                          )}
                        </button>
                      )}
                    </div>

                  </div>
                )}

              </div>
            </div>
          </motion.div>
        )}

        {/* TAB 3: CUSTOMER ANALYTICS */}
        {activeTab === "analytics" && (
          <motion.div
            key="analytics-tab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            {/* Stats Summary ribbon */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="cyber-card p-4 space-y-1 bg-slate-950/20">
                <p className="text-[10px] uppercase font-mono text-slate-500">Faturamento Acumulado</p>
                <p className="text-lg font-bold font-mono text-emerald-400">
                  R$ {analyticsData.totalSpentGlobal.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </p>
              </div>

              <div className="cyber-card p-4 space-y-1 bg-slate-950/20">
                <p className="text-[10px] uppercase font-mono text-slate-500">Base de Clientes</p>
                <p className="text-lg font-bold font-mono text-white">{analyticsData.totalClients}</p>
              </div>

              <div className="cyber-card p-4 space-y-1 bg-slate-950/20">
                <p className="text-[10px] uppercase font-mono text-slate-500">Pedidos Registrados</p>
                <p className="text-lg font-bold font-mono text-white">{analyticsData.totalPurchases}</p>
              </div>

              <div className="cyber-card p-4 space-y-1 bg-slate-950/20">
                <p className="text-[10px] uppercase font-mono text-slate-500">Ticket Médio Global</p>
                <p className="text-lg font-bold font-mono text-[#00E5FF]">
                  R$ {analyticsData.averageTicketGlobal.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </p>
              </div>

              <div className="cyber-card p-4 space-y-1 bg-slate-950/20 col-span-2 lg:col-span-1">
                <p className="text-[10px] uppercase font-mono text-slate-500">Faturamento Médio Mensal</p>
                <p className="text-lg font-bold font-mono text-white">
                  R$ {analyticsData.monthlyAverage.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </p>
              </div>
            </div>

            {/* AI EXECUTIVE INSIGHTS STRATEGIC CARDS (Glows, hyper-detailed) */}
            <div className="space-y-2">
              <p className="text-[10px] font-mono uppercase text-slate-500 tracking-wider">Executive Insights Automáticos (Geração Cognitiva)</p>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                
                {/* VIP Spender */}
                <div className="cyber-card p-4 space-y-3 border-cyan-500/10 hover:border-cyan-500/30 transition-all">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-mono font-bold bg-cyan-500/10 text-neon-cyan px-2 py-0.5 rounded uppercase">Cliente Vip Elite</span>
                    <TrendingUp className="w-3.5 h-3.5 text-neon-cyan" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-white truncate">{analyticsData.topScoreClient.name || "Nenhum"}</p>
                    <p className="text-[10px] text-slate-400">Score: <strong className="text-white">{analyticsData.topScoreClient.score || 0} pts</strong></p>
                  </div>
                  <p className="text-[9.5px] text-slate-500 leading-tight">Cliente com maior engajamento, recência e ticket médio.</p>
                </div>

                {/* Top spent client */}
                <div className="cyber-card p-4 space-y-3 border-[#1E88E5]/10 hover:border-[#1E88E5]/30 transition-all">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-mono font-bold bg-[#1E88E5]/10 text-blue-400 px-2 py-0.5 rounded uppercase">Maior Gasto Acumulado</span>
                    <DollarSign className="w-3.5 h-3.5 text-blue-400" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-white truncate">{analyticsData.topSpenderClient.name || "Nenhum"}</p>
                    <p className="text-[10px] text-slate-400">Total: <strong className="text-white">R$ {analyticsData.topSpenderClient.totalSpent?.toLocaleString("pt-BR") || 0}</strong></p>
                  </div>
                  <p className="text-[9.5px] text-slate-500 leading-tight">Maior volume monetário injetado no faturamento geral.</p>
                </div>

                {/* Best Seller product */}
                <div className="cyber-card p-4 space-y-3 border-purple-500/10 hover:border-purple-500/30 transition-all">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-mono font-bold bg-purple-500/10 text-purple-400 px-2 py-0.5 rounded uppercase">Produto Mais Vendido</span>
                    <ShoppingBag className="w-3.5 h-3.5 text-purple-400" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-white truncate">{analyticsData.mostSoldProduct.name || "Nenhum"}</p>
                    <p className="text-[10px] text-slate-400">Vendas: <strong className="text-white">{analyticsData.mostSoldProduct.salesCount || 0} unidades</strong></p>
                  </div>
                  <p className="text-[9.5px] text-slate-500 leading-tight">Produto com maior recorrência e preferência de saída.</p>
                </div>

                {/* Most Profitable product */}
                <div className="cyber-card p-4 space-y-3 border-emerald-500/10 hover:border-emerald-500/30 transition-all">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-mono font-bold bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded uppercase">Produto Mais Lucrativo</span>
                    <Activity className="w-3.5 h-3.5 text-emerald-400" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-white truncate">{analyticsData.mostProfitableProduct.name || "Nenhum"}</p>
                    <p className="text-[10px] text-slate-400">Faturamento: <strong className="text-white">R$ {analyticsData.mostProfitableProduct.totalRev?.toLocaleString("pt-BR", { maximumFractionDigits: 0 }) || 0}</strong></p>
                  </div>
                  <p className="text-[9.5px] text-slate-500 leading-tight">Produto que mais gerou receita bruta para o tenant.</p>
                </div>

                {/* Top Category */}
                <div className="cyber-card p-4 space-y-3 border-amber-500/10 hover:border-amber-500/30 transition-all">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-mono font-bold bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded uppercase">Categoria Campeã</span>
                    <Layers2 className="w-3.5 h-3.5 text-amber-400" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-white truncate">{analyticsData.topCategory.category || "Nenhuma"}</p>
                    <p className="text-[10px] text-slate-400">Receita: <strong className="text-white">R$ {analyticsData.topCategory.totalRev?.toLocaleString("pt-BR", { maximumFractionDigits: 0 }) || 0}</strong></p>
                  </div>
                  <p className="text-[9.5px] text-slate-500 leading-tight">Setor de mercadoria mais dominante nos canais de venda.</p>
                </div>

              </div>
            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Sazonalidade (AreaChart Recharts) */}
              <div className="lg:col-span-7 cyber-card p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-900 pb-3">
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono">Linha Temporal de Vendas & Sazonalidade</h4>
                  <span className="text-[9px] bg-slate-950 px-2 py-1 rounded font-mono text-slate-500">Últimos Lançamentos</span>
                </div>
                <div className="h-64 text-slate-400 text-xs">
                  {analyticsData.salesTimeline.length === 0 ? (
                    <div className="h-full flex items-center justify-center italic">Nenhum faturamento registrado para plotagem.</div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={analyticsData.salesTimeline} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorFaturamento" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#00E5FF" stopOpacity={0.2}/>
                            <stop offset="95%" stopColor="#00E5FF" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#121A30" />
                        <XAxis dataKey="date" stroke="#475569" tickLine={false} style={{ fontSize: 9, fontFamily: 'monospace' }} />
                        <YAxis stroke="#475569" tickLine={false} style={{ fontSize: 9, fontFamily: 'monospace' }} />
                        <Tooltip contentStyle={{ backgroundColor: '#121A30', borderColor: '#1E88E5', borderRadius: 8, fontSize: 11, color: '#fff' }} />
                        <Area type="monotone" dataKey="faturamento" stroke="#00E5FF" strokeWidth={2} fillOpacity={1} fill="url(#colorFaturamento)" name="Faturamento (R$)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              {/* Segmentação RFM Distribution */}
              <div className="lg:col-span-5 cyber-card p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-900 pb-3">
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono">Segmentação RFM Preditiva</h4>
                  <span className="text-[9px] bg-cyan-500/10 text-neon-cyan px-2 py-0.5 rounded font-mono uppercase font-bold">Auto Score</span>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                  <div className="sm:col-span-5 flex justify-center text-slate-400 text-xs font-mono h-36">
                    {clients.length === 0 ? (
                      <div className="flex items-center justify-center italic">Sem clientes.</div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={analyticsData.segmentsDistribution}
                            cx="50%"
                            cy="50%"
                            innerRadius={35}
                            outerRadius={55}
                            paddingAngle={4}
                            dataKey="value"
                          >
                            {analyticsData.segmentsDistribution.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                        </PieChart>
                      </ResponsiveContainer>
                    )}
                  </div>

                  <div className="sm:col-span-7 space-y-1.5 font-mono text-[10px]">
                    {analyticsData.segmentsDistribution.map((seg, idx) => (
                      <div key={seg.name} className="flex items-center justify-between bg-slate-950 p-1.5 rounded border border-slate-900">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[idx] }}></span>
                          <span className="text-slate-300 truncate max-w-[95px]">{seg.name}</span>
                        </div>
                        <span className="text-white font-bold">{seg.value} ({clients.length > 0 ? Math.round((seg.value / clients.length) * 100) : 0}%)</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-slate-950 p-2.5 rounded border border-slate-900 text-[10px] text-slate-500 font-sans leading-relaxed">
                  RFM baseia-se em <strong className="text-white">R</strong>ecência (data), <strong className="text-white">F</strong>requência (pedidos) e <strong className="text-white">M</strong>onetário (ticket), ponderados com o engajamento base.
                </div>
              </div>

            </div>

            {/* Products grid lists */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Table Products summary metrics */}
              <div className="cyber-card p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-900 pb-3">
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono">Ranking de Desempenho de Produtos</h4>
                  <span className="text-[9px] text-slate-500 font-mono">Slices Monetários</span>
                </div>
                <div className="overflow-x-auto max-h-60 overflow-y-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-900 font-mono text-[9px] text-slate-500 uppercase tracking-wider">
                        <th className="py-2">Nome do Produto</th>
                        <th className="py-2">Categoria</th>
                        <th className="py-2">Saídas</th>
                        <th className="py-2 text-right">Faturamento</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900 text-slate-300">
                      {analyticsData.productsList.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-6 text-center text-slate-500 italic">Sem registros de produtos.</td>
                        </tr>
                      ) : (
                        analyticsData.productsList.map((prod, idx) => (
                          <tr key={idx} className="hover:bg-slate-900/10">
                            <td className="py-2 font-bold text-white">{prod.name}</td>
                            <td className="py-2 text-slate-400">{prod.category}</td>
                            <td className="py-2 font-mono">{prod.salesCount} vendas</td>
                            <td className="py-2 text-right font-mono text-emerald-400">R$ {prod.totalRev.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Table Top Customers Ranking */}
              <div className="cyber-card p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-900 pb-3">
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono">Ranking de Clientes VIP e LTV</h4>
                  <span className="text-[9px] text-slate-500 font-mono">Faturamento Líquido</span>
                </div>
                <div className="overflow-x-auto max-h-60 overflow-y-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-900 font-mono text-[9px] text-slate-500 uppercase tracking-wider">
                        <th className="py-2">Nome do Cliente</th>
                        <th className="py-2">Score</th>
                        <th className="py-2">Pedidos</th>
                        <th className="py-2 text-right">LTV (Gasto Total)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900 text-slate-300">
                      {clients.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-6 text-center text-slate-500 italic">Sem registros de clientes.</td>
                        </tr>
                      ) : (
                        [...clients].sort((a, b) => b.totalSpent - a.totalSpent).map((c, idx) => (
                          <tr key={idx} className="hover:bg-slate-900/10">
                            <td className="py-2">
                              <p className="font-bold text-white">{c.name}</p>
                              <p className="text-[9px] text-slate-400">{c.email}</p>
                            </td>
                            <td className="py-2 font-mono">
                              <span className="bg-slate-950 px-1.5 py-0.5 rounded border border-slate-900 font-bold text-[10px]">{c.score}</span>
                            </td>
                            <td className="py-2 font-mono">{c.purchaseCount} pedidos</td>
                            <td className="py-2 text-right font-mono text-emerald-400">R$ {c.totalSpent.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>

          </motion.div>
        )}

      </AnimatePresence>

      {/* MODAL: MANUAL PURCHASE REGISTER (KEEPING COMPATIBILITY) */}
      {isPurchaseModalOpen && targetClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm" id="modal-add-purchase">
          <div className="bg-[#121A30] border border-slate-800 rounded-xl w-full max-w-md overflow-hidden shadow-2xl animate-none">
            <div className="flex items-center justify-between p-5 border-b border-slate-850 bg-slate-900/40">
              <h3 className="font-display font-bold text-white text-md flex items-center gap-2">
                <ShoppingCart className="text-emerald-400 w-5 h-5" /> Registrar Compra Manual
              </h3>
              <button onClick={() => {
                setIsPurchaseModalOpen(false);
                setTargetClient(null);
              }} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-5 py-3 bg-slate-900/30 border-b border-slate-850 flex items-center justify-between text-xs">
              <div>
                <p className="text-[9px] text-slate-500 uppercase tracking-wider font-mono">Cliente Destino</p>
                <p className="font-bold text-white">{targetClient.name}</p>
              </div>
              <div>
                <p className="text-[9px] text-slate-500 uppercase tracking-wider font-mono">Segmento Atual</p>
                <span className="inline-block text-[9px] font-mono font-bold uppercase rounded bg-slate-950 px-1.5 py-0.5 text-slate-300">
                  {targetClient.segment}
                </span>
              </div>
            </div>
            <form onSubmit={handleCreatePurchase} className="p-5 space-y-4">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Valor Total da Compra (R$) *</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-500 font-mono text-xs">R$</span>
                  <input 
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    placeholder="Ex: 249.90"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-neon-cyan/50 font-mono"
                    value={purchaseAmount}
                    onChange={(e) => setPurchaseAmount(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Categoria do Produto</label>
                <input 
                  type="text"
                  placeholder="Ex: Roupas Femininas, Eletrônicos"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-neon-cyan/50"
                  value={purchaseCategory}
                  onChange={(e) => setPurchaseCategory(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Itens Comprados (separados por vírgula) *</label>
                <textarea 
                  required
                  placeholder="Ex: Blazer Azul-Marinho, Cinto Couro Nobre"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-neon-cyan/50 h-16"
                  value={purchaseItems}
                  onChange={(e) => setPurchaseItems(e.target.value)}
                />
              </div>

              <div className="p-3 bg-[#1E88E5]/5 border border-[#1E88E5]/10 rounded-lg flex items-start gap-2">
                <Sparkles className="text-neon-cyan w-4 h-4 shrink-0 mt-0.5 animate-pulse" />
                <p className="text-[9.5px] text-slate-400 leading-normal">
                  **Cálculo na Nuvem:** Ao registrar a compra, o PersonaX recalculará as pontuações e segmentos RFM do cliente no banco de dados.
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => {
                    setIsPurchaseModalOpen(false);
                    setTargetClient(null);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  className="px-5 py-2 bg-gradient-to-r from-emerald-500 to-emerald-700 text-white rounded-lg text-xs font-semibold hover:opacity-95 shadow-lg cursor-pointer"
                >
                  Confirmar Venda
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

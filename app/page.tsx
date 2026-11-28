"use client";


import React, { Suspense, useEffect, useMemo, useState } from "react";import { createClient } from "@supabase/supabase-js";
import { Authgate } from "../components/Authgate";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

function getSupabase() {
  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }
  return createClient(supabaseUrl, supabaseAnonKey);
}

const RETURN_REASONS = [
  "إدخال خطأ",
  "الزبون استرجع",
  "تغيير رأي العميل قبل التسليم",
  "تلف المنتج أو خطأ في الرصيد",
  "مشكلة في السعر أو طريقة الدفع",
  "سبب آخر",
] as const;

type Product = {
  id: string;
  sku: string | null;
  name: string;
  category: string | null;
  volume_ml: number;
  cost_price: number;
  shipping_cost: number;
  extra_cost: number;
  selling_price: number;
  stock_qty: number;
  min_stock_alert: number;
  image_url: string | null;
  is_active: boolean;
};

type OrderRecord = {
  id: string;
  order_number: string;
  created_by: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  channel: string;
  payment_method: string;
  subtotal: number;
  discount: number;
  delivery_fee: number;
  total_amount: number;
  total_cost: number;
  net_profit: number;
  status: string | null;
  return_reason: string | null;
  returned_at: string | null;
  created_at: string;
};

type RawOrderItem = {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  unit_price: number;
  unit_cost: number;
  line_total: number;
  line_profit: number;
};

type OrderItemDetail = RawOrderItem & {
  product_name: string;
  product_sku: string | null;
};

type ProductPerformanceRow = {
  product: Product;
  soldQty: number;
  ordersCount: number;
  totalRevenue: number;
  totalCost: number;
  realizedProfit: number;
  firstSaleAt: string | null;
  lastSaleAt: string | null;
  activeSpanDays: number;
  daysPerUnit: number | null;
  unitsPerDay: number;
  stockTurnoverDays: number | null;
};

type CartItem = {
  product: Product;
  quantity: number;
};

function formatNum(val: number) {
  return Number(val || 0).toLocaleString("en-US", {
    maximumFractionDigits: 2,
  });
}

function toInputDateLocal(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function getUnitTotalCost(p: Product) {
  return (
    Number(p.cost_price || 0) +
    Number(p.shipping_cost || 0) +
    Number(p.extra_cost || 0)
  );
}

function getUnitProfit(p: Product) {
  return Number(p.selling_price || 0) - getUnitTotalCost(p);
}

function getNextSkuFromProducts(list: Product[]): string {
  let maxNum = 0;
  for (const item of list) {
    const raw = (item.sku || "").trim().toUpperCase();
    const match = raw.match(/^P(\d+)$/);
    if (match) {
      const num = parseInt(match[1], 10);
      if (!Number.isNaN(num) && num > maxNum) {
        maxNum = num;
      }
    }
  }
  const next = maxNum + 1;
  return `P${String(next).padStart(5, "0")}`;
}

function extractErrorMessage(err: unknown): string {
  if (!err) return "حدث خطأ غير معروف";
  if (typeof err === "string") return err;
  if (err instanceof Error) return err.message;
  const obj = err as { message?: string; details?: string; hint?: string };
  return obj.message || obj.details || obj.hint || JSON.stringify(err);
}

function isWithin24Hours(createdAt: string): boolean {
  const createdMs = new Date(createdAt).getTime();
  if (Number.isNaN(createdMs)) return false;
  return Date.now() - createdMs <= 24 * 60 * 60 * 1000;
}

function lowerStatus(st?: string | null) {
  return (st || "").trim().toLowerCase();
}

function readImageFileAsCompressedDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || typeof document === "undefined") {
      reject(new Error("معالجة الصور متاحة في المتصفح فقط"));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSize = 480;
        let width = img.width;
        let height = img.height;

        if (width > height && width > maxSize) {
          height = Math.round((height * maxSize) / width);
          width = maxSize;
        } else if (height >= width && height > maxSize) {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("تعذر معالجة الصورة"));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.onerror = () => reject(new Error("الملف المختار ليس صورة صالحة"));
      img.src = String(reader.result || "");
    };
    reader.onerror = () => reject(new Error("تعذر قراءة ملف الصورة"));
    reader.readAsDataURL(file);
  });
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <main
          dir="rtl"
          className="min-h-screen bg-[#FBF9F5] text-[#1F1B18] p-6 flex items-center justify-center"
        >
          <div className="text-sm text-[#6E655F]">
            جاري تحميل نظام Lumiere Care POS...
          </div>
        </main>
      }
    >
      <Authgate>
        <PosWorkspace
          profile={{ full_name: "Owner", role: "owner" }}
          onSignOut={() => {}}
        />
      </Authgate>
    </Suspense>
  );
}
 return (
    <Authgate>
      <PosWorkspace
        profile={{ full_name: "Owner", role: "owner" }}
        onSignOut={() => {}}
      />
    </Authgate>
  );
}
function PosWorkspace({
  profile,
  onSignOut,
}: {
  profile: { id?: string; full_name?: string; role?: string };
  onSignOut: () => void;
}) {
  const normalizedRole = (profile?.role || "cashier").trim().toLowerCase();
  const isOwnerOrAdmin = normalizedRole === "owner" || normalizedRole === "admin";

  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [zoomedImageKey, setZoomedImageKey] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<"pos" | "products" | "profits">("pos");
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [allOrderItems, setAllOrderItems] = useState<RawOrderItem[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(profile?.id || null);
  const [loading, setLoading] = useState(true);
  const [bannerMsg, setBannerMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    try {
      if (typeof window !== "undefined") {
        const saved = window.localStorage.getItem("lumiere_pos_theme");
        if (saved === "dark") {
          setDarkMode(true);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  function toggleDarkMode() {
    setDarkMode((prev) => {
      const next = !prev;
      try {
        if (typeof window !== "undefined") {
          window.localStorage.setItem("lumiere_pos_theme", next ? "dark" : "light");
        }
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }

  const [dateFrom, setDateFrom] = useState<string>("");
  const [dateTo, setDateTo] = useState<string>("");

  const [perfSortBy, setPerfSortBy] = useState<
    "profit_desc" | "turnover_fast" | "revenue_desc" | "qty_desc"
  >("profit_desc");
  const [onlySoldProducts, setOnlySoldProducts] = useState<boolean>(false);
  const [showAllInCharts, setShowAllInCharts] = useState<boolean>(false);

  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [orderItems, setOrderItems] = useState<OrderItemDetail[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);

  const [returningOrder, setReturningOrder] = useState<OrderRecord | null>(null);
  const [selectedReasonOption, setSelectedReasonOption] = useState<string>(RETURN_REASONS[0]);
  const [customReasonText, setCustomReasonText] = useState("");
  const [submittingReturn, setSubmittingReturn] = useState(false);

  useEffect(() => {
    if (!isOwnerOrAdmin && activeTab !== "pos") {
      setActiveTab("pos");
    }
  }, [isOwnerOrAdmin, activeTab]);

  const [searchQuery, setSearchQuery] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [channel, setChannel] = useState("POS");
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [discount, setDiscount] = useState<number>(0);
  const [deliveryFee, setDeliveryFee] = useState<number>(0);
  const [notes, setNotes] = useState("");
  const [submittingOrder, setSubmittingOrder] = useState(false);

  const [sku, setSku] = useState("P00038");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Skincare");
  const [volumeMl, setVolumeMl] = useState<number>(0);
  const [costPrice, setCostPrice] = useState<number>(0);
  const [shippingCost, setShippingCost] = useState<number>(0);
  const [extraCost, setExtraCost] = useState<number>(0);
  const [sellingPrice, setSellingPrice] = useState<number>(0);
  const [stockQty, setStockQty] = useState<number>(0);
  const [minStockAlert, setMinStockAlert] = useState<number>(3);
  const [imageUrl, setImageUrl] = useState<string>("");
  const [savingProduct, setSavingProduct] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState<string>("");
  const [editCostPrice, setEditCostPrice] = useState<number>(0);
  const [editPrice, setEditPrice] = useState<number>(0);
  const [editStock, setEditStock] = useState<number>(0);
  const [editImageUrl, setEditImageUrl] = useState<string>("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function loadAllData() {
    const supabase = getSupabase();
    if (!supabase) {
      setLoading(false);
      setBannerMsg({
        type: "err",
        text: "إعدادات Supabase غير مكتملة (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY).",
      });
      return;
    }

    setLoading(true);
    try {
      const { data: userRes } = await supabase.auth.getUser();
      const uid = userRes?.user?.id || profile?.id || null;
      setCurrentUserId(uid);

      const { data: prodData, error: prodErr } = await supabase
        .from("products")
        .select("*")
        .order("sku", { ascending: true });

      if (prodErr) throw prodErr;

      const list = (prodData as Product[]) || [];
      setProducts(list);
      setSku(getNextSkuFromProducts(list));

      const { data: ordData, error: ordErr } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(1000);

      if (ordErr) throw ordErr;
      const allOrders = (ordData as OrderRecord[]) || [];

      if (isOwnerOrAdmin) {
        setOrders(allOrders);

        const { data: itemsData, error: itemsErr } = await supabase
          .from("order_items")
          .select("id, order_id, product_id, quantity, unit_price, unit_cost, line_total, line_profit")
          .limit(5000);

        if (!itemsErr && itemsData) {
          setAllOrderItems(itemsData as RawOrderItem[]);
        }
      } else {
        const cashierRecentOrders = allOrders.filter(
          (o) =>
            (!uid || o.created_by === uid) &&
            isWithin24Hours(o.created_at)
        );
        setOrders(cashierRecentOrders);
      }
    } catch (err: unknown) {
      setBannerMsg({ type: "err", text: extractErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAllData();
  }, [isOwnerOrAdmin]);

  async function handleNewProductImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBannerMsg(null);
    try {
      const dataUrl = await readImageFileAsCompressedDataUrl(file);
      setImageUrl(dataUrl);
    } catch (err: unknown) {
      setBannerMsg({ type: "err", text: extractErrorMessage(err) });
    }
  }

  async function handleEditProductImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBannerMsg(null);
    try {
      const dataUrl = await readImageFileAsCompressedDataUrl(file);
      setEditImageUrl(dataUrl);
    } catch (err: unknown) {
      setBannerMsg({ type: "err", text: extractErrorMessage(err) });
    }
  }

  async function handleOpenOrderDetails(order: OrderRecord) {
    const supabase = getSupabase();
    if (!supabase) {
      setBannerMsg({
        type: "err",
        text: "إعدادات Supabase غير مكتملة (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY).",
      });
      return;
    }

    setSelectedOrder(order);
    setOrderItems([]);
    setLoadingItems(true);
    try {
      const { data, error } = await supabase
        .from("order_items")
        .select("id, order_id, product_id, quantity, unit_price, unit_cost, line_total, line_profit")
        .eq("order_id", order.id);

      if (error) throw error;

      const rawItems = (data || []) as RawOrderItem[];

      const prodMap = new Map<string, Product>();
      for (const p of products) {
        prodMap.set(p.id, p);
      }

      const enriched: OrderItemDetail[] = rawItems.map((row) => {
        const prod = prodMap.get(row.product_id);
        return {
          ...row,
          product_name: prod?.name || "منتج محذوف أو غير معروف",
          product_sku: prod?.sku || null,
        };
      });

      setOrderItems(enriched);
    } catch (err: unknown) {
      setBannerMsg({ type: "err", text: extractErrorMessage(err) });
    } finally {
      setLoadingItems(false);
    }
  }

  function openReturnModal(order: OrderRecord) {
    setReturningOrder(order);
    setSelectedReasonOption(RETURN_REASONS[0]);
    setCustomReasonText("");
    setBannerMsg(null);
  }

  function getFinalReturnReason(): string {
    if (selectedReasonOption === "سبب آخر") {
      return customReasonText.trim();
    }
    return selectedReasonOption.trim();
  }

  async function handleConfirmReturn(e: React.FormEvent) {
    e.preventDefault();
    if (!returningOrder) return;

    const supabase = getSupabase();
    if (!supabase) {
      setBannerMsg({
        type: "err",
        text: "إعدادات Supabase غير مكتملة (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY).",
      });
      return;
    }

    const finalReason = getFinalReturnReason();
    if (finalReason.length < 2) {
      setBannerMsg({
        type: "err",
        text: "برجاء اختيار سبب التراجع أو كتابة سبب واضح.",
      });
      return;
    }

    setSubmittingReturn(true);
    setBannerMsg(null);
    try {
      const { error } = await supabase.rpc("return_pos_order", {
        p_order_id: returningOrder.id,
        p_reason: finalReason,
      });

      if (error) throw error;

      setBannerMsg({
        type: "ok",
        text: `تم التراجع عن الفاتورة ${returningOrder.order_number} (${finalReason}) وإرجاع المخزون.`,
      });
      setReturningOrder(null);
      setCustomReasonText("");
      if (selectedOrder?.id === returningOrder.id) {
        setSelectedOrder(null);
      }
      await loadAllData();
    } catch (err: unknown) {
      setBannerMsg({ type: "err", text: extractErrorMessage(err) });
    } finally {
      setSubmittingReturn(false);
    }
  }

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (!p.is_active) return false;
      if (!isOwnerOrAdmin && Number(p.stock_qty || 0) <= 0) return false;
      if (!q) return true;
      return (
        (p.name || "").toLowerCase().includes(q) ||
        (p.sku || "").toLowerCase().includes(q) ||
        (p.category || "").toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery, isOwnerOrAdmin]);

  function addToCart(product: Product) {
    setBannerMsg(null);
    if (Number(product.stock_qty || 0) <= 0) {
      setBannerMsg({
        type: "err",
        text: `المنتج "${product.name}" رصيده الحالي 0 ولا يمكن بيعه قبل إضافة رصيد للمخزون.`,
      });
      return;
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        if (existing.quantity + 1 > product.stock_qty) {
          setBannerMsg({
            type: "err",
            text: `لا يمكن تجاوز الرصيد المتاح (${product.stock_qty}) للمنتج "${product.name}".`,
          });
          return prev;
        }
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  }

  function updateCartQty(productId: string, newQty: number) {
    setBannerMsg(null);
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;
    if (newQty <= 0) {
      setCart((prev) => prev.filter((i) => i.product.id !== productId));
      return;
    }
    if (newQty > prod.stock_qty) {
      setBannerMsg({
        type: "err",
        text: `الرصيد المتاح لـ "${prod.name}" هو ${prod.stock_qty} فقط.`,
      });
      return;
    }
    setCart((prev) =>
      prev.map((i) => (i.product.id === productId ? { ...i, quantity: newQty } : i))
    );
  }

  const cartSubtotal = useMemo(
    () =>
      cart.reduce(
        (sum, item) => sum + Number(item.product.selling_price || 0) * item.quantity,
        0
      ),
    [cart]
  );

  const cartTotalCost = useMemo(
    () =>
      cart.reduce(
        (sum, item) => sum + getUnitTotalCost(item.product) * item.quantity,
        0
      ),
    [cart]
  );

  const cartFinalTotal = Math.max(
    0,
    cartSubtotal - Number(discount || 0) + Number(deliveryFee || 0)
  );

  const cartEstimatedProfit =
    cartSubtotal - cartTotalCost - Number(discount || 0);

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (cart.length === 0) {
      setBannerMsg({ type: "err", text: "أضف منتجاً واحداً على الأقل إلى السلة." });
      return;
    }

    const supabase = getSupabase();
    if (!supabase) {
      setBannerMsg({
        type: "err",
        text: "إعدادات Supabase غير مكتملة (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY).",
      });
      return;
    }

    setSubmittingOrder(true);
    setBannerMsg(null);
    try {
      const payloadItems = cart.map((item) => ({
        product_id: item.product.id,
        quantity: item.quantity,
      }));

      const { data: orderId, error } = await supabase.rpc("create_pos_order", {
        p_items: payloadItems,
        p_customer_name: customerName.trim() || null,
        p_customer_phone: customerPhone.trim() || null,
        p_channel: channel,
        p_payment_method: paymentMethod,
        p_discount: Number(discount || 0),
        p_delivery_fee: Number(deliveryFee || 0),
        p_notes: notes.trim() || null,
      });

      if (error) {
        console.error("POS Checkout RPC error:", error);
        throw error;
      }

      setBannerMsg({
        type: "ok",
        text: `تم إتمام الفاتورة بنجاح وخصم المخزون (رقم المرجع: ${String(orderId).slice(0, 8)}).`,
      });
      setCart([]);
      setCustomerName("");
      setCustomerPhone("");
      setDiscount(0);
      setDeliveryFee(0);
      setNotes("");
      await loadAllData();
    } catch (err: unknown) {
      setBannerMsg({ type: "err", text: extractErrorMessage(err) });
    } finally {
      setSubmittingOrder(false);
    }
  }

  async function handleAddProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!isOwnerOrAdmin) {
      setBannerMsg({ type: "err", text: "غير مسموح للكاشير بإضافة منتجات." });
      return;
    }
    if (!name.trim()) {
      setBannerMsg({ type: "err", text: "برجاء إدخال اسم المنتج." });
      return;
    }

    const supabase = getSupabase();
    if (!supabase) {
      setBannerMsg({
        type: "err",
        text: "إعدادات Supabase غير مكتملة (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY).",
      });
      return;
    }

    setSavingProduct(true);
    setBannerMsg(null);
    try {
      const finalSku = sku.trim() || getNextSkuFromProducts(products);
      const { error } = await supabase.from("products").insert([
        {
          sku: finalSku,
          name: name.trim(),
          name_ar: name.trim(),
          name_original: name.trim(),
          category: category.trim() || null,
          volume_ml: Number(volumeMl || 0),
          cost_price: Number(costPrice || 0),
          shipping_cost: Number(shippingCost || 0),
          extra_cost: Number(extraCost || 0),
          selling_price: Number(sellingPrice || 0),
          stock_qty: Math.max(0, Math.floor(Number(stockQty || 0))),
          min_stock_alert: Math.max(0, Math.floor(Number(minStockAlert || 0))),
          image_url: imageUrl.trim() || null,
          is_active: true,
        },
      ]);

      if (error) throw error;

      setBannerMsg({
        type: "ok",
        text: `تم إضافة المنتج "${name.trim()}" بالكود ${finalSku} بنجاح.`,
      });
      setName("");
      setVolumeMl(0);
      setCostPrice(0);
      setShippingCost(0);
      setExtraCost(0);
      setSellingPrice(0);
      setStockQty(0);
      setImageUrl("");
      await loadAllData();
    } catch (err: unknown) {
      setBannerMsg({ type: "err", text: extractErrorMessage(err) });
    } finally {
      setSavingProduct(false);
    }
  }

  function startEditProduct(p: Product) {
    if (!isOwnerOrAdmin) return;
    setEditingId(p.id);
    setEditName(p.name || "");
    setEditCostPrice(Number(p.cost_price || 0));
    setEditPrice(Number(p.selling_price || 0));
    setEditStock(Number(p.stock_qty || 0));
    setEditImageUrl(p.image_url || "");
  }

  async function saveProductQuickEdit(id: string) {
    if (!isOwnerOrAdmin) return;
    const trimmedName = editName.trim();
    if (!trimmedName) {
      setBannerMsg({ type: "err", text: "لا يمكن ترك اسم المنتج فارغاً." });
      return;
    }

    const supabase = getSupabase();
    if (!supabase) {
      setBannerMsg({
        type: "err",
        text: "إعدادات Supabase غير مكتملة (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY).",
      });
      return;
    }

    setBannerMsg(null);
    try {
      const { error } = await supabase
        .from("products")
        .update({
          name: trimmedName,
          name_ar: trimmedName,
          name_original: trimmedName,
          cost_price: Number(editCostPrice || 0),
          selling_price: Number(editPrice || 0),
          stock_qty: Math.max(0, Math.floor(Number(editStock || 0))),
          image_url: editImageUrl.trim() || null,
        })
        .eq("id", id);

      if (error) throw error;
      setEditingId(null);
      setBannerMsg({
        type: "ok",
        text: "تم تحديث بيانات المنتج (الاسم، سعر التكلفة، سعر البيع، الرصيد، والصورة) بنجاح.",
      });
      await loadAllData();
    } catch (err: unknown) {
      setBannerMsg({ type: "err", text: extractErrorMessage(err) });
    }
  }

  async function handleDeleteProduct(p: Product) {
    if (!isOwnerOrAdmin) return;
    if (typeof window !== "undefined") {
      const confirmed = window.confirm(
        `هل أنت متأكد من حذف المنتج "${p.name}" (${p.sku || "بدون كود"}) نهائياً؟`
      );
      if (!confirmed) return;
    }

    const supabase = getSupabase();
    if (!supabase) {
      setBannerMsg({
        type: "err",
        text: "إعدادات Supabase غير مكتملة (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY).",
      });
      return;
    }

    setDeletingId(p.id);
    setBannerMsg(null);
    try {
      const { error } = await supabase.from("products").delete().eq("id", p.id);
      if (error) throw error;

      if (editingId === p.id) {
        setEditingId(null);
      }
      setCart((prev) => prev.filter((item) => item.product.id !== p.id));
      setBannerMsg({ type: "ok", text: `تم حذف المنتج "${p.name}" بنجاح.` });
      await loadAllData();
    } catch (err: unknown) {
      setBannerMsg({ type: "err", text: extractErrorMessage(err) });
    } finally {
      setDeletingId(null);
    }
  }

  const filteredPeriodOrders = useMemo(() => {
    const startMs = dateFrom
      ? new Date(`${dateFrom}T00:00:00`).getTime()
      : null;
    const endMs = dateTo
      ? new Date(`${dateTo}T23:59:59.999`).getTime()
      : null;

    return orders.filter((o) => {
      const orderMs = new Date(o.created_at).getTime();
      if (Number.isNaN(orderMs)) return false;
      if (startMs !== null && !Number.isNaN(startMs) && orderMs < startMs) {
        return false;
      }
      if (endMs !== null && !Number.isNaN(endMs) && orderMs > endMs) {
        return false;
      }
      return true;
    });
  }, [orders, dateFrom, dateTo]);

  const productPerformanceRows = useMemo(() => {
    const activeOrdersMap = new Map<string, OrderRecord>();
    let earliestOrderMs = Infinity;
    let latestOrderMs = -Infinity;

    for (const o of filteredPeriodOrders) {
      if (lowerStatus(o.status) === "returned") continue;
      activeOrdersMap.set(o.id, o);
      const t = new Date(o.created_at).getTime();
      if (!Number.isNaN(t)) {
        if (t < earliestOrderMs) earliestOrderMs = t;
        if (t > latestOrderMs) latestOrderMs = t;
      }
    }

    const safeNowMs = Date.now();
    const filterStartMs = dateFrom
      ? new Date(`${dateFrom}T00:00:00`).getTime()
      : earliestOrderMs;
    const filterEndMs = dateTo
      ? new Date(`${dateTo}T23:59:59.999`).getTime()
      : Number.isFinite(latestOrderMs)
      ? Math.max(latestOrderMs, safeNowMs)
      : safeNowMs;

    const rawDays =
      Number.isFinite(filterStartMs) &&
      Number.isFinite(filterEndMs) &&
      filterEndMs >= filterStartMs
        ? Math.round((filterEndMs - filterStartMs) / (1000 * 60 * 60 * 24)) + 1
        : 1;
    const overallPeriodDays = Math.max(1, Number.isFinite(rawDays) ? rawDays : 1);

    const statsMap = new Map<
      string,
      {
        soldQty: number;
        orderIds: Set<string>;
        totalRevenue: number;
        totalCost: number;
        realizedProfit: number;
        firstMs: number;
        lastMs: number;
      }
    >();

    for (const item of allOrderItems) {
      const ord = activeOrdersMap.get(item.order_id);
      if (!ord) continue;

      const ordMs = new Date(ord.created_at).getTime();
      const existing = statsMap.get(item.product_id) || {
        soldQty: 0,
        orderIds: new Set<string>(),
        totalRevenue: 0,
        totalCost: 0,
        realizedProfit: 0,
        firstMs: Infinity,
        lastMs: -Infinity,
      };

      const qty = Number(item.quantity || 0);
      const lineTotal = Number(item.line_total || 0);
      const lineCost = Number(item.unit_cost || 0) * qty;
      const lineProfit = Number(item.line_profit || lineTotal - lineCost);

      existing.soldQty += qty;
      existing.orderIds.add(item.order_id);
      existing.totalRevenue += lineTotal;
      existing.totalCost += lineCost;
      existing.realizedProfit += lineProfit;

      if (!Number.isNaN(ordMs)) {
        if (ordMs < existing.firstMs) existing.firstMs = ordMs;
        if (ordMs > existing.lastMs) existing.lastMs = ordMs;
      }

      statsMap.set(item.product_id, existing);
    }

    const rows: ProductPerformanceRow[] = products
      .filter((p) => p.is_active)
      .map((p) => {
        const st = statsMap.get(p.id);
        if (!st || st.soldQty <= 0) {
          return {
            product: p,
            soldQty: 0,
            ordersCount: 0,
            totalRevenue: 0,
            totalCost: 0,
            realizedProfit: 0,
            firstSaleAt: null,
            lastSaleAt: null,
            activeSpanDays: 0,
            daysPerUnit: null,
            unitsPerDay: 0,
            stockTurnoverDays: null,
          };
        }

        const safeFirstMs = Number.isFinite(st.firstMs) ? st.firstMs : filterEndMs;
        const safeLastMs = Number.isFinite(st.lastMs) ? st.lastMs : safeNowMs;
        const spanStart = dateFrom
          ? filterStartMs
          : Math.min(safeFirstMs, filterEndMs);
        const spanEnd = dateTo ? filterEndMs : Math.max(safeLastMs, safeNowMs);
        const activeSpanDays = Math.max(
          1,
          Math.round((spanEnd - spanStart) / (1000 * 60 * 60 * 24)) + 1
        );

        const effectiveDays = dateFrom || dateTo ? overallPeriodDays : activeSpanDays;
        const daysPerUnit = effectiveDays / st.soldQty;
        const unitsPerDay = st.soldQty / effectiveDays;
        const stockTurnoverDays =
          unitsPerDay > 0 && Number(p.stock_qty || 0) > 0
            ? Number(p.stock_qty || 0) / unitsPerDay
            : Number(p.stock_qty || 0) === 0
            ? 0
            : null;

        return {
          product: p,
          soldQty: st.soldQty,
          ordersCount: st.orderIds.size,
          totalRevenue: st.totalRevenue,
          totalCost: st.totalCost,
          realizedProfit: st.realizedProfit,
          firstSaleAt: Number.isFinite(st.firstMs) ? new Date(st.firstMs).toISOString() : null,
          lastSaleAt: Number.isFinite(st.lastMs) ? new Date(st.lastMs).toISOString() : null,
          activeSpanDays: effectiveDays,
          daysPerUnit,
          unitsPerDay,
          stockTurnoverDays,
        };
      });

    const filteredRows = onlySoldProducts
      ? rows.filter((r) => r.soldQty > 0)
      : rows;

    return [...filteredRows].sort((a, b) => {
      if (perfSortBy === "profit_desc") {
        if (b.realizedProfit !== a.realizedProfit) {
          return b.realizedProfit - a.realizedProfit;
        }
        return b.totalRevenue - a.totalRevenue;
      }
      if (perfSortBy === "turnover_fast") {
        if (b.unitsPerDay !== a.unitsPerDay) {
          return b.unitsPerDay - a.unitsPerDay;
        }
        return b.soldQty - a.soldQty;
      }
      if (perfSortBy === "revenue_desc") {
        return b.totalRevenue - a.totalRevenue;
      }
      return b.soldQty - a.soldQty;
    });
  }, [products, allOrderItems, filteredPeriodOrders, dateFrom, dateTo, perfSortBy, onlySoldProducts]);

  const chartDatasets = useMemo(() => {
    const bySalesAndProfit = [...productPerformanceRows].sort(
      (a, b) => b.totalRevenue - a.totalRevenue || b.realizedProfit - a.realizedProfit
    );
    const byTurnover = [...productPerformanceRows].sort(
      (a, b) => b.unitsPerDay - a.unitsPerDay || b.soldQty - a.soldQty
    );

    const limit = showAllInCharts ? bySalesAndProfit.length : 10;
    const salesProfitList = bySalesAndProfit.slice(0, limit);
    const turnoverList = byTurnover.slice(0, limit);

    const maxRevenue = Math.max(
      1,
      ...salesProfitList.map((r) => Math.max(r.totalRevenue, r.realizedProfit))
    );
    const maxUnitsPerDay = Math.max(
      0.01,
      ...turnoverList.map((r) => r.unitsPerDay)
    );

    return {
      salesProfitList,
      turnoverList,
      maxRevenue,
      maxUnitsPerDay,
      hasAnySales: productPerformanceRows.some((r) => r.soldQty > 0),
    };
  }, [productPerformanceRows, showAllInCharts]);

  const inventoryAndPeriodStats = useMemo(() => {
    let totalCostValue = 0;
    let totalRetailValue = 0;
    let totalExpectedProfit = 0;

    for (const p of products) {
      if (!p.is_active) continue;
      const qty = Number(p.stock_qty || 0);
      const unitCost = getUnitTotalCost(p);
      const unitPrice = Number(p.selling_price || 0);
      totalCostValue += unitCost * qty;
      totalRetailValue += unitPrice * qty;
      totalExpectedProfit += (unitPrice - unitCost) * qty;
    }

    const activePeriodOrders = filteredPeriodOrders.filter(
      (o) => lowerStatus(o.status) !== "returned"
    );
    const periodSales = activePeriodOrders.reduce(
      (s, o) => s + Number(o.total_amount || 0),
      0
    );
    const periodTotalCost = activePeriodOrders.reduce(
      (s, o) => s + Number(o.total_cost || 0),
      0
    );
    const periodNetProfit = activePeriodOrders.reduce(
      (s, o) => s + Number(o.net_profit || 0),
      0
    );

    return {
      totalCostValue,
      totalRetailValue,
      totalExpectedProfit,
      periodOrdersCount: activePeriodOrders.length,
      periodSales,
      periodTotalCost,
      periodNetProfit,
    };
  }, [products, filteredPeriodOrders]);

  function applyQuickRange(preset: "7d" | "this_month" | "last_month" | "all") {
    const now = new Date();
    if (preset === "all") {
      setDateFrom("");
      setDateTo("");
      return;
    }
    if (preset === "7d") {
      const start = new Date(now);
      start.setDate(now.getDate() - 6);
      setDateFrom(toInputDateLocal(start));
      setDateTo(toInputDateLocal(now));
      return;
    }
    if (preset === "this_month") {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      setDateFrom(toInputDateLocal(start));
      setDateTo(toInputDateLocal(end));
      return;
    }
    if (preset === "last_month") {
      const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const end = new Date(now.getFullYear(), now.getMonth(), 0);
      setDateFrom(toInputDateLocal(start));
      setDateTo(toInputDateLocal(end));
    }
  }

  const pageBg = darkMode
    ? "bg-[#111317] text-[#F3F4F6]"
    : "bg-[#FBF9F5] text-[#1F1B18]";
  const cardBg = darkMode
    ? "bg-[#1A1D24] border-[#2C313C] text-[#F3F4F6]"
    : "bg-white border-[#E8E1D5] text-[#1F1B18]";
  const subtleCardBg = darkMode
    ? "bg-[#222731] border-[#323846] text-[#F3F4F6]"
    : "bg-[#FBF9F5] border-[#E8E1D5] text-[#1F1B18]";
  const mutedText = darkMode ? "text-[#9CA3AF]" : "text-[#6E655F]";
  const inputStyle = darkMode
    ? "border-[#343B4A] bg-[#14171D] text-[#F3F4F6] placeholder-[#6B7280]"
    : "border-[#DDD4C7] bg-[#FBF9F5] text-[#1F1B18]";
  const navBtnInactive = darkMode
    ? "bg-[#222731] text-[#E5E7EB] border-[#343B4A] hover:bg-[#2B313E]"
    : "bg-[#FBF9F5] text-[#1F1B18] border-[#DDD4C7] hover:bg-[#EFE9DF]";
  const navBtnActive = darkMode
    ? "bg-white text-[#111317] border-white"
    : "bg-[#1F1B18] text-white border-[#1F1B18]";
  const rowDivider = darkMode ? "border-[#282D37]" : "border-[#F1ECE3]";
  const rowHover = darkMode ? "hover:bg-[#222731]" : "hover:bg-[#FBF9F5]";

  return (
    <main
      dir="rtl"
      onClick={() => {
        if (zoomedImageKey) setZoomedImageKey(null);
      }}
      className={`min-h-screen transition-colors duration-200 ${pageBg} p-4 md:p-6`}
    >
      <div className="max-w-7xl mx-auto space-y-6">
        <header className={`border rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm ${cardBg}`}>
          <div>
            <h1 className="text-xl md:text-2xl font-bold">Lumiere Care POS</h1>
            <p className={`text-sm ${mutedText}`}>
              مرحباً {profile?.full_name || "مستخدم"} — الدور: {profile?.role || "cashier"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleDarkMode}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition ${navBtnInactive}`}
              title={darkMode ? "التبديل إلى الوضع الفاتح" : "التبديل إلى الوضع الداكن"}
            >
              {darkMode ? "☀️ وضع نهاري" : "🌙 دارك مود"}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("pos")}
              className={`px-4 py-2 rounded-xl text-sm font-semibold border transition ${
                activeTab === "pos" ? navBtnActive : navBtnInactive
              }`}
            >
              الكاشير (POS)
            </button>

            {isOwnerOrAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab("products")}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold border transition ${
                    activeTab === "products" ? navBtnActive : navBtnInactive
                  }`}
                >
                  المنتجات ({products.filter((p) => p.is_active).length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("profits")}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold border transition ${
                    activeTab === "profits" ? navBtnActive : navBtnInactive
                  }`}
                >
                  شيت الأرباح والفواتير
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onSignOut}
              className={`px-4 py-2 rounded-xl border text-sm font-medium transition ${
                darkMode
                  ? "border-[#343B4A] bg-[#1A1D24] text-[#9CA3AF] hover:bg-[#222731]"
                  : "border-[#DDD4C7] bg-white text-[#6E655F] hover:bg-[#EFE9DF]"
              }`}
            >
              تسجيل الخروج
            </button>
          </div>
        </header>

        {bannerMsg && (
          <div
            className={`rounded-2xl p-4 text-sm font-medium border ${
              bannerMsg.type === "ok"
                ? darkMode
                  ? "bg-emerald-950/60 border-emerald-800 text-emerald-200"
                  : "bg-emerald-50 border-emerald-200 text-emerald-900"
                : darkMode
                ? "bg-red-950/60 border-red-800 text-red-200"
                : "bg-red-50 border-red-200 text-red-900"
            }`}
          >
            {bannerMsg.text}
          </div>
        )}

        {loading ? (
          <div className={`border rounded-2xl p-8 text-center text-sm ${cardBg} ${mutedText}`}>
            جاري تحميل البيانات...
          </div>
        ) : activeTab === "pos" || !isOwnerOrAdmin ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className={`lg:col-span-7 border rounded-2xl p-5 shadow-sm space-y-4 ${cardBg}`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold">اختيار المنتجات للبيع</h2>
                    <p className={`text-xs ${mutedText}`}>
                      اضغط على صورة المنتج لبروزها وتكبيرها قليلاً لفحص التفاصيل
                    </p>
                  </div>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث بالاسم أو الكود SKU..."
                    className={`w-full sm:w-64 h-10 px-3 rounded-xl border text-sm focus:outline-none ${inputStyle}`}
                  />
                </div>

                {filteredProducts.length === 0 ? (
                  <div className={`border border-dashed rounded-xl p-8 text-center text-sm ${subtleCardBg} ${mutedText}`}>
                    {isOwnerOrAdmin
                      ? "لا توجد منتجات مضافة بعد."
                      : "لا توجد منتجات متاحة برصيد حالياً."}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[560px] overflow-y-auto pr-1">
                    {filteredProducts.map((p) => {
                      const outOfStock = Number(p.stock_qty || 0) <= 0;
                      const lowStock =
                        !outOfStock && Number(p.stock_qty || 0) <= Number(p.min_stock_alert || 3);
                      const imgKey = `pos-${p.id}`;
                      const isZoomed = zoomedImageKey === imgKey;

                      return (
                        <div
                          key={p.id}
                          onClick={() => {
                            if (!outOfStock) addToCart(p);
                          }}
                          role={outOfStock ? undefined : "button"}
                          tabIndex={outOfStock ? -1 : 0}
                          onKeyDown={(e) => {
                            if (!outOfStock && (e.key === "Enter" || e.key === " ")) {
                              e.preventDefault();
                              addToCart(p);
                            }
                          }}
                          className={`text-right p-4 rounded-xl border transition flex flex-col justify-between gap-2 relative ${
                            outOfStock
                              ? darkMode
                                ? "bg-[#15181E] border-[#262B35] opacity-60 cursor-not-allowed"
                                : "bg-stone-100 border-stone-200 opacity-60 cursor-not-allowed"
                              : darkMode
                              ? "bg-[#222731] border-[#323846] hover:border-white/60 cursor-pointer"
                              : "bg-[#FBF9F5] border-[#E8E1D5] hover:border-[#1F1B18] hover:bg-white cursor-pointer"
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            {p.image_url ? (
                              <img
                                src={p.image_url}
                                alt={p.name}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setZoomedImageKey(isZoomed ? null : imgKey);
                                }}
                                title={isZoomed ? "اضغط لتصغير الصورة" : "اضغط لبروز الصورة قليلاً"}
                                className={`w-14 h-14 rounded-lg object-cover border shrink-0 cursor-zoom-in transition-transform duration-200 origin-bottom ${
                                  darkMode ? "border-[#3B4252] bg-[#14171D]" : "border-[#E8E1D5] bg-white"
                                } ${
                                  isZoomed
                                    ? "scale-[2.15] -translate-y-3 z-30 shadow-2xl ring-2 ring-amber-500 cursor-zoom-out"
                                    : "hover:scale-105"
                                }`}
                              />
                            ) : (
                              <div
                                className={`w-14 h-14 rounded-lg border border-dashed flex items-center justify-center text-[10px] shrink-0 ${
                                  darkMode
                                    ? "border-[#3B4252] bg-[#14171D] text-[#9CA3AF]"
                                    : "border-[#DDD4C7] bg-white text-[#6E655F]"
                                }`}
                              >
                                بلا صورة
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className={`text-xs ${mutedText}`}>
                                  {p.sku || "بدون كود"} {p.volume_ml ? `• ${p.volume_ml}ml` : ""}
                                </span>
                                <span
                                  className={`text-xs px-2 py-0.5 rounded-full font-semibold shrink-0 ${
                                    outOfStock
                                      ? "bg-red-100 text-red-800"
                                      : lowStock
                                      ? "bg-amber-100 text-amber-800"
                                      : "bg-emerald-100 text-emerald-800"
                                  }`}
                                >
                                  رصيد: {p.stock_qty}
                                </span>
                              </div>
                              <div className="font-bold text-sm mt-1 leading-snug">{p.name}</div>
                            </div>
                          </div>
                          <div
                            className={`text-base font-bold pt-1 border-t ${
                              darkMode ? "border-[#323846]/80" : "border-[#E8E1D5]/60"
                            }`}
                          >
                            {formatNum(p.selling_price)} ج.م
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <form
                onSubmit={handleCheckout}
                className={`lg:col-span-5 border rounded-2xl p-5 shadow-sm space-y-4 ${cardBg}`}
              >
                <h2 className="text-lg font-bold">سلة الفاتورة الحالية</h2>

                {cart.length === 0 ? (
                  <div className={`border border-dashed rounded-xl p-6 text-center text-sm ${subtleCardBg} ${mutedText}`}>
                    السلة فارغة — اضغط على أي منتج له رصيد لإضافته للفاتورة.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {cart.map((item) => (
                      <div
                        key={item.product.id}
                        className={`flex items-center justify-between gap-2 p-3 rounded-xl border ${subtleCardBg}`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {item.product.image_url && (
                            <img
                              src={item.product.image_url}
                              alt={item.product.name}
                              className="w-10 h-10 rounded-lg object-cover border border-[#E8E1D5] shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <div className="font-semibold text-sm truncate">{item.product.name}</div>
                            <div className={`text-xs ${mutedText}`}>
                              {formatNum(item.product.selling_price)} × {item.quantity} ={" "}
                              <strong>
                                {formatNum(item.product.selling_price * item.quantity)}
                              </strong>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.product.id, item.quantity - 1)}
                            className={`w-7 h-7 rounded-lg border font-bold ${navBtnInactive}`}
                          >
                            -
                          </button>
                          <span className="w-7 text-center text-sm font-semibold">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.product.id, item.quantity + 1)}
                            className={`w-7 h-7 rounded-lg border font-bold ${navBtnInactive}`}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className={`grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t ${darkMode ? "border-[#2C313C]" : "border-[#E8E1D5]"}`}>
                  <div>
                    <label className={`block text-xs mb-1 ${mutedText}`}>اسم العميل (اختياري)</label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className={`w-full h-10 px-3 rounded-xl border text-sm ${inputStyle}`}
                    />
                  </div>
                  <div>
                    <label className={`block text-xs mb-1 ${mutedText}`}>رقم الهاتف (اختياري)</label>
                    <input
                      type="text"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className={`w-full h-10 px-3 rounded-xl border text-sm ${inputStyle}`}
                    />
                  </div>
                  <div>
                    <label className={`block text-xs mb-1 ${mutedText}`}>قناة البيع</label>
                    <select
                      value={channel}
                      onChange={(e) => setChannel(e.target.value)}
                      className={`w-full h-10 px-3 rounded-xl border text-sm ${inputStyle}`}
                    >
                      <option value="POS">نقطة بيع / كاشير</option>
                      <option value="WhatsApp">واتساب</option>
                      <option value="Facebook">فيسبوك / إعلانات</option>
                      <option value="Website">الموقع</option>
                    </select>
                  </div>
                  <div>
                    <label className={`block text-xs mb-1 ${mutedText}`}>طريقة الدفع</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className={`w-full h-10 px-3 rounded-xl border text-sm ${inputStyle}`}
                    >
                      <option value="Cash">كاش</option>
                      <option value="InstaPay">إنستا باي</option>
                      <option value="Wallet">محفظة إلكترونية</option>
                      <option value="Card">بطاقة بنكية</option>
                    </select>
                  </div>
                  <div>
                    <label className={`block text-xs mb-1 ${mutedText}`}>خصم</label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={discount}
                      onChange={(e) => setDiscount(Number(e.target.value))}
                      className={`w-full h-10 px-3 rounded-xl border text-sm ${inputStyle}`}
                    />
                  </div>
                  <div>
                    <label className={`block text-xs mb-1 ${mutedText}`}>مصاريف شحن/توصيل</label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={deliveryFee}
                      onChange={(e) => setDeliveryFee(Number(e.target.value))}
                      className={`w-full h-10 px-3 rounded-xl border text-sm ${inputStyle}`}
                    />
                  </div>
                </div>

                <div className={`border rounded-xl p-3 space-y-1 text-sm ${subtleCardBg}`}>
                  <div className="flex justify-between">
                    <span className={mutedText}>إجمالي المنتجات:</span>
                    <span className="font-semibold">{formatNum(cartSubtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className={mutedText}>الخصم / الشحن:</span>
                    <span>
                      -{formatNum(discount)} / +{formatNum(deliveryFee)}
                    </span>
                  </div>
                  <div className={`flex justify-between text-base font-bold pt-1 border-t ${darkMode ? "border-[#323846]" : "border-[#E8E1D5]"}`}>
                    <span>الإجمالي النهائي:</span>
                    <span>{formatNum(cartFinalTotal)}</span>
                  </div>
                  {isOwnerOrAdmin && (
                    <div className="flex justify-between text-xs text-emerald-500 pt-1">
                      <span>صافي الربح التقديري للفاتورة:</span>
                      <span className="font-bold">{formatNum(cartEstimatedProfit)}</span>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submittingOrder || cart.length === 0}
                  className={`w-full h-11 rounded-xl font-bold text-sm hover:opacity-95 disabled:opacity-50 ${
                    darkMode ? "bg-white text-[#111317]" : "bg-[#1F1B18] text-white"
                  }`}
                >
                  {submittingOrder ? "جاري تسجيل الفاتورة..." : "إتمام الفاتورة وخصم المخزون"}
                </button>
              </form>
            </div>

            {!isOwnerOrAdmin && (
              <div className={`border rounded-2xl p-5 shadow-sm overflow-x-auto ${cardBg}`}>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h2 className="text-lg font-bold">أوردراتي خلال آخر 24 ساعة</h2>
                  <span className={`text-xs ${mutedText}`}>
                    تظهر الفواتير المنفذة خلال 24 ساعة فقط ويمكنك التراجع عنها باختيار السبب
                  </span>
                </div>

                {orders.length === 0 ? (
                  <div className={`border border-dashed rounded-xl p-6 text-center text-sm ${subtleCardBg} ${mutedText}`}>
                    لا توجد أوردرات لك خلال آخر 24 ساعة.
                  </div>
                ) : (
                  <table className="w-full text-sm text-right border-collapse">
                    <thead>
                      <tr className={`border-b ${darkMode ? "border-[#2C313C]" : "border-[#E8E1D5]"} ${mutedText}`}>
                        <th className="py-2.5 px-2">رقم الفاتورة</th>
                        <th className="py-2.5 px-2">القناة / الدفع</th>
                        <th className="py-2.5 px-2">الإجمالي</th>
                        <th className="py-2.5 px-2">الحالة</th>
                        <th className="py-2.5 px-2">الوقت</th>
                        <th className="py-2.5 px-2">إجراء</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((o) => {
                        const isReturned = lowerStatus(o.status) === "returned";
                        const canReturn =
                          !isReturned &&
                          (!currentUserId || o.created_by === currentUserId) &&
                          isWithin24Hours(o.created_at);

                        return (
                          <tr key={o.id} className={`border-b ${rowDivider}`}>
                            <td className="py-2.5 px-2 font-mono text-xs">{o.order_number}</td>
                            <td className="py-2.5 px-2">
                              {o.channel} • {o.payment_method}
                            </td>
                            <td className="py-2.5 px-2 font-semibold">
                              {formatNum(o.total_amount)}
                            </td>
                            <td className="py-2.5 px-2">
                              {isReturned ? (
                                <span className="inline-block text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-800 font-semibold">
                                  مرتجع {o.return_reason ? `(${o.return_reason})` : ""}
                                </span>
                              ) : (
                                <span className="inline-block text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
                                  مكتمل
                                </span>
                              )}
                            </td>
                            <td className={`py-2.5 px-2 text-xs ${mutedText}`}>
                              {new Date(o.created_at).toLocaleString("ar-EG")}
                            </td>
                            <td className="py-2.5 px-2">
                              {canReturn ? (
                                <button
                                  type="button"
                                  onClick={() => openReturnModal(o)}
                                  className="px-3 py-1 rounded-lg border border-red-200 bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100"
                                >
                                  تراجع عن البيعة
                                </button>
                              ) : (
                                <span className={`text-xs ${mutedText}`}>—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>
        ) : activeTab === "products" ? (
          <div className="space-y-6">
            <form
              onSubmit={handleAddProduct}
              className={`border rounded-2xl p-5 shadow-sm space-y-4 ${cardBg}`}
            >
              <h2 className="text-lg font-bold">
                إضافة منتج جديد (تلقائي الكود التالي: {getNextSkuFromProducts(products)})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                <div>
                  <label className={`block text-xs mb-1 ${mutedText}`}>اسم المنتج *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثال: Balea Aqua Serum, 30 ml"
                    className={`w-full h-10 px-3 rounded-xl border text-sm ${inputStyle}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs mb-1 ${mutedText}`}>الكود (تلقائي بالتسلسل)</label>
                  <input
                    type="text"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className={`w-full h-10 px-3 rounded-xl border text-sm ${inputStyle}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs mb-1 ${mutedText}`}>الفئة</label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className={`w-full h-10 px-3 rounded-xl border text-sm ${inputStyle}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs mb-1 ${mutedText}`}>السعة (ml)</label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={volumeMl}
                    onChange={(e) => setVolumeMl(Number(e.target.value))}
                    className={`w-full h-10 px-3 rounded-xl border text-sm ${inputStyle}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs mb-1 ${mutedText}`}>سعر التكلفة</label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={costPrice}
                    onChange={(e) => setCostPrice(Number(e.target.value))}
                    className={`w-full h-10 px-3 rounded-xl border text-sm ${inputStyle}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs mb-1 ${mutedText}`}>تكلفة الشحن للوحدة</label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={shippingCost}
                    onChange={(e) => setShippingCost(Number(e.target.value))}
                    className={`w-full h-10 px-3 rounded-xl border text-sm ${inputStyle}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs mb-1 ${mutedText}`}>تكلفة إضافية</label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={extraCost}
                    onChange={(e) => setExtraCost(Number(e.target.value))}
                    className={`w-full h-10 px-3 rounded-xl border text-sm ${inputStyle}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs mb-1 ${mutedText}`}>سعر البيع المقرب (للكاشير)</label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={sellingPrice}
                    onChange={(e) => setSellingPrice(Number(e.target.value))}
                    className={`w-full h-10 px-3 rounded-xl border text-sm ${inputStyle}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs mb-1 ${mutedText}`}>الرصيد الحالي (المخزون)</label>
                  <input
                    type="number"
                    min={0}
                    step="1"
                    value={stockQty}
                    onChange={(e) => setStockQty(Number(e.target.value))}
                    className={`w-full h-10 px-3 rounded-xl border text-sm ${inputStyle}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs mb-1 ${mutedText}`}>تنبيه انخفاض الرصيد</label>
                  <input
                    type="number"
                    min={0}
                    step="1"
                    value={minStockAlert}
                    onChange={(e) => setMinStockAlert(Number(e.target.value))}
                    className={`w-full h-10 px-3 rounded-xl border text-sm ${inputStyle}`}
                  />
                </div>
                <div className="sm:col-span-2 flex items-center gap-3">
                  <div className="flex-1">
                    <label className={`block text-xs mb-1 ${mutedText}`}>
                      صورة المنتج (اختيار ملف من الجهاز)
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleNewProductImageChange}
                      className={`w-full text-xs file:ml-2 file:py-1.5 file:px-3 file:rounded-lg file:border file:font-semibold ${mutedText} ${
                        darkMode
                          ? "file:border-[#343B4A] file:bg-[#222731] file:text-[#F3F4F6]"
                          : "file:border-[#DDD4C7] file:bg-[#FBF9F5] file:text-[#1F1B18]"
                      }`}
                    />
                  </div>
                  {imageUrl && (
                    <div className="flex items-center gap-2 shrink-0">
                      <img
                        src={imageUrl}
                        alt="معاينة المنتج"
                        className="w-12 h-12 rounded-lg object-cover border border-[#E8E1D5]"
                      />
                      <button
                        type="button"
                        onClick={() => setImageUrl("")}
                        className="text-xs text-red-500 font-semibold"
                      >
                        إزالة
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <div className={`text-xs ${mutedText}`}>
                  إجمالي تكلفة الوحدة:{" "}
                  <strong>
                    {formatNum(Number(costPrice || 0) + Number(shippingCost || 0) + Number(extraCost || 0))}
                  </strong>{" "}
                  | ربح الوحدة المتوقع:{" "}
                  <strong className="text-emerald-500">
                    {formatNum(
                      Number(sellingPrice || 0) -
                        (Number(costPrice || 0) + Number(shippingCost || 0) + Number(extraCost || 0))
                    )}
                  </strong>
                </div>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className={`px-5 py-2.5 rounded-xl text-sm font-bold hover:opacity-95 disabled:opacity-50 ${
                    darkMode ? "bg-white text-[#111317]" : "bg-[#1F1B18] text-white"
                  }`}
                >
                  {savingProduct ? "جاري الحفظ..." : "حفظ المنتج"}
                </button>
              </div>
            </form>

            <div className={`border rounded-2xl p-5 shadow-sm overflow-x-auto ${cardBg}`}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h2 className="text-lg font-bold">قائمة المنتجات والمخزون</h2>
                <span className={`text-xs ${mutedText}`}>
                  اضغط على صورة المنتج لبروزها وتكبيرها قليلاً
                </span>
              </div>
              <table className="w-full text-sm text-right border-collapse">
                <thead>
                  <tr className={`border-b ${darkMode ? "border-[#2C313C]" : "border-[#E8E1D5]"} ${mutedText}`}>
                    <th className="py-2.5 px-2">الصورة</th>
                    <th className="py-2.5 px-2">الكود</th>
                    <th className="py-2.5 px-2">المنتج</th>
                    <th className="py-2.5 px-2">سعر التكلفة</th>
                    <th className="py-2.5 px-2">سعر البيع</th>
                    <th className="py-2.5 px-2">ربح الوحدة</th>
                    <th className="py-2.5 px-2">الرصيد</th>
                    <th className="py-2.5 px-2">إجراء</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => {
                    const unitCost = getUnitTotalCost(p);
                    const unitProfit = getUnitProfit(p);
                    const isEditing = editingId === p.id;
                    const listImgKey = `list-${p.id}`;
                    const isZoomed = zoomedImageKey === listImgKey;

                    return (
                      <tr key={p.id} className={`border-b ${rowDivider}`}>
                        <td className="py-2.5 px-2">
                          {isEditing ? (
                            <div className="space-y-1">
                              {editImageUrl && (
                                <img
                                  src={editImageUrl}
                                  alt={p.name}
                                  className="w-10 h-10 rounded object-cover border border-[#E8E1D5]"
                                />
                              )}
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleEditProductImageChange}
                                className="w-36 text-[11px]"
                              />
                              {editImageUrl && (
                                <button
                                  type="button"
                                  onClick={() => setEditImageUrl("")}
                                  className="block text-[11px] text-red-500"
                                >
                                  مسح الصورة
                                </button>
                              )}
                            </div>
                          ) : p.image_url ? (
                            <img
                              src={p.image_url}
                              alt={p.name}
                              onClick={(e) => {
                                e.stopPropagation();
                                setZoomedImageKey(isZoomed ? null : listImgKey);
                              }}
                              title={isZoomed ? "اضغط لتصغير الصورة" : "اضغط لبروز الصورة قليلاً"}
                              className={`w-11 h-11 rounded-lg object-cover border cursor-zoom-in transition-transform duration-200 origin-bottom ${
                                darkMode ? "border-[#3B4252]" : "border-[#E8E1D5]"
                              } ${
                                isZoomed
                                  ? "scale-[2.3] -translate-y-2 z-30 shadow-2xl ring-2 ring-amber-500 cursor-zoom-out"
                                  : "hover:scale-105"
                              }`}
                            />
                          ) : (
                            <span className={`text-xs ${mutedText}`}>—</span>
                          )}
                        </td>
                        <td className={`py-2.5 px-2 text-xs ${mutedText}`}>{p.sku || "-"}</td>
                        <td className="py-2.5 px-2 font-semibold">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              className={`w-full min-w-44 h-8 px-2 rounded border font-normal ${inputStyle}`}
                            />
                          ) : (
                            p.name
                          )}
                        </td>
                        <td className="py-2.5 px-2">
                          {isEditing ? (
                            <input
                              type="number"
                              min={0}
                              step="any"
                              value={editCostPrice}
                              onChange={(e) => setEditCostPrice(Number(e.target.value))}
                              className={`w-24 h-8 px-2 rounded border ${inputStyle}`}
                            />
                          ) : (
                            formatNum(unitCost)
                          )}
                        </td>
                        <td className="py-2.5 px-2">
                          {isEditing ? (
                            <input
                              type="number"
                              min={0}
                              step="any"
                              value={editPrice}
                              onChange={(e) => setEditPrice(Number(e.target.value))}
                              className={`w-24 h-8 px-2 rounded border ${inputStyle}`}
                            />
                          ) : (
                            formatNum(p.selling_price)
                          )}
                        </td>
                        <td
                          className={`py-2.5 px-2 font-semibold ${
                            unitProfit >= 0 ? "text-emerald-500" : "text-red-500"
                          }`}
                        >
                          {formatNum(unitProfit)}
                        </td>
                        <td className="py-2.5 px-2">
                          {isEditing ? (
                            <input
                              type="number"
                              min={0}
                              step="1"
                              value={editStock}
                              onChange={(e) => setEditStock(Number(e.target.value))}
                              className={`w-20 h-8 px-2 rounded border ${inputStyle}`}
                            />
                          ) : (
                            <span className="font-bold">{p.stock_qty}</span>
                          )}
                        </td>
                        <td className="py-2.5 px-2">
                          <div className="flex items-center gap-1.5">
                            {isEditing ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => saveProductQuickEdit(p.id)}
                                  className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                                    darkMode ? "bg-white text-[#111317]" : "bg-[#1F1B18] text-white"
                                  }`}
                                >
                                  حفظ
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingId(null)}
                                  className={`px-2.5 py-1 rounded-lg border text-xs font-semibold ${navBtnInactive}`}
                                >
                                  إلغاء
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => startEditProduct(p)}
                                  className={`px-3 py-1 rounded-lg border text-xs font-semibold ${navBtnInactive}`}
                                >
                                  تعديل
                                </button>
                                <button
                                  type="button"
                                  disabled={deletingId === p.id}
                                  onClick={() => handleDeleteProduct(p)}
                                  className="px-2.5 py-1 rounded-lg border border-red-200 bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100 disabled:opacity-50"
                                >
                                  {deletingId === p.id ? "..." : "حذف"}
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className={`border rounded-2xl p-5 shadow-sm space-y-4 ${cardBg}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">فلترة الفواتير والأرباح حسب الفترة</h2>
                  <p className={`text-xs mt-0.5 ${mutedText}`}>
                    حدد تاريخ البداية والنهاية لعرض فواتير الفترة، مبيعات كل منتج، أرباحه، والرسومات البيانية
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => applyQuickRange("7d")}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold ${navBtnInactive}`}
                  >
                    آخر 7 أيام
                  </button>
                  <button
                    type="button"
                    onClick={() => applyQuickRange("this_month")}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold ${navBtnInactive}`}
                  >
                    الشهر الحالي
                  </button>
                  <button
                    type="button"
                    onClick={() => applyQuickRange("last_month")}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold ${navBtnInactive}`}
                  >
                    الشهر السابق
                  </button>
                  <button
                    type="button"
                    onClick={() => applyQuickRange("all")}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold ${navBtnInactive}`}
                  >
                    كل الفترات
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 items-end">
                <div>
                  <label className={`block text-xs mb-1 ${mutedText}`}>من تاريخ</label>
                  <input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className={`w-full h-10 px-3 rounded-xl border text-sm ${inputStyle}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs mb-1 ${mutedText}`}>إلى تاريخ</label>
                  <input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className={`w-full h-10 px-3 rounded-xl border text-sm ${inputStyle}`}
                  />
                </div>
                <div className={`sm:col-span-2 text-xs border rounded-xl px-3.5 py-2.5 ${subtleCardBg} ${mutedText}`}>
                  الفترة النشطة:{" "}
                  <strong>
                    {dateFrom || "البداية"} ← {dateTo || "النهاية"}
                  </strong>{" "}
                  - عدد الفواتير الظاهرة:{" "}
                  <strong>{filteredPeriodOrders.length}</strong> (المكتملة:{" "}
                  <strong className="text-emerald-500">{inventoryAndPeriodStats.periodOrdersCount}</strong>)
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className={`border rounded-2xl p-4 shadow-sm ${cardBg}`}>
                <div className={`text-xs ${mutedText}`}>إجمالي مبيعات الفترة</div>
                <div className="text-xl font-bold mt-1">
                  {formatNum(inventoryAndPeriodStats.periodSales)}
                </div>
              </div>
              <div className={`border rounded-2xl p-4 shadow-sm ${cardBg}`}>
                <div className={`text-xs ${mutedText}`}>التكلفة الكلية لفواتير الفترة</div>
                <div className="text-xl font-bold mt-1 text-amber-500">
                  {formatNum(inventoryAndPeriodStats.periodTotalCost)}
                </div>
              </div>
              <div className={`border rounded-2xl p-4 shadow-sm ${cardBg}`}>
                <div className={`text-xs ${mutedText}`}>صافي الربح المحقق في الفترة</div>
                <div className="text-xl font-bold mt-1 text-emerald-500">
                  {formatNum(inventoryAndPeriodStats.periodNetProfit)}
                </div>
              </div>
              <div className={`border rounded-2xl p-4 shadow-sm ${cardBg}`}>
                <div className={`text-xs ${mutedText}`}>الربح المتوقع من المخزون الحالي</div>
                <div className="text-xl font-bold mt-1 text-emerald-500">
                  {formatNum(inventoryAndPeriodStats.totalExpectedProfit)}
                </div>
              </div>
            </div>

            <div className={`border rounded-2xl p-5 shadow-sm space-y-5 ${cardBg}`}>
              <div className={`flex flex-wrap items-center justify-between gap-3 border-b pb-3 ${darkMode ? "border-[#2C313C]" : "border-[#E8E1D5]"}`}>
                <div>
                  <h2 className="text-lg font-bold">
                    ملخص الرسومات البيانية لأداء المنتجات
                  </h2>
                  <p className={`text-xs mt-0.5 ${mutedText}`}>
                    مقارنة بصرية فورية بين كل المنتجات من حيث حجم المبيعات والأرباح وسرعة الدوران
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAllInCharts((prev) => !prev)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold ${navBtnInactive}`}
                  >
                    {showAllInCharts
                      ? "عرض أعلى 10 منتجات فقط"
                      : `عرض كل المنتجات (${productPerformanceRows.length})`}
                  </button>
                </div>
              </div>

              {!chartDatasets.hasAnySales ? (
                <div className={`border border-dashed rounded-xl p-8 text-center text-sm ${subtleCardBg} ${mutedText}`}>
                  لا توجد مبيعات مسجلة في الفترة المختارة لرسمها بيانياً بعد — بمجرد تسجيل أي فاتورة ستظهر الأعمدة تلقائياً.
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className={`border rounded-2xl p-4 space-y-3 ${subtleCardBg}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold">
                        1. مقارنة المبيعات وصافي الربح (الأعلى مبيعاً وربحاً)
                      </h3>
                      <div className="flex items-center gap-3 text-[11px]">
                        <span className="flex items-center gap-1">
                          <span
                            className={`w-2.5 h-2.5 rounded-sm inline-block ${
                              darkMode ? "bg-sky-400" : "bg-[#1F1B18]"
                            }`}
                          />
                          المبيعات
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
                          صافي الربح
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3 max-h-[420px] overflow-y-auto pl-1">
                      {chartDatasets.salesProfitList.map((row) => {
                        const revPct = Math.min(
                          100,
                          Math.max(
                            row.totalRevenue > 0 ? 3 : 0,
                            (row.totalRevenue / chartDatasets.maxRevenue) * 100
                          )
                        );
                        const profPct = Math.min(
                          100,
                          Math.max(
                            row.realizedProfit > 0 ? 3 : 0,
                            (Math.max(0, row.realizedProfit) / chartDatasets.maxRevenue) * 100
                          )
                        );

                        return (
                          <div
                            key={row.product.id}
                            className={`border rounded-xl p-2.5 space-y-1.5 ${
                              darkMode ? "bg-[#1A1D24] border-[#2C313C]" : "bg-white border-[#E8E1D5]"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-bold truncate" title={row.product.name}>
                                {row.product.sku ? `[${row.product.sku}] ` : ""}
                                {row.product.name}
                              </span>
                              <span className={`text-[11px] shrink-0 ${mutedText}`}>
                                {row.soldQty} قطعة
                              </span>
                            </div>

                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <div
                                  className={`flex-1 h-2.5 rounded-full overflow-hidden ${
                                    darkMode ? "bg-[#2A2F3A]" : "bg-[#EFE9DF]"
                                  }`}
                                >
                                  <div
                                    className={`h-full rounded-full transition-all duration-300 ${
                                      darkMode ? "bg-sky-400" : "bg-[#1F1B18]"
                                    }`}
                                    style={{ width: `${revPct}%` }}
                                  />
                                </div>
                                <span className="w-24 text-left text-[11px] font-semibold">
                                  {formatNum(row.totalRevenue)} ج.م
                                </span>
                              </div>

                              <div className="flex items-center gap-2">
                                <div
                                  className={`flex-1 h-2.5 rounded-full overflow-hidden ${
                                    darkMode ? "bg-emerald-950/60" : "bg-emerald-50"
                                  }`}
                                >
                                  <div
                                    className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                                    style={{ width: `${profPct}%` }}
                                  />
                                </div>
                                <span className="w-24 text-left text-[11px] font-bold text-emerald-500">
                                  +{formatNum(row.realizedProfit)} ج.م
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className={`border rounded-2xl p-4 space-y-3 ${subtleCardBg}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold">
                        2. مؤشر سرعة الدوران (الأسرع سحباً ونفاداً)
                      </h3>
                      <span className="flex items-center gap-1 text-[11px]">
                        <span className="w-2.5 h-2.5 rounded-sm bg-amber-500 inline-block" />
                        معدل السحب (قطعة / يوم)
                      </span>
                    </div>

                    <div className="space-y-3 max-h-[420px] overflow-y-auto pl-1">
                      {chartDatasets.turnoverList.map((row) => {
                        const speedPct = Math.min(
                          100,
                          Math.max(
                            row.unitsPerDay > 0 ? 4 : 0,
                            (row.unitsPerDay / chartDatasets.maxUnitsPerDay) * 100
                          )
                        );

                        return (
                          <div
                            key={row.product.id}
                            className={`border rounded-xl p-2.5 space-y-1.5 ${
                              darkMode ? "bg-[#1A1D24] border-[#2C313C]" : "bg-white border-[#E8E1D5]"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-bold truncate" title={row.product.name}>
                                {row.product.sku ? `[${row.product.sku}] ` : ""}
                                {row.product.name}
                              </span>
                              <span className="text-[11px] font-semibold text-amber-500 shrink-0">
                                {row.soldQty > 0 && row.daysPerUnit !== null
                                  ? `قطعة كل ${formatNum(row.daysPerUnit)} يوم`
                                  : "لم يُباع"}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <div
                                className={`flex-1 h-3 rounded-full overflow-hidden ${
                                  darkMode ? "bg-amber-950/60" : "bg-amber-50"
                                }`}
                              >
                                <div
                                  className="h-full bg-amber-500 rounded-full transition-all duration-300"
                                  style={{ width: `${speedPct}%` }}
                                />
                              </div>
                              <span className="w-28 text-left text-[11px] font-semibold">
                                {formatNum(row.unitsPerDay)} قطعة/يوم
                              </span>
                            </div>

                            <div className={`flex items-center justify-between text-[11px] ${mutedText}`}>
                              <span>الرصيد المتبقي: {row.product.stock_qty}</span>
                              <span>
                                {row.product.stock_qty === 0
                                  ? "نفد من المخزون"
                                  : row.stockTurnoverDays !== null
                                  ? `الرصيد يدور في ~${Math.max(1, Math.round(row.stockTurnoverDays))} يوم`
                                  : "—"}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className={`border rounded-2xl p-5 shadow-sm overflow-x-auto space-y-4 ${cardBg}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">
                    تفاصيل مبيعات وأرباح وسرعة دوران كل منتج
                  </h2>
                  <p className={`text-xs mt-0.5 ${mutedText}`}>
                    يوضح كل منتج اتباع بفلوس قد إيه، عمل ربح قد إيه، اتباع في فترة قد إيه، وسرعة دوران رصيده
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPerfSortBy("profit_desc")}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                      perfSortBy === "profit_desc" ? navBtnActive : navBtnInactive
                    }`}
                  >
                    الأكثر ربحاً (من الأعلى للأقل)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPerfSortBy("turnover_fast")}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                      perfSortBy === "turnover_fast" ? navBtnActive : navBtnInactive
                    }`}
                  >
                    الأسرع دوراناً
                  </button>
                  <button
                    type="button"
                    onClick={() => setPerfSortBy("revenue_desc")}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                      perfSortBy === "revenue_desc" ? navBtnActive : navBtnInactive
                    }`}
                  >
                    الأعلى مبيعاً (بالفلوس)
                  </button>
                  <button
                    type="button"
                    onClick={() => setOnlySoldProducts((prev) => !prev)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                      onlySoldProducts
                        ? "bg-emerald-700 text-white border-emerald-700"
                        : navBtnInactive
                    }`}
                  >
                    {onlySoldProducts ? "المباعة فقط ✓" : "إظهار المباعة فقط"}
                  </button>
                </div>
              </div>

              <table className="w-full text-sm text-right border-collapse">
                <thead>
                  <tr className={`border-b ${darkMode ? "border-[#2C313C]" : "border-[#E8E1D5]"} ${mutedText}`}>
                    <th className="py-2.5 px-2">#</th>
                    <th className="py-2.5 px-2">المنتج</th>
                    <th className="py-2.5 px-2">الكمية المباعة</th>
                    <th className="py-2.5 px-2">إجمالي المبيعات (فلوس)</th>
                    <th className="py-2.5 px-2">صافي الربح المحقق</th>
                    <th className="py-2.5 px-2">باع في فترة قد إيه</th>
                    <th className="py-2.5 px-2">سرعة الدوران (معدل السحب)</th>
                    <th className="py-2.5 px-2">الرصيد الحالي</th>
                    <th className="py-2.5 px-2">الرصيد يدور/يخلص في</th>
                  </tr>
                </thead>
                <tbody>
                  {productPerformanceRows.map((row, idx) => {
                    const p = row.product;
                    return (
                      <tr key={p.id} className={`border-b ${rowDivider} ${rowHover}`}>
                        <td className={`py-2.5 px-2 text-xs ${mutedText}`}>{idx + 1}</td>
                        <td className="py-2.5 px-2">
                          <div className="font-semibold">{p.name}</div>
                          <div className={`text-[11px] ${mutedText}`}>{p.sku || "-"}</div>
                        </td>
                        <td className="py-2.5 px-2 font-bold">
                          {row.soldQty > 0 ? `${row.soldQty} قطعة` : "0"}
                        </td>
                        <td className="py-2.5 px-2 font-semibold">
                          {formatNum(row.totalRevenue)} ج.م
                        </td>
                        <td
                          className={`py-2.5 px-2 font-bold ${
                            row.realizedProfit > 0
                              ? "text-emerald-500"
                              : row.realizedProfit < 0
                              ? "text-red-500"
                              : mutedText
                          }`}
                        >
                          {formatNum(row.realizedProfit)} ج.م
                        </td>
                        <td className="py-2.5 px-2 text-xs">
                          {row.soldQty > 0 ? (
                            <div>
                              <span className="font-semibold">
                                خلال {row.activeSpanDays} يوم
                              </span>
                              {row.firstSaleAt && row.lastSaleAt && (
                                <div className={`text-[11px] ${mutedText}`}>
                                  {new Date(row.firstSaleAt).toLocaleDateString("ar-EG")} →{" "}
                                  {new Date(row.lastSaleAt).toLocaleDateString("ar-EG")}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className={mutedText}>لم يُباع بعد</span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-xs">
                          {row.soldQty > 0 && row.daysPerUnit !== null ? (
                            <div>
                              <span className="inline-block px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-semibold">
                                قطعة كل {formatNum(row.daysPerUnit)} يوم
                              </span>
                              <div className={`text-[11px] mt-0.5 ${mutedText}`}>
                                ({formatNum(row.unitsPerDay)} قطعة/يوم)
                              </div>
                            </div>
                          ) : (
                            <span className={mutedText}>—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 font-semibold">{p.stock_qty}</td>
                        <td className="py-2.5 px-2 text-xs">
                          {p.stock_qty === 0 ? (
                            <span className="inline-block px-2 py-0.5 rounded-full bg-red-100 text-red-800 font-semibold">
                              نفد من المخزون
                            </span>
                          ) : row.stockTurnoverDays !== null ? (
                            <span className="inline-block px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-semibold">
                              حوالي {Math.max(1, Math.round(row.stockTurnoverDays))} يوم
                            </span>
                          ) : (
                            <span className={mutedText}>يُحدد بعد أول بيعة</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className={`border rounded-2xl p-5 shadow-sm overflow-x-auto ${cardBg}`}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h2 className="text-lg font-bold">
                  الفواتير في الفترة المحددة ({filteredPeriodOrders.length})
                </h2>
                <span className={`text-xs ${mutedText}`}>
                  اضغط على أي فاتورة لعرض المنتجات المباعة داخلها وتفاصيل التراجع إن وجد
                </span>
              </div>

              {filteredPeriodOrders.length === 0 ? (
                <div className={`border border-dashed rounded-xl p-8 text-center text-sm ${subtleCardBg} ${mutedText}`}>
                  لا توجد فواتير مسجلة في الفترة الزمنية المختارة.
                </div>
              ) : (
                <table className="w-full text-sm text-right border-collapse">
                  <thead>
                    <tr className={`border-b ${darkMode ? "border-[#2C313C]" : "border-[#E8E1D5]"} ${mutedText}`}>
                      <th className="py-2.5 px-2">رقم الفاتورة</th>
                      <th className="py-2.5 px-2">القناة / الدفع</th>
                      <th className="py-2.5 px-2">الإجمالي</th>
                      <th className="py-2.5 px-2">التكلفة</th>
                      <th className="py-2.5 px-2">صافي الربح</th>
                      <th className="py-2.5 px-2">الحالة</th>
                      <th className="py-2.5 px-2">التاريخ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPeriodOrders.map((o) => {
                      const isReturned = lowerStatus(o.status) === "returned";
                      const isSelected = selectedOrder?.id === o.id;
                      return (
                        <tr
                          key={o.id}
                          onClick={() => handleOpenOrderDetails(o)}
                          className={`border-b cursor-pointer transition ${rowDivider} ${
                            isSelected
                              ? darkMode
                                ? "bg-[#2A303C]"
                                : "bg-[#EFE9DF]/70"
                              : rowHover
                          }`}
                        >
                          <td className="py-2.5 px-2 font-mono text-xs font-semibold underline">
                            {o.order_number}
                          </td>
                          <td className="py-2.5 px-2">
                            {o.channel} • {o.payment_method}
                          </td>
                          <td className="py-2.5 px-2 font-semibold">{formatNum(o.total_amount)}</td>
                          <td className="py-2.5 px-2">{formatNum(o.total_cost)}</td>
                          <td className="py-2.5 px-2 font-bold text-emerald-500">
                            {formatNum(o.net_profit)}
                          </td>
                          <td className="py-2.5 px-2">
                            {isReturned ? (
                              <span className="inline-block text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-800 font-semibold">
                                مرتجع
                              </span>
                            ) : (
                              <span className="inline-block text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
                                مكتمل
                              </span>
                            )}
                          </td>
                          <td className={`py-2.5 px-2 text-xs ${mutedText}`}>
                            {new Date(o.created_at).toLocaleString("ar-EG")}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

            <div className={`border rounded-2xl p-5 shadow-sm overflow-x-auto ${cardBg}`}>
              <h2 className="text-lg font-bold mb-3">شيت الأرباح لكل منتج (المخزون الحالي)</h2>
              <table className="w-full text-sm text-right border-collapse">
                <thead>
                  <tr className={`border-b ${darkMode ? "border-[#2C313C]" : "border-[#E8E1D5]"} ${mutedText}`}>
                    <th className="py-2.5 px-2">المنتج</th>
                    <th className="py-2.5 px-2">تكلفة الوحدة</th>
                    <th className="py-2.5 px-2">سعر البيع</th>
                    <th className="py-2.5 px-2">ربح الوحدة</th>
                    <th className="py-2.5 px-2">هامش الربح %</th>
                    <th className="py-2.5 px-2">الرصيد</th>
                    <th className="py-2.5 px-2">ربح المخزون المتوقع</th>
                  </tr>
                </thead>
                <tbody>
                  {products
                    .filter((p) => p.is_active)
                    .map((p) => {
                      const unitCost = getUnitTotalCost(p);
                      const unitProfit = getUnitProfit(p);
                      const marginPct =
                        p.selling_price > 0 ? (unitProfit / p.selling_price) * 100 : 0;
                      const stockProfit = unitProfit * Number(p.stock_qty || 0);
                      return (
                        <tr key={p.id} className={`border-b ${rowDivider}`}>
                          <td className="py-2.5 px-2 font-semibold">{p.name}</td>
                          <td className="py-2.5 px-2">{formatNum(unitCost)}</td>
                          <td className="py-2.5 px-2">{formatNum(p.selling_price)}</td>
                          <td
                            className={`py-2.5 px-2 font-semibold ${
                              unitProfit >= 0 ? "text-emerald-500" : "text-red-500"
                            }`}
                          >
                            {formatNum(unitProfit)}
                          </td>
                          <td className="py-2.5 px-2">{formatNum(marginPct)}%</td>
                          <td className="py-2.5 px-2">{p.stock_qty}</td>
                          <td
                            className={`py-2.5 px-2 font-bold ${
                              stockProfit >= 0 ? "text-emerald-500" : "text-red-500"
                            }`}
                          >
                            {formatNum(stockProfit)}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {selectedOrder && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className={`border rounded-2xl max-w-2xl w-full p-6 shadow-xl space-y-4 ${cardBg}`}>
              <div className={`flex items-start justify-between gap-4 border-b pb-3 ${darkMode ? "border-[#2C313C]" : "border-[#E8E1D5]"}`}>
                <div>
                  <h3 className="text-lg font-bold">
                    تفاصيل الفاتورة: <span className="font-mono">{selectedOrder.order_number}</span>
                  </h3>
                  <p className={`text-xs mt-1 ${mutedText}`}>
                    التاريخ: {new Date(selectedOrder.created_at).toLocaleString("ar-EG")} • القناة:{" "}
                    {selectedOrder.channel} • الدفع: {selectedOrder.payment_method}
                  </p>
                  {selectedOrder.customer_name || selectedOrder.customer_phone ? (
                    <p className={`text-xs mt-0.5 ${mutedText}`}>
                      العميل: {selectedOrder.customer_name || "-"} • الهاتف:{" "}
                      {selectedOrder.customer_phone || "-"}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className={`px-3 py-1 rounded-lg border text-xs font-semibold ${navBtnInactive}`}
                >
                  إغلاق
                </button>
              </div>

              {lowerStatus(selectedOrder.status) === "returned" && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900 space-y-1">
                  <div className="font-bold">تم التراجع عن هذه الفاتورة وإرجاع المخزون</div>
                  <div>سبب التراجع: {selectedOrder.return_reason || "غير مذكور"}</div>
                  {selectedOrder.returned_at && (
                    <div>
                      وقت التراجع: {new Date(selectedOrder.returned_at).toLocaleString("ar-EG")}
                    </div>
                  )}
                </div>
              )}

              {loadingItems ? (
                <div className={`py-6 text-center text-sm ${mutedText}`}>
                  جاري تحميل المنتجات المباعة...
                </div>
              ) : orderItems.length === 0 ? (
                <div className={`py-6 text-center text-sm ${mutedText}`}>
                  لا توجد عناصر مسجلة لهذه الفاتورة.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-right border-collapse">
                    <thead>
                      <tr className={`border-b ${darkMode ? "border-[#2C313C]" : "border-[#E8E1D5]"} ${mutedText}`}>
                        <th className="py-2 px-2">الكود</th>
                        <th className="py-2 px-2">المنتج</th>
                        <th className="py-2 px-2">الكمية</th>
                        <th className="py-2 px-2">سعر الوحدة</th>
                        <th className="py-2 px-2">الإجمالي</th>
                        <th className="py-2 px-2">ربح السطر</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orderItems.map((it) => (
                        <tr key={it.id} className={`border-b ${rowDivider}`}>
                          <td className={`py-2 px-2 text-xs ${mutedText}`}>
                            {it.product_sku || "-"}
                          </td>
                          <td className="py-2 px-2 font-semibold">{it.product_name}</td>
                          <td className="py-2 px-2">{it.quantity}</td>
                          <td className="py-2 px-2">{formatNum(it.unit_price)}</td>
                          <td className="py-2 px-2 font-semibold">{formatNum(it.line_total)}</td>
                          <td className="py-2 px-2 font-semibold text-emerald-500">
                            {formatNum(it.line_profit)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className={`flex flex-wrap items-center justify-between gap-3 pt-2 border-t text-sm ${darkMode ? "border-[#2C313C]" : "border-[#E8E1D5]"}`}>
                <div>
                  الإجمالي النهائي: <strong>{formatNum(selectedOrder.total_amount)}</strong>
                </div>
                <div className="text-emerald-500">
                  صافي الربح: <strong>{formatNum(selectedOrder.net_profit)}</strong>
                </div>
              </div>
            </div>
          </div>
        )}

        {returningOrder && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <form
              onSubmit={handleConfirmReturn}
              className={`border rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4 ${cardBg}`}
            >
              <div>
                <h3 className="text-lg font-bold">تراجع عن البيعة</h3>
                <p className={`text-xs mt-1 ${mutedText}`}>
                  الفاتورة: <span className="font-mono">{returningOrder.order_number}</span> •
                  الإجمالي: <strong>{formatNum(returningOrder.total_amount)}</strong>
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-2">
                  اختر سبب التراجع (إجباري) *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {RETURN_REASONS.map((reasonOpt) => {
                    const active = selectedReasonOption === reasonOpt;
                    return (
                      <button
                        key={reasonOpt}
                        type="button"
                        onClick={() => setSelectedReasonOption(reasonOpt)}
                        className={`text-right px-3 py-2 rounded-xl border text-xs font-semibold transition ${
                          active ? navBtnActive : navBtnInactive
                        }`}
                      >
                        {reasonOpt}
                      </button>
                    );
                  })}
                </div>
              </div>

              {selectedReasonOption === "سبب آخر" && (
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    اكتب السبب (إجباري) *
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={customReasonText}
                    onChange={(e) => setCustomReasonText(e.target.value)}
                    placeholder="اكتب سبب التراجع..."
                    className={`w-full p-3 rounded-xl border text-sm focus:outline-none ${inputStyle}`}
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setReturningOrder(null);
                    setCustomReasonText("");
                  }}
                  className={`px-4 py-2 rounded-xl border text-xs font-semibold ${navBtnInactive}`}
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={submittingReturn}
                  className="px-4 py-2 rounded-xl bg-red-700 text-white text-xs font-bold hover:opacity-95 disabled:opacity-50"
                >
                  {submittingReturn ? "جاري التراجع..." : "تأكيد التراجع وإرجاع المخزون"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </main>
  );
}

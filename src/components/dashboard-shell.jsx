"use client";
import { useCallback, useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  Bell,
  Boxes,
  ChevronDown,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PanelLeft,
  Search,
  Settings,
  ShoppingCart,
  Store,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ChartContainer, ChartTooltipContent } from "@/components/ui/chart";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PosView } from "@/components/pos-view";
import { InventoryView } from "@/components/inventory-view";
import { MovementsView } from "../components/audit-views";
import { SettingsView } from "../components/setting-view";
import { CustomersView } from "@/components/customers-view";
import { ProductsView } from "@/components/products-view";
import { PwaRegistrar } from "../components/pwa-registrar";
import { SidebarPlanCard } from "@/components/sidebar-plan-card";

const SIDEBAR_EXPANDED_WIDTH = "w-56";
const SIDEBAR_COLLAPSED_WIDTH = "w-20";
const CONTENT_EXPANDED_PL = "md:pl-56";
const CONTENT_COLLAPSED_PL = "md:pl-20";

const API_BASE = (
  (typeof import.meta !== "undefined" &&
    import.meta.env &&
    import.meta.env.VITE_API_URL) ||
  (typeof process !== "undefined" &&
    process.env &&
    process.env.NEXT_PUBLIC_API_URL) ||
  "http://localhost:8000/api"
).replace(/\/+$/, "");

const moneyUsd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const navItems = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Ventas", icon: ShoppingCart },
  { label: "Inventario", icon: Boxes },
  { label: "Productos", icon: Package },
  { label: "Clientes", icon: Users },
  { label: "Auditoría", icon: FileText },
  { label: "Configuración", icon: Settings },
];

const chartConfig = {
  sales: { label: "Ventas (USD)", color: "var(--chart-1)" },
};

function formatCurrentDate(date = new Date()) {
  return new Intl.DateTimeFormat("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  })
    .format(date)
    .toUpperCase();
}

export function DashboardShell({ initialActive = "Dashboard" }) {
  const [active, setActive] = useState(initialActive);
  const [collapsed, setCollapsed] = useState(false);
  const [branchOpen, setBranchOpen] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState("Sucursal Centro");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggedOut, setLoggedOut] = useState(false);
  const [currentDate, setCurrentDate] = useState(() => formatCurrentDate());
  const [alertsCount, setAlertsCount] = useState(0);
  const [depletedNotifications, setDepletedNotifications] = useState([]);
  const [floatingToast, setFloatingToast] = useState(null);

  useEffect(() => {
    const syncDate = () => {
      setCurrentDate((prev) => {
        const next = formatCurrentDate();
        return prev === next ? prev : next;
      });
    };

    syncDate();
    const interval = setInterval(syncDate, 60_000);
    window.addEventListener("focus", syncDate);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", syncDate);
    };
  }, []);

  useEffect(() => {
    const handleProductDepleted = (event) => {
      const detail = event?.detail || {};
      const products = Array.isArray(detail.products) ? detail.products : [];
      if (products.length === 0) return;

      const timestamp = new Date().toLocaleTimeString("es-CO", {
        hour: "2-digit",
        minute: "2-digit",
      });

      const newItems = products.map((prod, idx) => ({
        id: `${prod.id || prod.sku || "prod"}-${Date.now()}-${idx}`,
        name: prod.name || "Producto sin nombre",
        sku: prod.sku || "",
        time: timestamp,
      }));

      setDepletedNotifications((prev) => [...newItems, ...prev].slice(0, 10));
      setAlertsCount((prev) => prev + newItems.length);

      const message =
        newItems.length === 1
          ? `Se agotó "${newItems[0].name}"${newItems[0].sku ? ` (${newItems[0].sku})` : ""}.`
          : `Se agotaron ${newItems.length} productos: ${newItems.map((p) => p.name).join(", ")}.`;

      setFloatingToast({
        id: Date.now(),
        title: "Producto agotado",
        message,
      });
    };

    window.addEventListener("smartpos:product-depleted", handleProductDepleted);
    return () =>
      window.removeEventListener(
        "smartpos:product-depleted",
        handleProductDepleted,
      );
  }, []);

  useEffect(() => {
    if (!floatingToast) return;
    const timer = setTimeout(() => {
      setFloatingToast(null);
    }, 5000);
    return () => clearTimeout(timer);
  }, [floatingToast]);

  const totalNotifications = alertsCount + depletedNotifications.length;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <PwaRegistrar />
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-border bg-sidebar transition-all duration-200 ${collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_EXPANDED_WIDTH} ${mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}
      >
        <div
          className={`flex h-20 items-center border-b border-border ${
            collapsed ? "justify-center px-2" : "justify-between gap-2 px-4"
          }`}
        >
          {!collapsed && (
            <div className="flex min-w-0 items-center gap-2.5 overflow-hidden">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Store className="size-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold tracking-tight">
                  Smart POS
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  Control operativo
                </p>
              </div>
            </div>
          )}

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              aria-label={collapsed ? "Expandir menú" : "Contraer menú"}
              title={collapsed ? "Expandir menú" : "Contraer menú"}
              onClick={() => setCollapsed((prev) => !prev)}
              className="hidden size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground md:flex"
            >
              <PanelLeft className="size-4" />
            </button>
            <button
              type="button"
              aria-label="Cerrar menú"
              className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground md:hidden"
              onClick={() => setMobileOpen(false)}
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        <nav className="p-3" aria-label="Navegación principal">
          <p
            className={`${collapsed ? "sr-only" : ""} mb-3 px-3 pt-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground`}
          >
            Operación
          </p>
          {navItems.map(({ label, icon: Icon }) => (
            <button
              key={label}
              onClick={() => {
                setActive(label);
                setMobileOpen(false);
              }}
              className={`mb-1 flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors ${active === label ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"} ${collapsed ? "justify-center" : ""}`}
              aria-current={active === label ? "page" : undefined}
              title={collapsed ? label : undefined}
            >
              <Icon className="size-5 shrink-0" />
              {!collapsed && label}
            </button>
          ))}
        </nav>

        <SidebarPlanCard
          collapsed={collapsed}
          planName="Plan Pro"
          planBadge="14 días prueba"
          usageLabel={`${selectedBranch} · Activo`}
          onUpgradeClick={() => {
            setActive("Configuración");
            setMobileOpen(false);
          }}
        />

        <div className="border-t border-border p-3">
          <button
            onClick={() => setLoggedOut(true)}
            className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm text-red-600 hover:bg-accent hover:text-red-700 ${collapsed ? "justify-center" : ""}`}
            title={collapsed ? "Cerrar sesión" : undefined}
          >
            <LogOut className="size-4 shrink-0 truncate" />
            {!collapsed && "Cerrar sesión"}
          </button>
        </div>
      </aside>

      <div
        className={`transition-all duration-200 ${collapsed ? CONTENT_COLLAPSED_PL : CONTENT_EXPANDED_PL}`}
      >
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between gap-4 border-b border-border bg-background/95 px-4 backdrop-blur md:px-8">
          <div className="flex shrink-0 items-center gap-3">
            <button
              aria-label="Abrir menú"
              className="md:hidden"
              onClick={() => setMobileOpen(true)}
            >
              <Menu />
            </button>
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
              {currentDate}
            </p>
          </div>

          <div className="hidden flex-1 justify-center sm:flex">
            <div className="relative w-full max-w-md">
              <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
              <input
                aria-label="Buscar"
                placeholder="Buscar en Smart POS"
                className="h-9 w-full rounded-md border border-input bg-muted/30 pl-9 pr-12 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
              />
              <kbd className="absolute right-2 top-1.5 rounded border border-border bg-background px-1.5 py-1 text-[10px] text-muted-foreground">
                ⌘ K
              </kbd>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div className="relative">
              <button
                aria-label="Seleccionar sucursal"
                aria-expanded={branchOpen}
                onClick={() => setBranchOpen(!branchOpen)}
                className="hidden items-center gap-2 rounded-md border border-border px-3 py-2 text-sm hover:bg-accent sm:flex"
              >
                <span className="size-2 rounded-full bg-chart-2" />
                {selectedBranch}
                <ChevronDown />
              </button>
              {branchOpen && (
                <div className="absolute right-0 top-11 w-48 rounded-md border border-border bg-popover p-1 text-sm shadow-lg">
                  {["Sucursal Centro", "Sucursal Norte"].map((branch) => (
                    <button
                      key={branch}
                      type="button"
                      onClick={() => {
                        setSelectedBranch(branch);
                        setBranchOpen(false);
                      }}
                      className={`w-full rounded px-3 py-2 text-left hover:bg-accent ${
                        selectedBranch === branch
                          ? "font-medium"
                          : "text-muted-foreground"
                      }`}
                    >
                      {branch}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="relative">
              <button
                aria-label="Notificaciones"
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className="relative rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <Bell />
                {totalNotifications > 0 && (
                  <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-destructive" />
                )}
              </button>
              {notificationsOpen && (
                <div className="absolute right-0 top-11 z-50 w-80 rounded-md border border-border bg-popover p-4 shadow-lg">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold">Notificaciones</p>
                    {depletedNotifications.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setDepletedNotifications([])}
                        className="text-[11px] text-muted-foreground underline underline-offset-2 hover:text-foreground"
                      >
                        Limpiar agotados
                      </button>
                    )}
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {alertsCount > 0
                      ? `Tienes ${alertsCount} ${alertsCount === 1 ? "producto con alerta de stock" : "productos con alertas de stock"}.`
                      : "Sin alertas de inventario por el momento."}
                  </p>

                  {depletedNotifications.length > 0 && (
                    <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-destructive">
                        Productos agotados recientemente
                      </p>
                      <div className="max-h-48 space-y-2 overflow-y-auto">
                        {depletedNotifications.map((item) => (
                          <div
                            key={item.id}
                            className="rounded-md border border-destructive/30 bg-destructive/10 px-2.5 py-2 text-xs"
                          >
                            <p className="font-medium text-foreground">
                              {item.name}
                            </p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              {item.sku ? `SKU ${item.sku} · ` : ""}
                              Agotado a las {item.time}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="ml-2 flex size-9 items-center justify-center rounded-full bg-muted text-xs font-semibold">
              JR
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1400px] p-4 md:p-8">
          {active === "Dashboard" ? (
            <DashboardContent
              onNavigate={setActive}
              onAlertsChange={setAlertsCount}
            />
          ) : active === "Ventas" ? (
            <PosView />
          ) : active === "Inventario" ? (
            <InventoryView />
          ) : active === "Clientes" ? (
            <CustomersView />
          ) : active === "Productos" ? (
            <ProductsView />
          ) : active === "Auditoría" ? (
            <MovementsView onNavigate={setActive} />
          ) : active === "Configuración" ? (
            <SettingsView />
          ) : (
            <Card className="border-dashed">
              <CardContent className="p-12 text-center">
                <p className="font-medium">Módulo de {active}</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Este espacio está listo para gestionar tu operación.
                </p>
              </CardContent>
            </Card>
          )}
        </main>
      </div>

      {floatingToast && (
        <div
          role="alert"
          className="fixed bottom-5 right-5 z-50 flex max-w-sm items-start gap-3 rounded-lg border border-destructive/50 bg-popover p-4 text-popover-foreground shadow-xl"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
          <div className="min-w-0 flex-1 text-xs">
            <p className="font-semibold text-destructive">
              {floatingToast.title}
            </p>
            <p className="mt-1 text-foreground">{floatingToast.message}</p>
          </div>
          <button
            type="button"
            aria-label="Cerrar notificación"
            onClick={() => setFloatingToast(null)}
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      {loggedOut && (
        <div
          role="status"
          className="fixed bottom-5 right-5 rounded-md border border-border bg-popover px-4 py-3 text-sm shadow-lg"
        >
          Sesión cerrada correctamente.
        </div>
      )}
    </div>
  );
}

function DashboardContent({ onNavigate, onAlertsChange }) {
  const [daysRange, setDaysRange] = useState("7");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState({
    kpis: {
      ventas_hoy: 0,
      tickets_hoy: 0,
      ventas_acumuladas: 0,
      utilidad_estimada: 0,
      margen_porcentaje: 0,
      utilidad_es_de_hoy: false,
      productos_total: 0,
      productos_activos: 0,
      alertas_stock: 0,
      agotados: 0,
      stock_bajo: 0,
    },
    dias_serie: 7,
    ventas_diarias: [],
    predicciones: [],
    transacciones_recientes: [],
  });

  const loadSummary = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await fetch(`${API_BASE}/analitica/resumen/?dias=${daysRange}`);
      if (!res.ok) {
        throw new Error(`Error al cargar analítica (HTTP ${res.status}).`);
      }
      const data = await res.json();
      setSummary(data);
      if (typeof onAlertsChange === "function") {
        onAlertsChange(Number(data?.kpis?.alertas_stock || 0));
      }
    } catch (err) {
      setError(
        err.message || "No se pudieron cargar los indicadores del dashboard.",
      );
    } finally {
      setLoading(false);
    }
  }, [daysRange, onAlertsChange]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const kpis = summary.kpis || {};
  const salesSeries = Array.isArray(summary.ventas_diarias)
    ? summary.ventas_diarias
    : [];
  const predictionsList = Array.isArray(summary.predicciones)
    ? summary.predicciones
    : [];
  const recentTransactions = Array.isArray(summary.transacciones_recientes)
    ? summary.transacciones_recientes
    : [];

  const utilidadDetail = kpis.utilidad_es_de_hoy
    ? `${Number(kpis.margen_porcentaje || 0).toFixed(1)}% margen hoy`
    : `${Number(kpis.margen_porcentaje || 0).toFixed(1)}% margen acumulado`;

  const stockDetail =
    Number(kpis.alertas_stock || 0) > 0
      ? `${Number(kpis.agotados || 0)} agotados · ${Number(kpis.stock_bajo || 0)} stock bajo`
      : "Inventario dentro de rangos";

  return (
    <div className="flex flex-col gap-6">
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      <section
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        aria-label="Indicadores clave"
      >
        <Kpi
          title="Ventas del Día"
          value={loading ? "—" : moneyUsd.format(Number(kpis.ventas_hoy || 0))}
          detail={
            loading
              ? "Consultando ventas..."
              : `${Number(kpis.tickets_hoy || 0)} ${Number(kpis.tickets_hoy || 0) === 1 ? "ticket hoy" : "tickets hoy"} · Acum.: ${moneyUsd.format(Number(kpis.ventas_acumuladas || 0))}`
          }
          icon={ShoppingCart}
        />
        <Kpi
          title="Utilidad Estimada"
          value={
            loading
              ? "—"
              : moneyUsd.format(Number(kpis.utilidad_estimada || 0))
          }
          detail={loading ? "Calculando margen..." : utilidadDetail}
          icon={TrendingUp}
        />
        <Kpi
          title="Productos en Catálogo"
          value={loading ? "—" : String(Number(kpis.productos_total || 0))}
          detail={
            loading
              ? "Consultando catálogo..."
              : `${Number(kpis.productos_activos || 0)} activos en catálogo`
          }
          icon={Package}
        />
        <Kpi
          title="Alertas de Stock"
          value={loading ? "—" : String(Number(kpis.alertas_stock || 0))}
          detail={loading ? "Verificando inventario..." : stockDetail}
          icon={AlertTriangle}
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.45fr_1fr]">
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle>Ventas diarias (USD)</CardTitle>
              <CardDescription>
                Tendencia de los últimos {daysRange} días
              </CardDescription>
            </div>
            <Select value={daysRange} onValueChange={setDaysRange}>
              <SelectTrigger className="w-32" aria-label="Rango de días">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Últimos 7 días</SelectItem>
                <SelectItem value="14">Últimos 14 días</SelectItem>
                <SelectItem value="30">Últimos 30 días</SelectItem>
              </SelectContent>
            </Select>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="h-[260px] w-full">
              <AreaChart
                data={salesSeries}
                margin={{ left: -12, right: 8, top: 12 }}
              >
                <CartesianGrid
                  vertical={false}
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="day"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={10}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) =>
                    value >= 1000
                      ? `$${(value / 1000).toFixed(1).replace(/\.0$/, "")}k`
                      : `$${value}`
                  }
                />
                <Tooltip
                  cursor={false}
                  content={
                    <ChartTooltipContent
                      indicator="line"
                      formatter={(value) => moneyUsd.format(Number(value || 0))}
                    />
                  }
                />
                <Area
                  dataKey="sales"
                  type="monotone"
                  fill="var(--color-sales)"
                  fillOpacity={0.16}
                  stroke="var(--color-sales)"
                  strokeWidth={2}
                  dot={{ fill: "var(--color-sales)", r: 3 }}
                />
              </AreaChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Predicción de Agotamiento</CardTitle>
            <CardDescription>
              Registros de rotación · próximos días estimados
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {loading ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Cargando predicciones...
              </p>
            ) : predictionsList.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No hay registros en predicciones de agotamiento todavía.
              </p>
            ) : (
              predictionsList.map((item, index) => (
                <div
                  key={item.id || item.name}
                  className="flex items-center justify-between gap-3 border-b border-border pb-4 last:border-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{item.name}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {item.stock} unidades · velocidad{" "}
                        {String(item.velocity || "").toLowerCase()}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold">{item.days} días</p>
                    <p className="text-[10px] text-muted-foreground">
                      estimado
                    </p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Transacciones recientes</CardTitle>
            <CardDescription>
              Últimas ventas procesadas en el punto de venta
            </CardDescription>
          </div>
          <button
            type="button"
            onClick={() => onNavigate && onNavigate("Auditoría")}
            className="text-xs font-medium underline underline-offset-4 hover:text-primary"
          >
            Ver todas
          </button>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ticket</TableHead>
                <TableHead>Hora</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Responsable</TableHead>
                <TableHead>Método de pago</TableHead>
                <TableHead className="text-right">Total (USD)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-8 text-center text-sm text-muted-foreground"
                  >
                    Cargando transacciones recientes...
                  </TableCell>
                </TableRow>
              ) : recentTransactions.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-8 text-center text-sm text-muted-foreground"
                  >
                    No hay ventas registradas todavía.
                  </TableCell>
                </TableRow>
              ) : (
                recentTransactions.map((tx) => (
                  <TableRow key={tx.id}>
                    <TableCell className="font-mono text-xs">
                      #{tx.ticket}
                    </TableCell>
                    <TableCell className="text-xs">{tx.hora}</TableCell>
                    <TableCell>{tx.cliente}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {tx.responsable}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{tx.metodo_pago}</Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono font-semibold">
                      {moneyUsd.format(Number(tx.total || 0))}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function Kpi({ title, value, detail, icon: Icon }) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <p className="text-sm text-muted-foreground">{title}</p>
          <Icon className="size-4 text-muted-foreground" />
        </div>
        <p className="mt-5 font-mono text-2xl font-semibold tracking-tight">
          {value}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
      </CardContent>
    </Card>
  );
}
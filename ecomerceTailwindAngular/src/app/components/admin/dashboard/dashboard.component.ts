import {
  Component,
  OnInit,
  ViewChild,
  ElementRef,
  AfterViewInit,
  OnDestroy,
  ChangeDetectorRef
} from '@angular/core';
import { Chart, registerables } from 'chart.js';
import { CategoryService } from '../../../services/category.service';
import { ProductService } from '../../../services/product.service';
import { OrderService } from '../../../services/order.service';
import { UserService } from '../../../services/user.service';
import { forkJoin } from 'rxjs';

Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('salesChart') salesChartRef!: ElementRef;
  @ViewChild('expensesChart') expensesChartRef!: ElementRef;
  @ViewChild('profitsChart') profitsChartRef!: ElementRef;
  @ViewChild('monthlyChart') monthlyChartRef!: ElementRef;
  @ViewChild('departmentChart') departmentChartRef!: ElementRef; // Réutilisé pour le Top 5

  // Statistiques principales
  totalRevenue = 0;
  pendingOrders = 0;
  totalOrders = 0;

  salesData = { value: '0 TND', label: 'Ventes Totales', chartData: [] as number[] };
  expensesData = { value: '0', label: 'Commandes en Attente', chartData: [] as number[] };
  profitsData = { value: '0 TND', label: 'Revenu Moyen', chartData: [] as number[] };

  orders: any[] = [];
  users: any[] = [];
  products: any[] = [];
  categories: any[] = [];

  // Charts
  salesChart: any;
  expensesChart: any;
  profitsChart: any;
  monthlyChart: any;
  departmentChart: any; // Maintenant = Top 5 Best-Sellers

  isLoading = true;

  // Données graphiques mensuelles
  monthlyOrdersData: number[] = Array(12).fill(0);
  monthlySalesData: number[] = Array(12).fill(0);

  // NOUVEAU : Top 5 produits les plus vendus (en CA)
  topProducts: { name: string; revenue: number; quantity: number }[] = [];

  // Autres stats
  totalCustomers = 0;
  totalProducts = 0;
  growthRate = 0;
  completedOrders = 0;
  cancelledOrders = 0;
  lowStockProducts = 0;
  outOfStockProducts = 0;

  constructor(
    private categoryService: CategoryService,
    private productService: ProductService,
    private orderService: OrderService,
    private userService: UserService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    const tooltipContainer = document.createElement('div');
    tooltipContainer.id = 'tooltip';
    tooltipContainer.className = 'absolute z-50 hidden';
    document.body.appendChild(tooltipContainer);
  }

  ngAfterViewInit(): void {
    this.loadAllData();
  }

  ngOnDestroy(): void {
    this.destroyAllCharts();
    const tooltip = document.getElementById('tooltip');
    if (tooltip) tooltip.remove();
  }

  private destroyAllCharts(): void {
    [this.salesChart, this.expensesChart, this.profitsChart, this.monthlyChart, this.departmentChart]
      .forEach(chart => chart?.destroy());
  }

  loadAllData(): void {
    this.isLoading = true;
    forkJoin({
      orders: this.orderService.getAllOrders(),
      users: this.userService.getUsers(),
      products: this.productService.getProducts(),
      categories: this.categoryService.getCategories()
    }).subscribe({
      next: (results) => {
        this.orders = results.orders.data || [];
        this.users = results.users.data || [];
        this.products = results.products.data || [];
        this.categories = results.categories.data || [];

        this.calculateStatistics();
        this.prepareChartData();

        this.isLoading = false;
        this.cdr.detectChanges();

        setTimeout(() => {
          this.initAllCharts();
        }, 0);
      },
      error: (err) => {
        console.error('Erreur chargement dashboard:', err);
        this.isLoading = false;
      }
    });
  }

  calculateStatistics(): void {
    this.totalOrders = this.orders.length;
    this.totalCustomers = this.users.length;
    this.totalProducts = this.products.length;
    this.totalRevenue = this.orders.reduce((sum, o) => sum + (o.totalPrice || 0), 0);
    this.pendingOrders = this.orders.filter(o => o.status === 'PENDING').length;
    this.completedOrders = this.orders.filter(o => o.status === 'DELIVERED').length;
    this.cancelledOrders = this.orders.filter(o => o.status === 'CANCELLED').length;
    this.lowStockProducts = this.products.filter(p => p.stock > 0 && p.stock <= 10).length;
    this.outOfStockProducts = this.products.filter(p => p.stock === 0).length;

    // Croissance mensuelle
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    const currentMonthOrders = this.orders.filter(o => {
      const d = new Date(o.orderDate);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    }).length;

    const lastMonthDate = new Date();
    lastMonthDate.setMonth(lastMonthDate.getMonth() - 1);
    const lastMonthOrders = this.orders.filter(o => {
      const d = new Date(o.orderDate);
      return d.getMonth() === lastMonthDate.getMonth() && d.getFullYear() === lastMonthDate.getFullYear();
    }).length;

    this.growthRate = lastMonthOrders > 0
      ? Math.round(((currentMonthOrders - lastMonthOrders) / lastMonthOrders) * 100)
      : currentMonthOrders > 0 ? 100 : 0;

    // Mise à jour cartes principales
    this.salesData.value = `${this.totalRevenue.toLocaleString('fr-TN')} TND`;
    this.expensesData.value = `${this.pendingOrders}`;
    this.profitsData.value = this.totalOrders > 0
      ? `${Math.round(this.totalRevenue / this.totalOrders).toLocaleString('fr-TN')} TND`
      : '0 TND';
  }

  prepareChartData(): void {
    // Réinitialisation
    this.monthlyOrdersData = Array(12).fill(0);
    this.monthlySalesData = Array(12).fill(0);
    const productSalesMap = new Map<number, { name: string; revenue: number; quantity: number }>();

    // 1. Données mensuelles
    this.orders.forEach(order => {
      if (order.orderDate) {
        const month = new Date(order.orderDate).getMonth();
        this.monthlyOrdersData[month]++;
        this.monthlySalesData[month] += order.totalPrice || 0;
      }

      // 2. Calcul du CA par produit (pour le Top 5)
      if (order.orderItems && Array.isArray(order.orderItems)) {
        order.orderItems.forEach((item: any) => {
          const product = this.products.find(p => p.id === item.productId);
          if (product) {
            const current = productSalesMap.get(product.id) || {
              name: product.name || 'Produit inconnu',
              revenue: 0,
              quantity: 0
            };
            const itemRevenue = (item.price || 0) * (item.quantity || 1);
            productSalesMap.set(product.id, {
              name: current.name,
              revenue: current.revenue + itemRevenue,
              quantity: current.quantity + (item.quantity || 1)
            });
          }
        });
      }
    });

    // Top 5 Best-Sellers
    this.topProducts = Array.from(productSalesMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    // Mini-graphiques des cartes
    this.salesData.chartData = this.monthlySalesData.map(v => v / 1000);
    this.expensesData.chartData = this.monthlyOrdersData;
    this.profitsData.chartData = this.monthlyOrdersData.map((orders, i) =>
      orders > 0 ? (this.monthlySalesData[i] / orders) / 100 : 0
    );
  }

  initAllCharts(): void {
    this.initSalesChart();
    this.initExpensesChart();
    this.initProfitsChart();
    this.initMonthlyChart();
    this.initTopProductsChart(); // Nouveau graphique
  }

  initSalesChart(): void {
    if (!this.salesChartRef?.nativeElement) return;
    this.destroyChart(this.salesChart);
    const ctx = this.salesChartRef.nativeElement.getContext('2d');
    this.salesChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: Array(12).fill(''),
        datasets: [{
          data: this.salesData.chartData.length > 0 ? this.salesData.chartData : [30, 40, 35, 50, 45, 60, 55, 65, 75, 70, 80, 65],
          borderColor: 'rgba(255, 255, 255, 0.9)',
          backgroundColor: 'rgba(255, 255, 255, 0.2)',
          tension: 0.4,
          pointRadius: 0,
          borderWidth: 2.5,
          fill: true
        }]
      },
      options: this.getLineChartOptions()
    });
  }

  initExpensesChart(): void {
    if (!this.expensesChartRef?.nativeElement) return;
    this.destroyChart(this.expensesChart);
    const ctx = this.expensesChartRef.nativeElement.getContext('2d');
    this.expensesChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: Array(12).fill(''),
        datasets: [{
          data: this.expensesData.chartData.length > 0 ? this.expensesData.chartData : [20, 30, 25, 40, 35, 45, 40, 50, 55, 50, 60, 45],
          borderColor: 'rgba(255, 255, 255, 0.9)',
          backgroundColor: 'rgba(255, 255, 255, 0.2)',
          tension: 0.4,
          pointRadius: 0,
          borderWidth: 2.5,
          fill: true
        }]
      },
      options: this.getLineChartOptions()
    });
  }

  initProfitsChart(): void {
    if (!this.profitsChartRef?.nativeElement) return;
    this.destroyChart(this.profitsChart);
    const ctx = this.profitsChartRef.nativeElement.getContext('2d');
    this.profitsChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: Array(12).fill(''),
        datasets: [{
          data: this.profitsData.chartData.length > 0 ? this.profitsData.chartData : [10, 20, 15, 30, 25, 35, 30, 40, 45, 40, 50, 35],
          borderColor: 'rgba(255, 255, 255, 0.9)',
          backgroundColor: 'rgba(255, 255, 255, 0.2)',
          tension: 0.4,
          pointRadius: 0,
          borderWidth: 2.5,
          fill: true
        }]
      },
      options: this.getLineChartOptions()
    });
  }

  initMonthlyChart(): void {
    if (!this.monthlyChartRef?.nativeElement) return;
    this.destroyChart(this.monthlyChart);
    const ctx = this.monthlyChartRef.nativeElement.getContext('2d');
    this.monthlyChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'],
        datasets: [{
          label: 'Commandes',
          data: this.monthlyOrdersData,
          backgroundColor: 'rgba(45, 90, 61, 0.8)',
          borderColor: 'rgb(45, 90, 61)',
          borderWidth: 2,
          borderRadius: 6,
          barPercentage: 0.7,
          categoryPercentage: 0.8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { usePointStyle: true, padding: 20, font: { family: 'serif', size: 12 }, color: '#2d5a3d' } },
          tooltip: {
            mode: 'index',
            intersect: false,
            backgroundColor: 'rgba(45, 90, 61, 0.95)',
            titleColor: '#fff',
            bodyColor: '#fff',
            borderColor: '#2d5a3d',
            borderWidth: 1,
            padding: 12,
            cornerRadius: 8,
            callbacks: { label: ctx => `${ctx.dataset.label}: ${ctx.parsed.y} commande(s)` }
          }
        },
        scales: {
          y: { beginAtZero: true, grid: { color: 'rgba(200, 200, 200, 0.2)' }, ticks: { stepSize: 2, color: '#a8897a', font: { size: 11 } } },
          x: { grid: { display: false }, ticks: { color: '#2d5a3d', font: { size: 11, weight: 500 } } }
        }
      }
    });
  }

  // NOUVEAU GRAPHIQUE : Top 5 Best-Sellers
  initTopProductsChart(): void {
    if (!this.departmentChartRef?.nativeElement) return;
    this.destroyChart(this.departmentChart);

    const labels = this.topProducts.length > 0 ? this.topProducts.map(p => p.name) : ['Aucune vente'];
    const data = this.topProducts.length > 0 ? this.topProducts.map(p => p.revenue) : [0];

    const ctx = this.departmentChartRef.nativeElement.getContext('2d');
    this.departmentChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Chiffre d\'affaires (TND)',
          data,
          backgroundColor: 'rgba(45, 90, 61, 0.85)',
          borderColor: '#2d5a3d',
          borderWidth: 2,
          borderRadius: 8,
          borderSkipped: false,
        }]
      },
      options: {
        indexAxis: 'y', // Barres horizontales
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx: any) => {
                if (this.topProducts.length === 0) return '';
                const product = this.topProducts[ctx.dataIndex];
                return `${product.revenue.toLocaleString('fr-TN')} TND (${product.quantity} vendus)`;
              }
            }
          }
        },
        scales: {
          x: {
            beginAtZero: true,
            ticks: {
              callback: (value: any) => value.toLocaleString('fr-TN') + ' TND',
              color: '#2d5a3d'
            },
            grid: { color: 'rgba(200, 200, 200, 0.1)' }
          },
          y: {
            grid: { display: false },
            ticks: { color: '#2d5a3d', font: { size: 12 } }
          }
        }
      }
    });
  }

  private destroyChart(chart: any): void {
    if (chart) chart.destroy();
  }

  getLineChartOptions(): any {
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: { x: { display: false }, y: { display: false } },
      elements: { line: { tension: 0.4 } }
    };
  }
}
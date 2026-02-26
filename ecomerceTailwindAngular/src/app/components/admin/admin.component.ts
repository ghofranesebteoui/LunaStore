import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { ApiResponse } from '../../models/api.response';
import { Order } from '../../models/order.model';
import { Category } from '../../models/category.model';
import { Product } from '../../models/product.model';
import { User } from '../../models/user.model';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { OrderStatus } from '../../models/order-status.enum';
import { Address } from '../../models/address.model';
import { UserService } from '../../services/user.service';
import { CategoryService } from '../../services/category.service';
import { ProductService } from '../../services/product.service';
import { OrderService } from '../../services/order.service';
import { AddressService } from '../../services/address.service';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-admin',
  standalone: false,
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.css'
})
export class AdminComponent implements OnInit {
  errorMessage: string | null = null;
  isEditMode = false;
  currentSection = 'dashboard';
  isLoadingOrders = false;
  sidebarOpen = false;

  // Users
  users: User[] = [];
  userForm: FormGroup;
  selectedUser: User | null = null;
  userModalVisible = false;

  // Categories
  categories: Category[] = [];
  categoryForm: FormGroup;
  selectedCategory: Category | null = null;
  categoryModalVisible = false;

  // Products
  products: Product[] = [];
  filteredProducts: Product[] = [];
  productForm: FormGroup;
  selectedProduct: Product | null = null;
  productModalVisible = false;
  searchQuery = '';

  // Orders
  orders: Order[] = [];
  orderForm: FormGroup;
  selectedOrder: Order | null = null;
  orderModalVisible = false;
  orderStatuses = Object.values(OrderStatus);

  // Address
  address: Address | null = null;
  addressModalVisible = false;

  // Token (récupéré une seule fois)
  private token: string | null = null;

  constructor(
    private fb: FormBuilder,
    private userService: UserService,
    private categoryService: CategoryService,
    private productService: ProductService,
    private orderService: OrderService,
    private addressService: AddressService,
    private authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {
    this.token = localStorage.getItem('token');

    // Forms
    this.userForm = this.fb.group({
      id: [null],
      username: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.pattern('^\\d{8}$')]]
    });

    this.categoryForm = this.fb.group({
      id: [null],
      name: ['', [Validators.required, Validators.minLength(3)]]
    });

    this.productForm = this.fb.group({
  id: [null],  // AJOUTE CETTE LIGNE
  name: ['', [Validators.required, Validators.minLength(3)]],
  description: ['', Validators.required],
  price: [0, [Validators.required, Validators.min(1)]],
  stock: [0, [Validators.required, Validators.min(0)]],
  imageUrl: ['', [Validators.required, Validators.pattern('^https?://.+')]],
  categoryId: ['', Validators.required]
});

    this.orderForm = this.fb.group({
      status: ['', Validators.required]
    });
  }

  ngOnInit(): void {
    if (!this.token) {
      this.logout();
      return;
    }

    this.loadUsers();
    this.loadCategories();
    this.loadProducts();
    this.getAllOrders();
  }

  toggleSidebar(): void {
    this.sidebarOpen = !this.sidebarOpen;
  }

  navigateTo(section: string): void {
    this.currentSection = section;
    if (section === 'orders') {
      this.getAllOrders();
    }
  }
// In admin.component.ts, add this method
onCategoryChange(event: Event): void {
  const target = event.target as HTMLSelectElement; // Type assertion
  const categoryId = target?.value; // Safely access value
  this.getProductsByCategory(categoryId ? +categoryId : null); // Convert to number or pass null
}

// Update the existing getProductsByCategory method to handle null
getProductsByCategory(categoryId: number | null): void {
  if (!categoryId) {
    this.loadProducts();
    return;
  }
  this.productService.getProductsByCategory(categoryId).subscribe({
    next: (res) => {
      this.products = res.data || [];
      this.filteredProducts = [...this.products];
      this.onSearch();
    },
    error: () => {
      this.products = [];
      this.filteredProducts = [];
      this.errorMessage = 'Erreur lors du chargement des produits.';
    }
  });
}
  // ==================== USERS ====================
  loadUsers(): void {
    this.userService.getUsers().subscribe({
      next: (res) => this.users = res.data || [],
      error: (err) => this.errorMessage = 'Erreur lors du chargement des utilisateurs'
    });
  }

  openEditUserModal(user: User): void {
  this.isEditMode = true;
  this.selectedUser = user;

  this.userForm.patchValue({
    id: user.id,           // LIGNE CRUCIALE (tu l’avais oublié !)
    username: user.username,
    email: user.email,
    phone: user.phone
  });

  this.userModalVisible = true;
}

  closeUserModal(): void {
    this.userModalVisible = false;
    this.userForm.reset();
    this.selectedUser = null;
    this.isEditMode = false;
  }

  updateUser(): void {
    if (this.userForm.invalid || !this.selectedUser) return;

    this.userService.updateUser(this.selectedUser.id, this.userForm.value).subscribe({
      next: () => {
        this.loadUsers();
        this.closeUserModal();
      },
      error: () => this.errorMessage = "Échec de la mise à jour de l'utilisateur"
    });
  }

  deleteUser(id: number): void {
    if (confirm('Supprimer cet utilisateur ?')) {
      this.userService.deleteUser(id).subscribe({
        next: () => this.loadUsers(),
        error: () => this.errorMessage = 'Échec de la suppression'
      });
    }
  }

  // ==================== PRODUCTS ====================
  loadProducts(): void {
    this.productService.getProducts().subscribe({
      next: (res) => {
        this.products = res.data || [];
        this.filteredProducts = [...this.products];
      },
      error: () => {
        this.products = [];
        this.filteredProducts = [];
      }
    });
  }

  onSearch(): void {
    const q = this.searchQuery.toLowerCase().trim();
    this.filteredProducts = q
      ? this.products.filter(p =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
        )
      : [...this.products];
  }

  openAddProductModal(): void {
    this.isEditMode = false;
    this.productForm.reset();
    this.productModalVisible = true;
  }

  openEditProductModal(product: Product): void {
  this.isEditMode = true;
  this.selectedProduct = product;

  this.productForm.patchValue({
    id: product.id,                    // AJOUT CRUCIAL
    name: product.name,
    description: product.description,
    price: product.price,
    stock: product.stock,
    imageUrl: product.imageUrl,
    categoryId: (product as any).categoryId ?? null  // use casting to avoid TS error if Product has no categoryId
  });

  this.productModalVisible = true;
}

  closeProductModal(): void {
    this.productModalVisible = false;
    this.productForm.reset();
    this.selectedProduct = null;
    this.isEditMode = false;
  }

  saveProduct(): void {
    if (this.productForm.invalid) return;

    const data = this.productForm.value;

    if (this.isEditMode && this.selectedProduct) {
      this.productService.updateProduct(this.selectedProduct.id, data).subscribe({
        next: () => {
          this.loadProducts();
          this.closeProductModal();
        }
      });
    } else {
      this.productService.addProduct(data.categoryId, data).subscribe({
        next: () => {
          this.loadProducts();
          this.closeProductModal();
        }
      });
    }
  }

  deleteProduct(id: number): void {
    if (confirm('Supprimer ce produit ?')) {
      this.productService.deleteProduct(id).subscribe(() => this.loadProducts());
    }
  }

  // ==================== CATEGORIES ====================
  loadCategories(): void {
    this.categoryService.getCategories().subscribe({
      next: (res) => this.categories = res.data || [],
      error: () => this.errorMessage = 'Erreur chargement catégories'
    });
  }

  openAddCategoryModal(): void {
    this.isEditMode = false;
    this.categoryForm.reset();
    this.categoryModalVisible = true;
  }

  openEditCategoryModal(cat: Category): void {
    this.isEditMode = true;
    this.selectedCategory = cat;
    this.categoryForm.patchValue(cat);
    this.categoryModalVisible = true;
  }

  closeCategoryModal(): void {
    this.categoryModalVisible = false;
    this.categoryForm.reset();
    this.selectedCategory = null;
    this.isEditMode = false;
  }

  saveCategory(): void {
    if (this.categoryForm.invalid) return;

    const data = this.categoryForm.value;

    if (this.isEditMode && this.selectedCategory) {
      this.categoryService.updateCategory(this.selectedCategory.id, data).subscribe({
        next: () => {
          this.loadCategories();
          this.closeCategoryModal();
        }
      });
    } else {
      this.categoryService.addCategory(data).subscribe({
        next: () => {
          this.loadCategories();
          this.closeCategoryModal();
        }
      });
    }
  }

  deleteCategory(id: number): void {
    if (confirm('Supprimer cette catégorie ?')) {
      this.categoryService.deleteCategory(id).subscribe(() => this.loadCategories());
    }
  }

  // ==================== ORDERS ====================
  getAllOrders(): void {
    this.isLoadingOrders = true;
    this.orderService.getAllOrders().subscribe({
      next: (res) => {
        this.orders = res.data || [];
        this.isLoadingOrders = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.orders = [];
        this.isLoadingOrders = false;
        this.cdr.detectChanges();
      }
    });
  }

  openEditOrderModal(order: Order): void {
    this.selectedOrder = order;
    this.orderForm.patchValue({ status: order.status });
    this.orderModalVisible = true;
  }

  closeOrderModal(): void {
    this.orderModalVisible = false;
    this.orderForm.reset();
    this.selectedOrder = null;
  }

  updateOrderStatus(): void {
    if (this.orderForm.invalid || !this.selectedOrder) return;

    this.orderService.updateOrderStatus(this.selectedOrder.id, this.orderForm.value.status).subscribe({
      next: () => {
        this.closeOrderModal();
        this.getAllOrders();
      }
    });
  }

  deleteOrder(id: number): void {
    if (confirm('Supprimer cette commande ?')) {
      this.orderService.deleteOrder(id).subscribe(() => this.getAllOrders());
    }
  }

  // ==================== ADDRESS ====================
  openAddressPopup(addressId: number): void {
    this.address = null;
    this.addressModalVisible = true;
    this.getAddressById(addressId);
  }

  getAddressById(addressId: number): void {
      if (!this.token) {
        this.errorMessage = 'Token manquant. Veuillez vous reconnecter.';
        return;
      }
  
      this.addressService.getAddressById(addressId).subscribe({
        next: (res) => {
          this.address = res.data || null;
        },
        error: () => {
          this.errorMessage = 'Impossible de charger l’adresse';
          this.address = null;
        }
      });
    }

  closeAddressPopup(): void {
    this.addressModalVisible = false;
    this.address = null;
  }

  // ==================== AUTH ====================
  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('userName');
    // Redirection propre sans garder l'historique
    window.location.replace(window.location.origin + '/admin');
  }
}
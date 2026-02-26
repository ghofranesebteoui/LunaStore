import { Component, Inject, PLATFORM_ID } from "@angular/core"
import { isPlatformBrowser } from "@angular/common"
import type { Product } from "../../models/product.model"
import type { Category } from "../../models/category.model"
import { ProductService } from "../../services/product.service"
import { CartService } from "../../services/cart.service"
import { CategoryService } from "../../services/category.service"
import { Router } from "@angular/router"
import type { ApiResponse } from "../../models/api.response"

@Component({
  selector: "app-home",
  standalone: false,
  templateUrl: "./home.component.html",
  styleUrls: ["./home.component.css"],
})
export class HomeComponent {
  products: Product[] = []
  originalProducts: Product[] = []
  categories: Category[] = []
  token: string | null = null
  errorMessage: string | null = null
  searchTerm = ""

  // Pagination properties
  currentPage = 1
  itemsPerPage = 8
  totalPages = 0
  paginatedProducts: Product[] = []

  constructor(
    private productService: ProductService,
    private categoryService: CategoryService,
    private cartService: CartService,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) {
    if (isPlatformBrowser(this.platformId)) {
      this.token = localStorage.getItem("token")
    }
  }

  ngOnInit(): void {
    this.fetchProducts()
    this.loadCategories()
  }

  fetchProducts() {
    this.productService.getProducts().subscribe({
      next: (response: ApiResponse<Product[]>) => {
        if (response.status === true && response.data) {
          this.originalProducts = response.data
          this.products = [...response.data].reverse()
          this.updatePagination()
        } else {
          this.errorMessage = response.message || "Une erreur s'est produite lors de la récupération des produits."
        }
      },
      error: (error: any) => {
        this.errorMessage = error.message || "Une erreur s'est produite lors de la récupération des produits."
        console.error("Erreur lors de la récupération des produits:", error)
      },
    })
  }

  loadCategories(): void {
    this.categoryService.getCategories().subscribe({
      next: (response: ApiResponse<Category[]>) => {
        if (response.status === true && response.data) {
          this.categories = response.data
        } else {
          this.errorMessage = response.message || "Une erreur s'est produite lors de la récupération des catégories."
        }
      },
      error: (error: any) => {
        this.errorMessage = error.message || "Une erreur s'est produite lors de la récupération des catégories."
        console.error("Erreur lors de la récupération des catégories:", error)
      },
    })
  }

  getProductsByCategory(categoryId: number) {
    if (categoryId) {
      this.productService.getProductsByCategory(categoryId).subscribe({
        next: (response: ApiResponse<Product[]>) => {
          if (response.status === true && response.data) {
            this.originalProducts = response.data
            this.products = [...response.data].reverse()
            this.currentPage = 1
            this.updatePagination()
          } else {
            this.errorMessage = response.message || "Une erreur s'est produite lors de la récupération des produits."
          }
        },
        error: (error: any) => {
          this.errorMessage = error.message || "Une erreur s'est produite lors de la récupération des produits."
          console.error("Erreur lors de la récupération des produits:", error)
        },
      })
    } else {
      this.fetchProducts()
    }
  }

  onCategoryChange(event: any) {
    const categoryId = event.target.value
    this.getProductsByCategory(categoryId)
    this.searchTerm = ""
  }

  searchProducts() {
    if (!this.searchTerm.trim()) {
      this.products = [...this.originalProducts].reverse()
      this.errorMessage = null
      this.currentPage = 1
      this.updatePagination()
      return
    }

    const filteredProducts = this.originalProducts.filter((product) =>
      product.name.toLowerCase().includes(this.searchTerm.toLowerCase()),
    )

    this.products = [...filteredProducts].reverse()
    this.errorMessage = filteredProducts.length === 0 ? "Aucun produit trouvé." : null
    this.currentPage = 1
    this.updatePagination()
  }

  // Pagination methods
  updatePagination() {
    this.totalPages = Math.ceil(this.products.length / this.itemsPerPage)
    const startIndex = (this.currentPage - 1) * this.itemsPerPage
    const endIndex = startIndex + this.itemsPerPage
    this.paginatedProducts = this.products.slice(startIndex, endIndex)
    
    // Scroll to top when pagination updates
    if (isPlatformBrowser(this.platformId)) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  goToPage(page: number) {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page
      this.updatePagination()
    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++
      this.updatePagination()
    }
  }

  previousPage() {
    if (this.currentPage > 1) {
      this.currentPage--
      this.updatePagination()
    }
  }

  getPageNumbers(): number[] {
    const pages: number[] = []
    const maxPagesToShow = 5
    
    if (this.totalPages <= maxPagesToShow) {
      for (let i = 1; i <= this.totalPages; i++) {
        pages.push(i)
      }
    } else {
      if (this.currentPage <= 3) {
        for (let i = 1; i <= 4; i++) {
          pages.push(i)
        }
        pages.push(-1) // Ellipsis
        pages.push(this.totalPages)
      } else if (this.currentPage >= this.totalPages - 2) {
        pages.push(1)
        pages.push(-1) // Ellipsis
        for (let i = this.totalPages - 3; i <= this.totalPages; i++) {
          pages.push(i)
        }
      } else {
        pages.push(1)
        pages.push(-1) // Ellipsis
        for (let i = this.currentPage - 1; i <= this.currentPage + 1; i++) {
          pages.push(i)
        }
        pages.push(-1) // Ellipsis
        pages.push(this.totalPages)
      }
    }
    
    return pages
  }

  addToCart(productId: number, quantity: number) {
    if (!this.token) {
      alert("Veuillez vous connecter pour ajouter des produits au panier.")
      return
    }
    this.cartService.addProductToCart(productId, quantity, this.token).subscribe({
      next: (response: ApiResponse<any>) => {
        if (response.status === true) {
          alert("Produit ajouté au panier avec succès !")
        } else {
          this.errorMessage = response.message || "Une erreur s'est produite lors de l'ajout du produit au panier."
        }
      },
      error: (error: any) => {
        this.errorMessage = error.message || "Une erreur s'est produite lors de l'ajout du produit au panier."
        console.error("Erreur lors de l'ajout du produit au panier:", error)
      },
    })
  }

  logout() {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem("token")
    }
    this.token = null
    this.router.navigate(["/sign-in"])
  }
}
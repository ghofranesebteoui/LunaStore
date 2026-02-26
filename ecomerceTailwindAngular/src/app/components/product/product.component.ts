import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { Product } from '../../models/product.model';
import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart.service';
import { ApiResponse } from '../../models/api.response';
import { ActivatedRoute, Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';

@Component({
  selector: 'app-product',
  standalone: false,
  templateUrl: './product.component.html',
  styleUrl: './product.component.css'
})
export class ProductComponent implements OnInit {
  product!: Product;
  quantity: number = 1;
  token: string | null = null;
  errorMessage: string | null = null;
  successMessage: string | null = null; // Message de succès après ajout au panier

  constructor(
    private route: ActivatedRoute,
    private productService: ProductService,
    private cartService: CartService,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    if (isPlatformBrowser(this.platformId)) {
      this.token = localStorage.getItem('token');
    }
  }

  ngOnInit(): void {
    const productId = Number(this.route.snapshot.paramMap.get('id'));
    if (productId) {
      this.productService.getProductById(productId).subscribe({
        next: (response: ApiResponse<Product>) => {
          if (response.status === true && response.data) {
            this.product = response.data;
          } else {
            this.errorMessage = response.message || 'Produit non trouvé';
          }
        },
        error: (error: any) => {
          this.errorMessage = error.error?.message || 'Erreur lors du chargement du produit';
          console.error('Error fetching product:', error);
        }
      });
    }
  }

  // Ajouter au panier avec message de succès + mise à jour du compteur
  addToCart(productId: number, quantity: number) {
    if (!this.token) {
      alert('Veuillez vous connecter pour ajouter un produit au panier');
      this.router.navigate(['/sign-in']);
      return;
    }

    this.cartService.addProductToCart(productId, quantity, this.token).subscribe({
      next: (response: any) => {
        this.successMessage = 'Produit ajouté au panier avec succès !';
        
        // Mise à jour du compteur dans localStorage (pour le navbar)
        if (isPlatformBrowser(this.platformId)) {
          const currentCount = Number(localStorage.getItem('cartCount') || '0');
          localStorage.setItem('cartCount', (currentCount + quantity).toString());
        }

        // Effacer le message après 4 secondes
        setTimeout(() => this.successMessage = null, 4000);
      },
      error: (error) => {
        console.error('Error adding product to cart:', error);

        if (error.status === 401) {
          alert('Votre session a expiré. Veuillez vous reconnecter.');
          this.logout();
        } else {
          alert(error.error?.message || 'Impossible d’ajouter le produit au panier. Veuillez réessayer.');
        }
      }
    });
  }

  // Déconnexion propre
  logout(): void {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem('token');
      localStorage.removeItem('userName');
      localStorage.removeItem('cartCount');
    }
    this.router.navigate(['/sign-in']).then(() => {
      window.location.reload();
    });
  }

  // Méthodes utilitaires pour la quantité (facultatif mais propre)
  decreaseQuantity(): void {
    if (this.quantity > 1) {
      this.quantity--;
    }
  }

  increaseQuantity(): void {
    if (this.product && this.quantity < this.product.stock) {
      this.quantity++;
    }
  }
}
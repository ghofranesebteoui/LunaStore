import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';

import { Cart } from '../../models/cart.model';
import { Address } from '../../models/address.model';
import { User } from '../../models/user.model';
import { PaymentRequest } from '../../models/payment-request.dto';
import { PaymentStatus } from '../../models/payment-status.enum';
import { ApiResponse } from '../../models/api.response';
import { CartService } from '../../services/cart.service';
import { AddressService } from '../../services/address.service';
import { OrderService } from '../../services/order.service';

@Component({
  selector: 'app-checkout',
  standalone: false,
  templateUrl: './checkout.component.html',
  styleUrls: ['./checkout.component.css']
})
export class CheckoutComponent implements OnInit {
  cart: Cart = { id: 0, cartItems: [], totalPrice: 0 };
  addresses: Address[] = [];
  selectedAddress: Address | null = null;
  token: string | null = null;
  selectedPaymentMethod: string = 'cashOnDelivery';
  user: User | null = null;
  errorMessage: string | null = null;
  isProcessing: boolean = false;

  cardNumber: string = '';
  cardCVV: string = '';
  cardExpiry: string = '';
  cardholderName: string = '';

  currentView: 'shipping' | 'payment' | 'confirmation' = 'shipping';

  constructor(
    private cartService: CartService,
    private addressService: AddressService,
    private orderService: OrderService,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    if (isPlatformBrowser(this.platformId)) {
      this.token = localStorage.getItem('token');
    }
  }

  ngOnInit(): void {
    this.getCart();
    this.loadAddresses();
    this.getUser();
  }

  redirectToAddAddress(): void {
    this.router.navigate(['/addresses']);
  }

  getUser(): void {
    if (isPlatformBrowser(this.platformId)) {
      const userData = localStorage.getItem('user');
      if (userData) {
        this.user = JSON.parse(userData);
      }
    }
  }

  getCart(): void {
    if (!this.token) {
      if (isPlatformBrowser(this.platformId)) {
        alert('Please log in to view the cart.');
      }
      this.router.navigate(['/sign-in']);
      return;
    }

    this.cartService.getCart(this.token).subscribe({
      next: (response: ApiResponse<Cart>) => {
        if (response.status === true && response.data) {
          this.cart = response.data;
          console.log('Cart loaded:', this.cart);
        } else {
          this.errorMessage = response.message || 'An error occurred while fetching the cart.';
        }
      },
      error: (error: any) => {
        this.errorMessage = error.message || 'An error occurred while fetching the cart.';
        console.error("Error fetching cart:", error);
      }
    });
  }

  loadAddresses(): void {
    if (!this.token) {
      if (isPlatformBrowser(this.platformId)) {
        alert('Please log in to view addresses.');
      }
      this.router.navigate(['/sign-in']);
      return;
    }
    this.addressService.getAllAddressesForUser(this.token).subscribe({
      next: (response: ApiResponse<Address[]>) => {
        if (response.status === true && response.data) {
          this.addresses = response.data;
          console.log('Addresses loaded:', this.addresses);
        } else {
          this.errorMessage = response.message || 'An error occurred while fetching addresses.';
        }
      },
      error: (error: any) => {
        this.errorMessage = error.message || 'An error occurred while fetching addresses.';
        console.error("Error fetching addresses:", error);
      }
    });
  }

  onContinueToPayment(): void {
    if (!this.selectedAddress) {
      if (isPlatformBrowser(this.platformId)) {
        alert('Veuillez sélectionner une adresse de livraison.');
      }
      return;
    }
    console.log('Address selected:', this.selectedAddress);
    this.changeView('payment');
  }

  onConfirmOrder(): void {
    // Validation du panier
    if (!this.cart.cartItems || this.cart.cartItems.length === 0) {
      if (isPlatformBrowser(this.platformId)) {
        alert('Votre panier est vide !');
      }
      this.isProcessing = false;
      return;
    }

    // Validation de l'adresse
    if (!this.selectedAddress) {
      if (isPlatformBrowser(this.platformId)) {
        alert('Veuillez sélectionner une adresse de livraison.');
      }
      return;
    }

    // Validation des champs carte si paiement par carte
    if (this.selectedPaymentMethod === 'creditCard') {
      if (!this.cardholderName || !this.cardNumber || !this.cardExpiry || !this.cardCVV) {
        if (isPlatformBrowser(this.platformId)) {
          alert('Veuillez remplir tous les champs de la carte bancaire.');
        }
        return;
      }

      // Validation basique du format
      if (this.cardNumber.length < 13 || this.cardNumber.length > 19) {
        if (isPlatformBrowser(this.platformId)) {
          alert('Numéro de carte invalide (13-19 chiffres requis).');
        }
        return;
      }

      if (this.cardCVV.length < 3 || this.cardCVV.length > 4) {
        if (isPlatformBrowser(this.platformId)) {
          alert('CVV invalide (3-4 chiffres requis).');
        }
        return;
      }
    }

    // Empêcher les doubles clics
    if (this.isProcessing) {
      return;
    }

    this.isProcessing = true;
    const addressId = this.selectedAddress.id;

    // Créer l'objet PaymentRequest selon le type de paiement
    const paymentRequest: PaymentRequest = {
      paymentMethod: this.selectedPaymentMethod,
      paymentStatus: this.selectedPaymentMethod === 'creditCard' 
        ? PaymentStatus.SUCCESS 
        : PaymentStatus.PENDING,
      amount: this.cart.totalPrice // Envoyer le montant du panier
    };

    // Ajouter les données de carte SEULEMENT si paiement par carte
    if (this.selectedPaymentMethod === 'creditCard') {
      paymentRequest.cardNumber = this.cardNumber;
      paymentRequest.cardCVV = this.cardCVV;
      paymentRequest.cardExpiry = this.cardExpiry;
      paymentRequest.cardholderName = this.cardholderName;
    }
    // Sinon, ne pas inclure ces champs du tout (undefined)

    console.log('📦 Creating order with:', { 
      addressId, 
      paymentRequest,
      cartItems: this.cart.cartItems.length,
      totalPrice: this.cart.totalPrice
    });

    // Appel de placeOrder qui changera la vue APRÈS succès
    this.placeOrder(addressId, paymentRequest);
  }

  placeOrder(addressId: number, paymentRequest: PaymentRequest): void {
    if (!this.token) {
      if (isPlatformBrowser(this.platformId)) {
        alert('User not authenticated. Please log in.');
      }
      this.router.navigate(['/sign-in']);
      this.isProcessing = false;
      return;
    }

    console.log('🚀 Calling orderService.createOrder');
    console.log('📍 Address ID:', addressId);
    console.log('💳 Payment Request:', JSON.stringify(paymentRequest, null, 2));
    console.log('🛒 Cart:', {
      id: this.cart.id,
      itemsCount: this.cart.cartItems.length,
      totalPrice: this.cart.totalPrice,
      items: this.cart.cartItems.map(item => ({
        product: item.product.name,
        quantity: item.quantity,
        price: item.product.price,
        stock: item.product.stock || 'unknown'
      }))
    });

    this.orderService.createOrder(this.token, addressId, paymentRequest).subscribe({
      next: (response: ApiResponse<any>) => {
        this.isProcessing = false;
        console.log('✅ Order response:', response);
        
        if (response.status === true) {
          this.changeView('confirmation');
          
          if (isPlatformBrowser(this.platformId)) {
            console.log('Order placed successfully!');
          }
        } else {
          this.errorMessage = response.message || 'An error occurred while placing the order.';
          if (isPlatformBrowser(this.platformId)) {
            alert(`❌ Erreur: ${this.errorMessage}`);
          }
        }
      },
      error: (error: any) => {
        this.isProcessing = false;
        
        console.error("❌ ============ ERROR DETAILS ============");
        console.error("Status Code:", error.status);
        console.error("Status Text:", error.statusText);
        console.error("Error Object:", error);
        
        if (error.error) {
          console.error("Server Response:", error.error);
          
          // Extraire le message d'erreur
          if (typeof error.error === 'string') {
            console.error("Error Message (String):", error.error);
          } else if (error.error.message) {
            console.error("Error Message:", error.error.message);
          }
        }
        console.error("========================================");
        
        let errorMsg = 'Une erreur est survenue lors de la commande.';
        
        if (error.error) {
          if (typeof error.error === 'string') {
            errorMsg = error.error;
          } else if (error.error.message) {
            errorMsg = error.error.message;
          }
        } else if (error.message) {
          errorMsg = error.message;
        }
        
        this.errorMessage = errorMsg;
        
        if (isPlatformBrowser(this.platformId)) {
          alert(`❌ Erreur ${error.status}: ${errorMsg}\n\nVérifiez:\n- Le stock des produits\n- Que l'adresse vous appartient\n- La console pour plus de détails`);
        }
      }
    });
  }

  changeView(view: 'shipping' | 'payment' | 'confirmation'): void {
    this.currentView = view;
    console.log('View changed to:', view);
  }
}
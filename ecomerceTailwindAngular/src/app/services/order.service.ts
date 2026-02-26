import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { PaymentRequest } from '../models/payment-request.dto';
import { ApiResponse } from '../models/api.response';
import { Order } from '../models/order.model';
import { environment } from '../../environments/environment.development';

@Injectable({
  providedIn: 'root'
})
export class OrderService {

  private baseUrl = `${environment.apiUrl}/api/orders`;

  constructor(private http: HttpClient) { }

  private getAuthHeaders(token: string) {
    return {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    };
  }

  /**
   * Get token from localStorage
   */
  private getToken(): string | null {
    return localStorage.getItem('token');
  }

  createOrder(token: string, addressId: number, paymentRequest: PaymentRequest): Observable<ApiResponse<any>> {
    console.log('🚀 OrderService - Creating order:', {
      endpoint: `${this.baseUrl}/place-order/${addressId}`,
      paymentRequest
    });

    return this.http.post<ApiResponse<any>>(
      `${this.baseUrl}/place-order/${addressId}`, 
      paymentRequest, 
      this.getAuthHeaders(token)
    ).pipe(
      tap({
        next: (response) => console.log('✅ OrderService - Response:', response),
        error: (error) => {
          console.error('❌ OrderService - Error:', error);
          if (error.error) {
            console.error('Server error details:', error.error);
          }
        }
      })
    );
  }

  /**
   * Get all orders (Admin only) - FIXED: Now includes authorization token
   */
  getAllOrders(): Observable<ApiResponse<Order[]>> {
    const token = this.getToken();
    
    console.log('🔍 Getting all orders with token:', token ? 'Token exists' : 'No token');
    console.log('📍 Request URL:', `${this.baseUrl}`);
    console.log('🔑 Token value (first 20 chars):', token ? token.substring(0, 20) + '...' : 'null');
    
    if (!token) {
      console.error('❌ No token found in localStorage');
    }

    return this.http.get<ApiResponse<Order[]>>(
      `${this.baseUrl}`,
      token ? this.getAuthHeaders(token) : {}
    ).pipe(
      tap({
        next: (response) => console.log('✅ All orders response:', response),
        error: (error) => {
          console.error('❌ Error fetching all orders - Full error:', error);
          console.error('❌ Status:', error.status);
          console.error('❌ Status Text:', error.statusText);
          console.error('❌ Error body:', error.error);
          console.error('❌ Error message:', error.message);
          
          if (error.status === 401) {
            console.error('🔒 Unauthorized - Token may be invalid or expired');
          } else if (error.status === 403) {
            console.error('🚫 Forbidden - User may not have admin privileges');
          } else if (error.status === 500) {
            console.error('💥 Server Error - Check backend logs');
            console.error('Backend error details:', error.error);
          }
        }
      })
    );
  }

  /**
   * Get user's own orders
   */
  getOrders(token: string): Observable<ApiResponse<Order[]>> {
    return this.http.get<ApiResponse<Order[]>>(
      `${this.baseUrl}/my-orders`, 
      this.getAuthHeaders(token)
    ).pipe(
      tap({
        next: (response) => console.log('✅ User orders response:', response),
        error: (error) => console.error('❌ Error fetching user orders:', error)
      })
    );
  }
  
  /**
   * Get order by ID
   */
  getOrderById(orderId: number): Observable<ApiResponse<Order>> {
    const token = this.getToken();
    
    return this.http.get<ApiResponse<Order>>(
      `${this.baseUrl}/my-order/${orderId}`,
      token ? this.getAuthHeaders(token) : {}
    ).pipe(
      tap({
        next: (response) => console.log('✅ Order details:', response),
        error: (error) => console.error('❌ Error fetching order:', error)
      })
    );
  }

  /**
   * Update order status (Admin only) - FIXED: Now includes authorization token
   */
  updateOrderStatus(orderId: number, status: string): Observable<ApiResponse<any>> {
  const token = this.getToken();
  
  // LIGNE À AJOUTER : FORCER LA RÉCUPÉRATION FRAÎCHE DU TOKEN
  const freshToken = localStorage.getItem('token');
  
  const body = { status };
  
  console.log('Updating status with token:', freshToken ? 'OK' : 'MISSING');
  
  return this.http.put<ApiResponse<any>>(
    `${this.baseUrl}/${orderId}/status`, 
    body,
    freshToken ? this.getAuthHeaders(freshToken) : {
      headers: new HttpHeaders({ 'Content-Type': 'application/json' })
    }
  ).pipe(
    tap({
      next: () => console.log('Statut mis à jour avec succès !'),
      error: (error) => {
        console.error('Échec mise à jour statut:', error);
        if (error.status === 500) {
          alert('Erreur 500 : le token est probablement corrompu. Réactualise la page (F5) et reconnecte-toi.');
        }
      }
    })
  );
}

  /**
   * Delete order (Admin only) - FIXED: Now includes authorization token
   */
  deleteOrder(orderId: number): Observable<ApiResponse<any>> {
    const token = this.getToken();
    
    console.log('🗑️ Deleting order:', { orderId, hasToken: !!token });
    
    return this.http.delete<ApiResponse<any>>(
      `${this.baseUrl}/delete-order/${orderId}`,
      token ? this.getAuthHeaders(token) : {}
    ).pipe(
      tap({
        next: (response) => console.log('✅ Order deleted:', response),
        error: (error) => console.error('❌ Error deleting order:', error)
      })
    );
  }
}
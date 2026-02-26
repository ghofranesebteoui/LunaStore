import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';

import { Order } from '../../models/order.model';
import { OrderService } from '../../services/order.service';
import { ApiResponse } from '../../models/api.response';

@Component({
  selector: 'app-order-details',
  standalone: false,
  templateUrl: './order-details.component.html',
  styleUrls: ['./order-details.component.css']  // Corrected property name
})
export class OrderDetailsComponent {
  order: Order | null = null;
  errorMessage: string | null = null;

  constructor(private orderService: OrderService, private route: ActivatedRoute, private router: Router) {}

  ngOnInit(): void {
    const orderId = Number(this.route.snapshot.paramMap.get('id'));
    if (orderId) {
      this.orderService.getOrderById(orderId).subscribe({
        next: (response: ApiResponse<Order>) => {
          if (response.status === true && response.data) {
            this.order = response.data;
          } else {
            this.errorMessage = response.message || 'Order not found';
          }
        },
        error: (error: any) => {
          this.errorMessage = error.message || 'An error occurred';
          console.error('Error fetching order details:', error);
    
        }
      });
    }
  }
getStatusLabel(status: string): string {
  const labels: { [key: string]: string } = {
    'PENDING': 'En attente',
    'PROCESSING': 'En préparation',
    'SHIPPED': 'Expédiée',
    'DELIVERED': 'Livrée',
    'CANCELLED': 'Annulée'
  };
  return labels[status] || status;
}
  goBack(): void {
    this.router.navigate(['/orders']);
  }
}

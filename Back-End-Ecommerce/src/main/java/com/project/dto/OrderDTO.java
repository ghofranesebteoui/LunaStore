package com.project.dto;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

import com.project.entity.Order;
import com.project.entity.OrderStatus;

public class OrderDTO {

    private Long id;
    private Long userId;
    private LocalDateTime orderDate;
    private Double totalPrice;
    private List<OrderItemDTO> orderItems;
    private OrderStatus status = OrderStatus.PENDING;
    private ShippingAddressDTO shippingAddress;

    public OrderDTO() {
    }

    public static OrderDTO fromEntity(Order order) {
        if (order == null) {
            throw new IllegalArgumentException("Order cannot be null");
        }
        
        OrderDTO dto = new OrderDTO();
        dto.setId(order.getId());
        dto.setTotalPrice(order.getTotalPrice() != null ? order.getTotalPrice() : 0.0);
        dto.setOrderDate(order.getOrderDate());
        dto.setStatus(order.getStatus() != null ? order.getStatus() : OrderStatus.PENDING);
        
        // Safely handle user
        if (order.getUser() != null) {
            dto.setUserId(order.getUser().getId());
        } else {
            System.err.println("⚠️ Warning: Order " + order.getId() + " has null user");
            dto.setUserId(null);
        }
        
        // Safely handle shipping address
        if (order.getShippingAddress() != null) {
            try {
                dto.setShippingAddress(ShippingAddressDTO.fromEntity(order.getShippingAddress()));
            } catch (Exception e) {
                System.err.println("⚠️ Error converting shipping address for order " + order.getId());
                e.printStackTrace();
                dto.setShippingAddress(null);
            }
        } else {
            System.err.println("⚠️ Warning: Order " + order.getId() + " has null shipping address");
            dto.setShippingAddress(null);
        }
        
        // Safely handle order items
        if (order.getOrderItems() != null && !order.getOrderItems().isEmpty()) {
            try {
                List<OrderItemDTO> items = new ArrayList<>();
                for (var item : order.getOrderItems()) {
                    try {
                        items.add(OrderItemDTO.fromEntity(item));
                    } catch (Exception e) {
                        System.err.println("⚠️ Error converting order item for order " + order.getId());
                        e.printStackTrace();
                    }
                }
                dto.setOrderItems(items);
            } catch (Exception e) {
                System.err.println("⚠️ Error converting order items for order " + order.getId());
                e.printStackTrace();
                dto.setOrderItems(Collections.emptyList());
            }
        } else {
            dto.setOrderItems(Collections.emptyList());
        }
        
        return dto;
    }

    // Getters and Setters
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public LocalDateTime getOrderDate() {
        return orderDate;
    }

    public void setOrderDate(LocalDateTime orderDate) {
        this.orderDate = orderDate;
    }

    public Double getTotalPrice() {
        return totalPrice;
    }

    public void setTotalPrice(Double totalPrice) {
        this.totalPrice = totalPrice;
    }

    public List<OrderItemDTO> getOrderItems() {
        return orderItems;
    }

    public void setOrderItems(List<OrderItemDTO> orderItems) {
        this.orderItems = orderItems;
    }

    public OrderStatus getStatus() {
        return status;
    }

    public void setStatus(OrderStatus status) {
        this.status = status;
    }

    public ShippingAddressDTO getShippingAddress() {
        return shippingAddress;
    }

    public void setShippingAddress(ShippingAddressDTO shippingAddress) {
        this.shippingAddress = shippingAddress;
    }
}
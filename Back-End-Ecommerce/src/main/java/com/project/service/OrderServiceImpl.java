package com.project.service;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.dto.OrderDTO;
import com.project.dto.PaymentDTO;
import com.project.entity.*;
import com.project.exception.ResourceNotFoundException;
import com.project.repository.*;

@Service
public class OrderServiceImpl implements OrderService {

    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final CartRepository cartRepository;
    private final ShippingAddressRepository shippingAddressRepository;
    private final ProductRepository productRepository;
    private final PaymentRepository paymentRepository;
    private final EmailService emailService; // ⭐ AJOUT

    public OrderServiceImpl(UserRepository userRepository, OrderRepository orderRepository, 
                          CartRepository cartRepository, ShippingAddressRepository shippingAddressRepository, 
                          ProductRepository productRepository, PaymentRepository paymentRepository,
                          EmailService emailService) { // ⭐ AJOUT
        this.userRepository = userRepository;
        this.orderRepository = orderRepository;
        this.cartRepository = cartRepository;
        this.shippingAddressRepository = shippingAddressRepository;
        this.productRepository = productRepository;
        this.paymentRepository = paymentRepository;
        this.emailService = emailService; // ⭐ AJOUT
    }

    @Override
    @Transactional
    public void placeOrder(Long userId, Long cartId, Long addressId, PaymentDTO paymentDTO) 
            throws ResourceNotFoundException {
        
        System.out.println("🚀 Starting order placement...");
        System.out.println("📋 Params: userId=" + userId + ", cartId=" + cartId + ", addressId=" + addressId);
        System.out.println("💳 Payment: " + paymentDTO.getPaymentMethod() + " - " + paymentDTO.getPaymentStatus());
        
        // 1. Vérifier l'utilisateur
        User user = userRepository.findById(userId)
                .orElseThrow(() -> {
                    System.err.println("❌ User not found: " + userId);
                    return new ResourceNotFoundException("User", userId);
                });
        System.out.println("✅ User found: " + user.getEmail());

        // 2. Vérifier le panier
        Cart cart = cartRepository.findById(cartId)
                .orElseThrow(() -> {
                    System.err.println("❌ Cart not found: " + cartId);
                    return new ResourceNotFoundException("Cart", cartId);
                });
        System.out.println("✅ Cart found with " + cart.getCartItems().size() + " items");

        if (cart.getCartItems().isEmpty()) {
            System.err.println("❌ Cart is empty");
            throw new ResourceNotFoundException("Cart is empty. Please add items before placing an order.");
        }

        // 3. Vérifier l'adresse
        ShippingAddress address = shippingAddressRepository.findById(addressId)
                .orElseThrow(() -> {
                    System.err.println("❌ Address not found: " + addressId);
                    return new ResourceNotFoundException("ShippingAddress", addressId);
                });
        System.out.println("✅ Address found: " + address.getStreetAddress());
        
        // 4. Vérifier que l'adresse appartient à l'utilisateur
        if (!address.getUser().getId().equals(userId)) {
            System.err.println("❌ Address does not belong to user");
            throw new ResourceNotFoundException("This address does not belong to you.");
        }

        // 5. Créer la commande
        Order order = new Order();
        order.setUser(user);
        order.setShippingAddress(address);
        order.setTotalPrice(cart.getTotalPrice());

        List<OrderItem> orderItems = new ArrayList<>();
        double totalPrice = 0.0;

        // 6. Traiter chaque article du panier
        for (CartItem cartItem : cart.getCartItems()) {
            Product product = cartItem.getProduct();
            
            System.out.println("📦 Processing: " + product.getName() + 
                             " (Quantity: " + cartItem.getQuantity() + 
                             ", Stock: " + product.getStock() + ")");
            
            // Vérifier le stock
            if (product.getStock() < cartItem.getQuantity()) {
                System.err.println("❌ Insufficient stock for product: " + product.getName());
                throw new ResourceNotFoundException(
                    "Insufficient stock for product '" + product.getName() + 
                    "'. Available: " + product.getStock() + 
                    ", Requested: " + cartItem.getQuantity()
                );
            }

            OrderItem orderItem = new OrderItem();
            orderItem.setProduct(product);
            orderItem.setQuantity(cartItem.getQuantity());
            orderItem.setPrice(product.getPrice() * cartItem.getQuantity());
            orderItem.setOrder(order);
            orderItems.add(orderItem);

            totalPrice += orderItem.getPrice();

            // Mettre à jour le stock
            product.setStock(product.getStock() - cartItem.getQuantity());
            productRepository.save(product);
            System.out.println("✅ Stock updated for " + product.getName() + 
                             " (New stock: " + product.getStock() + ")");
        }

        order.setTotalPrice(totalPrice);
        order.setOrderItems(orderItems);

        // 7. Sauvegarder la commande
        Order savedOrder = orderRepository.save(order);
        System.out.println("✅ Order saved with ID: " + savedOrder.getId());

        // 8. Créer le paiement
        Payment payment = new Payment();
        payment.setUser(user);
        payment.setAmount(order.getTotalPrice());
        payment.setOrder(savedOrder);
        payment.setPaymentMethod(paymentDTO.getPaymentMethod());
        payment.setPaymentStatus(paymentDTO.getPaymentStatus());
        
        // Définir les infos de carte (peuvent être null pour cash on delivery)
        payment.setCardNumber(paymentDTO.getCardNumber());
        payment.setCardCVV(paymentDTO.getCardCVV());
        payment.setCardExpiry(paymentDTO.getCardExpiry());
        payment.setCardholderName(paymentDTO.getCardholderName());
        
        paymentRepository.save(payment);
        System.out.println("✅ Payment saved");

        // 9. Vider le panier
        cart.getCartItems().clear();
        cart.setTotalPrice(0.0);
        cartRepository.save(cart);
        System.out.println("✅ Cart cleared");
        
        // 10. Envoyer l'email de confirmation ⭐ AJOUT
        try {
            emailService.sendOrderConfirmationEmail(savedOrder);
        } catch (Exception e) {
            System.err.println("⚠️ Failed to send confirmation email, but order was placed successfully");
            e.printStackTrace();
            // Ne pas lancer d'exception pour ne pas annuler la commande
        }
        
        System.out.println("🎉 Order placed successfully!");
    }

   @Override
@Transactional(readOnly = true)
public List<OrderDTO> getAllOrders() {
    System.out.println("DÉBUT getAllOrders() - ADMIN");

    try {
        List<Order> orders = orderRepository.findAllWithRelations();
        System.out.println("findAllWithRelations() a renvoyé " + orders.size() + " commandes");

        List<OrderDTO> dtos = new ArrayList<>();
        for (Order order : orders) {
            try {
                OrderDTO dto = OrderDTO.fromEntity(order);
                dtos.add(dto);
                System.out.println("Commande ID " + order.getId() + " convertie avec succès");
            } catch (Exception e) {
                System.err.println("ERREUR CONVERSION COMMANDE ID " + order.getId());
                e.printStackTrace();
            }
        }

        System.out.println("FIN getAllOrders() - " + dtos.size() + " DTOs renvoyés");
        return dtos;

    } catch (Exception e) {
        System.err.println("ERREUR FATALE DANS getAllOrders()");
        e.printStackTrace();
        throw e; // on laisse remonter pour voir l'erreur exacte
    }
}
    @Override
    public List<OrderDTO> getOrdersByUser(Long userId) throws ResourceNotFoundException {
        List<Order> userOrders = orderRepository.findByUserId(userId);
        if (userOrders.isEmpty()) {
            throw new ResourceNotFoundException("Orders", userId);
        }
        return userOrders.stream()
                .map(OrderDTO::fromEntity)
                .collect(Collectors.toList());
    }

    @Override
    public OrderDTO getOrderByOrderId(Long orderId) throws ResourceNotFoundException {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));
        return OrderDTO.fromEntity(order);
    }

    @Override
public void updateOrderStatus(Long orderId, String status) throws ResourceNotFoundException {
    Order existingOrder = orderRepository.findById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));

    // Conversion sécurisée du statut
    OrderStatus newStatus;
    try {
        newStatus = OrderStatus.valueOf(status.toUpperCase());
    } catch (IllegalArgumentException e) {
        throw new IllegalArgumentException("Statut invalide : " + status);
    }

    OrderStatus currentStatus = existingOrder.getStatus();

    // Règles métier claires et logiques
    if (currentStatus == OrderStatus.DELIVERED) {
        throw new IllegalStateException("Impossible de modifier une commande déjà livrée.");
    }

    if (newStatus == OrderStatus.CANCELLED) {
        if (currentStatus == OrderStatus.SHIPPED || currentStatus == OrderStatus.DELIVERED) {
            throw new IllegalStateException("Impossible d'annuler une commande déjà expédiée ou livrée.");
        }
        // Sinon : PENDING ou PROCESSING → annulation autorisée
    }

    // Toutes les autres transitions sont autorisées (ex: PENDING → PROCESSING, etc.)
    existingOrder.setStatus(newStatus);
    orderRepository.save(existingOrder);
}

    @Override
    public void deleteOrder(Long orderId) {
        Order existingOrder = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));
        orderRepository.delete(existingOrder);
    }
}
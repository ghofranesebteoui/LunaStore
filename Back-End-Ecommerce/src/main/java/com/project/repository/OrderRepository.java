package com.project.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.Query;  // AJOUTE CETTE LIGNE
import com.project.entity.Order;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long>{

	List<Order> findByUserId(Long userId);
	@Query("""
		SELECT DISTINCT o FROM Order o
		LEFT JOIN FETCH o.user
		LEFT JOIN FETCH o.shippingAddress
		LEFT JOIN FETCH o.orderItems oi
		LEFT JOIN FETCH oi.product p
		LEFT JOIN FETCH o.payment
		WHERE o.id IS NOT NULL
		ORDER BY o.orderDate DESC
		""")
	List<Order> findAllWithRelations();
}

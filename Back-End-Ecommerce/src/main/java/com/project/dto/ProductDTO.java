package com.project.dto;

import com.project.entity.Product;
import java.util.List;
import java.util.stream.Collectors;

public class ProductDTO {
    private Long id;
    private String name;
    private String description;
    private Double price = 0.0;
    private Integer stock = 0;
    private String imageUrl;
    private List<Long> categoryIds; // AJOUT : Liste des IDs de catégories
    private Long primaryCategoryId; // AJOUT : ID de la catégorie principale

    public ProductDTO() {
    }

    public ProductDTO(Long id, String name) {
        this.id = id;
        this.name = name;
    }

    public ProductDTO(Long id, String name, String description, Double price, Integer stock, String imageUrl) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.price = price;
        this.stock = stock;
        this.imageUrl = imageUrl;
    }

    // NOUVEAU : Constructeur complet avec categoryIds
    public ProductDTO(Long id, String name, String description, Double price, Integer stock, String imageUrl, List<Long> categoryIds, Long primaryCategoryId) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.price = price;
        this.stock = stock;
        this.imageUrl = imageUrl;
        this.categoryIds = categoryIds;
        this.primaryCategoryId = primaryCategoryId;
    }

    public static ProductDTO fromEntity(Product product) {
        ProductDTO productDTO = new ProductDTO();
        productDTO.setId(product.getId());
        productDTO.setName(product.getName());
        productDTO.setPrice(product.getPrice());
        productDTO.setDescription(product.getDescription());
        productDTO.setStock(product.getStock());
        productDTO.setImageUrl(product.getImageUrl());
        
        // AJOUT : Extraire les IDs de catégories
        if (product.getCategories() != null && !product.getCategories().isEmpty()) {
            productDTO.setCategoryIds(
                product.getCategories().stream()
                    .map(category -> category.getId())
                    .collect(Collectors.toList())
            );
            // Première catégorie comme catégorie principale
            productDTO.setPrimaryCategoryId(product.getCategories().get(0).getId());
        }
        
        return productDTO;
    }

    // Getters et Setters existants...
    
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public Double getPrice() {
        return price;
    }

    public void setPrice(Double price) {
        this.price = price;
    }

    public Integer getStock() {
        return stock;
    }

    public void setStock(Integer stock) {
        this.stock = stock;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    // NOUVEAUX Getters et Setters
    public List<Long> getCategoryIds() {
        return categoryIds;
    }

    public void setCategoryIds(List<Long> categoryIds) {
        this.categoryIds = categoryIds;
    }

    public Long getPrimaryCategoryId() {
        return primaryCategoryId;
    }

    public void setPrimaryCategoryId(Long primaryCategoryId) {
        this.primaryCategoryId = primaryCategoryId;
    }
}
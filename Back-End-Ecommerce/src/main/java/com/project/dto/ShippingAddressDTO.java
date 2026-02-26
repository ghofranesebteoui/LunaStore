package com.project.dto;

import com.project.entity.ShippingAddress;

public class ShippingAddressDTO {

    private Long id;
    private String streetAddress;
    private String city;
    private String state;
    private String zipCode;
    private String country;

    public ShippingAddressDTO() {}

    // MÉTHODE MAGIQUE QUI MANQUAIT → À REMETTRE OBLIGATOIREMENT
    public static ShippingAddressDTO fromEntity(ShippingAddress entity) {
        if (entity == null) {
            return null;
        }
        ShippingAddressDTO dto = new ShippingAddressDTO();
        dto.setId(entity.getId());
        dto.setStreetAddress(entity.getStreetAddress());
        dto.setCity(entity.getCity());
        dto.setState(entity.getState());
        dto.setZipCode(entity.getZipCode());
        dto.setCountry(entity.getCountry());
        return dto;
    }

    // Getters & Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getStreetAddress() { return streetAddress; }
    public void setStreetAddress(String streetAddress) { this.streetAddress = streetAddress; }

    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }

    public String getState() { return state; }
    public void setState(String state) { this.state = state; }

    public String getZipCode() { return zipCode; }
    public void setZipCode(String zipCode) { this.zipCode = zipCode; }

    public String getCountry() { return country; }
    public void setCountry(String country) { this.country = country; }
}
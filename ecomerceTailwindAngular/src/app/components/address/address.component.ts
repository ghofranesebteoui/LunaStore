import { Component, Inject, PLATFORM_ID } from '@angular/core';
import { Address } from '../../models/address.model';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AddressService } from '../../services/address.service';
import { ApiResponse } from '../../models/api.response';
import { isPlatformBrowser } from '@angular/common';
interface AddressFormControls {
  streetAddress: any;
  city: any;
  state: any;
  zipCode: any;
  country: any;
}
@Component({
  selector: 'app-address',
  standalone: false,
  templateUrl: './address.component.html',
  styleUrls: ['./address.component.css']
})
export class AddressComponent {
  addresses: Address[] = [];
  addressForm: FormGroup;
  showAddModal = false;
  showEditModal = false;
  isEditMode = false;
  currentAddressId: number | null = null;
  errorMessage: string | null = null;
  isLoading = false;

  private token: string | null = null;

  constructor(
    private addressService: AddressService,
    private fb: FormBuilder,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    if (isPlatformBrowser(this.platformId)) {
      this.token = localStorage.getItem('token');
    }

    this.addressForm = this.fb.group({
      streetAddress: ['', [Validators.required, Validators.minLength(3)]],
      city: ['', [Validators.required, Validators.minLength(2)]],
      state: ['', [Validators.required, Validators.minLength(2)]],
      zipCode: ['', [Validators.required, Validators.pattern(/^\d{4,5}$/)]],
      country: ['Tunisie', [Validators.required, Validators.minLength(2)]]
    });
  }

  get f() {
    return this.addressForm.controls as { [key in keyof AddressFormControls]: any };
  }

  ngOnInit(): void {
    this.loadAddresses();
  }

  loadAddresses(): void {
    if (!this.token) {
      this.errorMessage = 'Veuillez vous connecter pour voir vos adresses.';
      return;
    }

    this.addressService.getAllAddressesForUser(this.token).subscribe({
      next: (res) => {
        this.addresses = res.data || [];
        this.errorMessage = null;
      },
      error: () => {
        this.errorMessage = 'Impossible de charger vos adresses.';
      }
    });
  }

  openAddAddressModal(): void {
    this.isEditMode = false;
    this.currentAddressId = null;
    this.addressForm.reset({ country: 'Tunisie' });
    this.showAddModal = true;
  }

  openEditAddressModal(address: Address): void {
    this.isEditMode = true;
    this.currentAddressId = address.id;
    this.addressForm.patchValue(address);
    this.showEditModal = true;
  }

  closeModal(): void {
    this.showAddModal = false;
    this.showEditModal = false;
    this.isEditMode = false;
    this.currentAddressId = null;
    this.addressForm.reset({ country: 'Tunisie' });
    this.errorMessage = null;
    this.isLoading = false;
  }

  saveAddress(): void {
  if (this.addressForm.invalid || !this.token || this.isLoading) return;

  this.isLoading = true;

  // CORRECTION ICI : on transforme zipCode en nombre
  const addressData: Address = {
    ...this.addressForm.value,
    zipCode: Number(this.addressForm.value.zipCode)  // ← FORCER EN NOMBRE
  };

  console.log('Données envoyées corrigées →', addressData); // Tu verras zipCode: 1000 (number)

  const request$ = this.isEditMode && this.currentAddressId
    ? this.addressService.updateAddress(this.currentAddressId, addressData, this.token!)
    : this.addressService.addAddress(addressData, this.token!);

  request$.subscribe({
    next: (res) => {
      if (res.status === true) {
        this.closeModal();
        this.loadAddresses();
      } else {
        this.errorMessage = res.message || 'Erreur lors de l’enregistrement.';
      }
      this.isLoading = false;
    },
    error: (err) => {
      console.error('Erreur complète:', err);
      this.errorMessage = 'Erreur serveur. Vérifiez les logs backend.';
      this.isLoading = false;
    }
  });
}
  deleteAddress(addressId: number): void {
    if (!confirm('Voulez-vous vraiment supprimer cette adresse ?') || !this.token) return;

    this.addressService.deleteAddress(addressId, this.token).subscribe({
      next: (res) => {
        if (res.status === true) {
          this.loadAddresses();
        } else {
          this.errorMessage = res.message || 'Impossible de supprimer l’adresse.';
        }
      },
      error: () => this.errorMessage = 'Erreur lors de la suppression.'
    });
  }
}
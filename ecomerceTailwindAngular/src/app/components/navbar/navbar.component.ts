import { Component, OnInit, Inject, HostListener, PLATFORM_ID } from '@angular/core';
import { Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent implements OnInit {
  userName = '';
  cartCount = 0;
  searchQuery = '';
  isDropdownOpen = false;

  constructor(
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.userName = localStorage.getItem('userName') || 'Invité';
      this.cartCount = Number(localStorage.getItem('cartCount')) || 0;
    }
  }

  isLoggedIn(): boolean {
    return isPlatformBrowser(this.platformId) ? !!localStorage.getItem('token') : false;
  }

  logout(): void {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem('token');
      localStorage.removeItem('userName');
      localStorage.removeItem('cartCount');
      this.cartCount = 0;
      this.userName = '';
      this.isDropdownOpen = false;
      this.router.navigate(['/sign-in']);
    }
  }

  isHomePage(): boolean {
    return this.router.url === '/' || this.router.url === '/home';
  }

  isLoginPage(): boolean { return this.router.url.includes('/sign-in'); }
  isSignupPage(): boolean { return this.router.url.includes('/sign-up'); }

  toggleDropdown(): void {
    this.isDropdownOpen = !this.isDropdownOpen;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('li.relative')) {
      this.isDropdownOpen = false;
    }
  }

  onSearch(): void {
    if (this.searchQuery.trim()) {
      this.router.navigate(['/search'], { queryParams: { q: this.searchQuery } });
      this.searchQuery = '';
    }
  }
}
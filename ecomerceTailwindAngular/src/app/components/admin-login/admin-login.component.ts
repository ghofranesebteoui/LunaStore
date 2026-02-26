import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-admin-login',
  standalone: false,
  templateUrl: './admin-login.component.html',
  styleUrls: ['./admin-login.component.css']
})
export class AdminLoginComponent implements OnInit {
  username: string = '';
  password: string = '';
  errorMessage: string = '';
  isLoading: boolean = false;

  constructor(private router: Router) {}

  ngOnInit(): void {
    // Check if already logged in - use the same token key as in admin.component.ts
    const token = localStorage.getItem('token'); // Changed from 'adminToken' to 'token'
    if (token) {
      // Prevent loop by checking current route
      if (this.router.url !== '/admin-home') {
        this.router.navigate(['/admin-home']);
      }
    }
  }

  /**
   * Handle login action with validation and error handling
   */
  onLogin(): void {
    // Reset error message
    this.errorMessage = '';

    // Validate inputs
    if (!this.username || !this.password) {
      this.errorMessage = 'Veuillez remplir tous les champs.';
      return;
    }

    // Trim whitespace
    this.username = this.username.trim();
    this.password = this.password.trim();

    // Show loading state
    this.isLoading = true;

    // Simulate API call delay (remove in production with real API)
    setTimeout(() => {
      if (this.username === 'admin' && this.password === 'admin123') {
        // Login successful
        this.handleSuccessfulLogin();
      } else {
        // Invalid credentials
        this.handleFailedLogin();
      }
      this.isLoading = false;
    }, 500);
  }

  /**
   * Handle successful login
   */
  private handleSuccessfulLogin(): void {
    // Store admin token using the same key as admin.component.ts
    const mockToken = this.generateMockToken();
    localStorage.setItem('token', mockToken); // Changed from 'adminToken' to 'token'
    localStorage.setItem('userName', this.username); // Changed from 'adminUsername' to 'userName'
    localStorage.setItem('loginTime', new Date().toISOString());

    // Show success message (optional)
    console.log('Login successful!');

    // Use replaceUrl to prevent back button issues
    this.router.navigate(['/admin-home'], { replaceUrl: true });
  }

  /**
   * Handle failed login
   */
  private handleFailedLogin(): void {
    this.errorMessage = 'Nom d\'utilisateur ou mot de passe incorrect.';
    
    // Clear password field for security
    this.password = '';

    // Log failed attempt (in production, send to backend)
    console.warn('Failed login attempt:', {
      username: this.username,
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Generate a mock token for demonstration
   * In production, this should come from your backend API
   */
  private generateMockToken(): string {
    const timestamp = new Date().getTime();
    const randomString = Math.random().toString(36).substring(2);
    return `admin_${timestamp}_${randomString}`;
  }

  /**
   * Clear error message when user starts typing
   */
  onInputChange(): void {
    if (this.errorMessage) {
      this.errorMessage = '';
    }
  }
}
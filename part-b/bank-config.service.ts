import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

export interface BankConfig {
  bankId: string;
  theme: { primaryColor: string; logoUrl: string; fontFamily: string };
  features: Record<string, boolean>;
  onboarding: { steps: Array<{ type: string; required: boolean; [key: string]: unknown }> };
  validation: Record<string, Array<{ type: string; value?: string | number; message?: string }>>;
  layout: { sections: Array<{ type: string; props?: Record<string, unknown> }> };
}

@Injectable({ providedIn: 'root' })
export class BankConfigService {
  private config!: BankConfig;

  constructor(private http: HttpClient) {}

  /**
   * Resolves bank ID from subdomain/tenant header, then loads and caches
   * that bank's config. Call this in an APP_INITIALIZER before bootstrap
   * so the config is ready before any component reads it.
   */
  async loadConfig(bankId: string): Promise<void> {
    this.config = await firstValueFrom(
      this.http.get<BankConfig>(`/api/bank-config/${bankId}`)
    );
    this.applyTheme();
  }

  private applyTheme(): void {
    const root = document.documentElement;
    root.style.setProperty('--primary-color', this.config.theme.primaryColor);
    root.style.setProperty('--font-family', this.config.theme.fontFamily);
  }

  getConfig(): BankConfig {
    return this.config;
  }

  isFeatureEnabled(key: string): boolean {
    return !!this.config?.features?.[key];
  }
}

import { Directive, Input, TemplateRef, ViewContainerRef, OnInit } from '@angular/core';
import { BankConfigService } from './bank-config.service';

/**
 * Structural directive to show/hide UI per bank feature flag.
 * Usage: <button *appFeatureFlag="'loans'">Apply for Loan</button>
 */
@Directive({
  selector: '[appFeatureFlag]'
})
export class FeatureFlagDirective implements OnInit {
  @Input('appFeatureFlag') featureKey!: string;

  constructor(
    private templateRef: TemplateRef<unknown>,
    private viewContainer: ViewContainerRef,
    private bankConfig: BankConfigService
  ) {}

  ngOnInit(): void {
    const enabled = this.bankConfig.isFeatureEnabled(this.featureKey);
    this.viewContainer.clear();
    if (enabled) {
      this.viewContainer.createEmbeddedView(this.templateRef);
    }
  }
}

import { AbstractControl, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';

export interface ValidationRuleConfig {
  type: 'required' | 'pattern' | 'minLength' | 'maxLength';
  value?: string | number;
  message?: string;
}

/**
 * Converts a bank's declarative validation config into Angular ValidatorFns.
 * This is what lets each bank enforce different rules (BVN format,
 * phone format, min age, etc.) without touching component code.
 */
export function buildValidators(rules: ValidationRuleConfig[]): ValidatorFn[] {
  return rules.map((rule) => {
    switch (rule.type) {
      case 'required':
        return Validators.required;
      case 'pattern':
        return Validators.pattern(rule.value as string);
      case 'minLength':
        return Validators.minLength(rule.value as number);
      case 'maxLength':
        return Validators.maxLength(rule.value as number);
      default:
        return (_: AbstractControl): ValidationErrors | null => null;
    }
  });
}

import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectionStrategy
} from '@angular/core';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { TransactionService, Transaction } from './transaction.service';

@Component({
  selector: 'app-transactions',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <input
      (input)="searchTerm$.next($event.target.value)"
      placeholder="Search"
    />

    <div *ngIf="errorMessage">{{ errorMessage }}</div>

    <div *ngFor="let t of filteredTransactions; trackBy: trackByCategory">
      {{ t.category }} - {{ t.amount }}
    </div>
  `
})
export class TransactionsComponent implements OnInit, OnDestroy {
  transactions: Transaction[] = [];
  filteredTransactions: Transaction[] = [];
  errorMessage = '';

  searchTerm$ = new Subject<string>();
  private sub = new Subscription();

  constructor(private transactionService: TransactionService) {}

  ngOnInit(): void {
    // Load data, clone into filteredTransactions so it's not the same
    // array reference as `transactions` (state handling fix)
    this.sub.add(
      this.transactionService.getTransactions().subscribe({
        next: (data) => {
          this.transactions = data;
          this.filteredTransactions = [...data];
        },
        error: () => {
          this.errorMessage = 'Failed to load transactions. Please try again.';
        }
      })
    );

    // Debounced, case-insensitive search (performance fix)
    this.sub.add(
      this.searchTerm$
        .pipe(debounceTime(250), distinctUntilChanged())
        .subscribe((value) => {
          const term = value.trim().toLowerCase();
          this.filteredTransactions = this.transactions.filter((t) =>
            t.category.toLowerCase().includes(term)
          );
        })
    );
  }

  trackByCategory(index: number, t: Transaction): string {
    return t.id ?? `${t.category}-${index}`;
  }

  ngOnDestroy(): void {
    // Subscription fix — prevent memory leak
    this.sub.unsubscribe();
  }
}

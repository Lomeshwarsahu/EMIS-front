import { CommonModule, Location } from '@angular/common';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { Subscription } from 'rxjs';
import { ApiService } from 'src/app/service/api.service';
import { MdDetailComponent, MdStart, MdTab } from './md-detail.component';
import { MdColumn, MdListComponent } from './md-list.component';

type Tab = 'overview' | 'equipment' | MdTab;

/** An opened table. Earlier ones stay in the page, hidden, so Back shows them with the same search, filters, page and scroll. */
interface MdView {
  step: number;
  tab: Tab;
  start: MdStart;
}

const YEAR_KEY = 'mdDashboardYear';
const MAX_VIEWS = 10;

/** One read-only page for the MD: cards, filters and one table (directorate summary, Indent, Tender, PO, Finance, Equipment List or Equipment Warranty). */
@Component({
  selector: 'app-md-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, MdDetailComponent, MdListComponent],
  templateUrl: './md-dashboard.component.html',
  styleUrls: ['../../component/Suppliers/supplier-po-pages.shared.css', './md-dashboard.component.css'],
})
export class MdDashboardComponent implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly toastr = inject(ToastrService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private summarySub?: Subscription;
  private paramsSub?: Subscription;

  readonly tabs: { key: Tab; label: string }[] = [
    { key: 'overview', label: 'Directorate Summary' }, { key: 'indent', label: 'Indent' }, { key: 'tender', label: 'Tender' }, { key: 'po', label: 'PO' }, { key: 'finance', label: 'Finance' },
    { key: 'equipment', label: 'Equipment List (all years)' }, { key: 'warranty', label: 'Equipment Warranty (all years)' },
  ];
  readonly equipmentColumns: MdColumn[] = [
    { key: 'ItemName', label: 'Equipment', type: 'link' }, { key: 'ItemCode', label: 'Item Code' }, { key: 'IndentQty', label: 'Indent Qty', type: 'number' },
    { key: 'PoQty', label: 'PO Qty', type: 'number' }, { key: 'Installed', label: 'Installed Qty', type: 'number' },
    { key: 'Consignees', label: 'Consignees', type: 'number' }, { key: 'Active', label: 'In Warranty', type: 'number' },
    { key: 'Soon', label: 'Expiring Soon', type: 'number' }, { key: 'Expired', label: 'Expired', type: 'number' }, { key: 'NoDate', label: 'No Date', type: 'number' },
  ];
  readonly noFilters = {};
  tab: Tab = 'overview';
  step = 0;
  views: MdView[] = [];
  ready = false; // the default year is known
  years: { financial_year_id: number; year: string }[] = [];
  yearId = 0;
  summary: { Tenders: number; Directorates: any[] } | null = null;
  total: Record<string, number> = {};

  ngOnInit(): void {
    this.paramsSub = this.route.queryParamMap.subscribe(params => this.show(params));
    this.api.get('Reports/GetFinancialYear').subscribe({
      next: (years: any) => {
        this.years = years ?? [];
        // Financial year runs April to March.
        const now = new Date();
        const start = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
        const saved = sessionStorage.getItem(YEAR_KEY);
        this.yearId = saved !== null ? Number(saved) : this.years.find(y => y.year === `${start}-${start + 1}`)?.financial_year_id ?? 0;
        this.reload();
      },
      error: () => {
        this.toastr.error('Failed to load financial years. Showing all years.');
        this.reload();
      },
    });
  }

  ngOnDestroy(): void {
    this.summarySub?.unsubscribe();
    this.paramsSub?.unsubscribe();
  }

  /** Shows a table, already filtered by the card or directorate that was clicked. */
  open(tab: Tab, start: MdStart = {}): void {
    const step = this.step + 1;
    this.views = this.views.filter(v => v.step < step);
    this.router.navigate([], { relativeTo: this.route, queryParams: { show: tab, step, ...start } });
  }

  back(): void {
    this.location.back();
  }

  yearChanged(): void {
    sessionStorage.setItem(YEAR_KEY, String(this.yearId));
    this.reload();
  }

  /** The address says which table is open, so the browser's Back, Forward and Refresh work. */
  private show(params: ParamMap): void {
    const step = Number(params.get('step')) || 0;
    const tab = this.tabs.find(t => t.key === params.get('show'))?.key ?? 'overview';
    if (this.views.find(v => v.step === step)?.tab !== tab) {
      const start: MdStart = {
        directorateId: Number(params.get('directorateId')) || undefined,
        itemId: Number(params.get('itemId')) || undefined,
        pending: (params.get('pending') as MdStart['pending']) ?? undefined,
      };
      this.views = [...this.views.filter(v => v.step < step), { step, tab, start }].slice(-MAX_VIEWS);
    }
    this.step = step;
    this.tab = tab;
  }

  /** Who has this equipment, with the warranty of each. */
  openEquipment(row: any): void {
    if (row.Installed) this.open('warranty', { itemId: row.ItemId });
    else this.toastr.info('This equipment is not installed at any consignee.');
  }

  reload(): void {
    this.ready = true;
    this.summarySub?.unsubscribe();
    this.summary = null;
    this.summarySub = this.api.get('MDDashboard/summary', { params: { yearId: this.yearId } }).subscribe({
      next: (res: any) => {
        const total: Record<string, number> = {};
        for (const row of res.Directorates) {
          for (const [key, value] of Object.entries(row)) {
            if (typeof value === 'number') total[key] = (total[key] ?? 0) + value;
          }
        }
        this.total = total;
        this.summary = res;
      },
      error: (err: any) => this.toastr.error(err.error?.message || 'Failed to load the summary.'),
    });
  }
}

import { Directive, ElementRef, inject, OnDestroy, ViewChild } from '@angular/core';
import { PageEvent } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { ToastrService } from 'ngx-toastr';
import { debounceTime, distinctUntilChanged, finalize, Subject, Subscription } from 'rxjs';
import * as XLSX from 'xlsx';
import { ApiService } from 'src/app/service/api.service';

const DATE_TEXT = /^(\d{2}[/-]\d{2}[/-]\d{4}|\d{4}-\d{2}-\d{2})/;

/** Sortable yyyy-MM-dd from dd/MM/yyyy, dd-MM-yyyy or ISO text; '' when it is not a usable date. */
function dateKey(value: unknown): string {
  const text = String(value ?? '').trim();
  const dmy = /^(\d{2})[/-](\d{2})[/-](\d{4})/.exec(text);
  const iso = dmy ? `${dmy[3]}-${dmy[2]}-${dmy[1]}` : /^\d{4}-\d{2}-\d{2}/.exec(text)?.[0] ?? '';
  // A typing mistake such as year 2917 must not come first as "latest".
  return iso && Number(iso.slice(0, 4)) <= new Date().getFullYear() + 1 ? iso : '';
}

/** Report rows with the newest `key` date first; rows with the same date keep the API order. */
export function latestFirst(rows: any, key: string): any {
  return (Array.isArray(rows) ? [...rows] : []).sort((a, b) => dateKey(b[key]).localeCompare(dateKey(a[key])));
}

/** Connects a grid's sort; date text such as 03/09/2025 is sorted by date, not letter by letter. */
export function connectSort(source: MatTableDataSource<any>, sort: MatSort | undefined): void {
  source.sortingDataAccessor = (row, column) => {
    const value = row[column];
    if (typeof value !== 'string') return value ?? '';
    if (DATE_TEXT.test(value.trim())) return dateKey(value);
    return value.trim() !== '' && !isNaN(Number(value)) ? Number(value) : value.toLowerCase();
  };
  source.sort = sort ?? null;
}

/** Blank date boxes mean "no date filter": the report APIs need both dates, so the whole period is sent. */
export function dateRange(from?: string | null, to?: string | null): { fromDate: string; toDate: string } {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return { fromDate: from || '2000-01-01', toDate: to || today };
}

/**
 * Base for the large reports: the API (`[PagedReport]`) sends one page at a time.
 * Search and sort cover every row; Excel asks for the full list.
 */
@Directive()
export abstract class PagedReport implements OnDestroy {
  private readonly reportApi = inject(ApiService);
  private readonly reportToastr = inject(ToastrService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected abstract readonly endpoint: string;
  protected abstract readonly fileName: string;
  protected abstract filters(): Record<string, string | number>;
  protected abstract gridColumns(): string[];

  @ViewChild(MatSort) sort?: MatSort;
  readonly dataSource = new MatTableDataSource<any>([]);
  loading = false;
  exporting = false;
  totalCount = 0;
  pageIndex = 0;
  pageSize = 50;

  private searchText = '';
  private readonly search$ = new Subject<string>();
  private readonly searchSub = this.search$.pipe(debounceTime(400), distinctUntilChanged()).subscribe(text => {
    this.searchText = text;
    this.loadData();
  });
  private pageSub?: Subscription;
  private exportSub?: Subscription;

  ngOnDestroy(): void {
    this.searchSub.unsubscribe();
    this.pageSub?.unsubscribe();
    this.exportSub?.unsubscribe();
  }

  /** Opened, or a filter, the search or the sort changed: start from the first page. */
  loadData(): void {
    this.pageIndex = 0;
    this.fetchPage();
  }

  onPage(event: PageEvent): void {
    this.pageIndex = event.pageIndex;
    this.pageSize = event.pageSize;
    this.fetchPage();
  }

  onSearch(event: Event): void {
    this.search$.next((event.target as HTMLInputElement).value.trim());
  }

  private params(page: number): Record<string, string | number> {
    const params: Record<string, string | number> = { ...this.filters(), page, rows: this.pageSize };
    if (this.searchText) params['search'] = this.searchText;
    if (this.sort?.direction) {
      params['sortBy'] = this.sort.active;
      params['sortDir'] = this.sort.direction;
    }
    return params;
  }

  private fetchPage(): void {
    this.pageSub?.unsubscribe(); // a newer filter replaces the running request
    this.loading = true;
    const offset = this.pageIndex * this.pageSize;
    this.pageSub = this.reportApi.get(this.endpoint, { params: this.params(this.pageIndex + 1) }).subscribe({
      next: (res: any) => {
        this.totalCount = res?.TotalCount ?? 0;
        this.dataSource.data = (res?.Items ?? []).map((row: any, i: number) => ({ ...row, sno: offset + i + 1 }));
        this.loading = false;
      },
      error: (err: any) => {
        this.totalCount = 0;
        this.dataSource.data = [];
        this.loading = false;
        this.reportToastr.error(err.error?.message || 'Error fetching data');
      },
    });
  }

  exportToExcel(): void {
    this.exporting = true;
    this.exportSub = this.reportApi.get(this.endpoint, { params: this.params(0) })
      .pipe(finalize(() => (this.exporting = false))).subscribe({
        next: (rows: any) => {
          const book = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(book, this.buildSheet(rows ?? []), 'Data');
          XLSX.writeFile(book, `${this.fileName}.xlsx`);
        },
        error: (err: any) => this.reportToastr.error(err.error?.message || 'Export failed'),
      });
  }

  /** Same columns and headings as the grid. */
  buildSheet(rows: any[]): XLSX.WorkSheet {
    const columns = this.gridColumns();
    const heading = (column: string) =>
      this.host.nativeElement.querySelector(`th.mat-column-${column}`)?.textContent?.trim() || column;
    return XLSX.utils.aoa_to_sheet([
      columns.map(heading),
      ...rows.map((row, i) => columns.map(column => (column === 'sno' ? i + 1 : this.exportValue(row, column) ?? ''))),
    ]);
  }

  /** Override when a column shows a different field than its name. */
  protected exportValue(row: any, column: string): unknown {
    return row[column];
  }
}

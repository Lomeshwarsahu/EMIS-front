import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/service/api.service';
import { debounceTime, distinctUntilChanged, finalize, Subject, Subscription } from 'rxjs';
import * as XLSX from 'xlsx';
import { MaterialModule } from 'src/app/material-module';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { SupplierPageSkeletonComponent } from '../../component/Suppliers/supplier-page-skeleton/supplier-page-skeleton.component';

/** One row of `Reports/po-summary-consignee-ho` (field names as sent by the API). */
export interface PoSummaryConsigneeHoDTO {
  sno: number;
  outward_no?: string;
  potype?: string;
  po_no?: string;
  podate?: string;
  name?: string;
  item_code_as_per_tender?: string;
  item_name?: string;
  DBStart_Name_En?: string;
  location_name?: string;
  po_qty?: number;
  supply_qty?: number;
  received_qty?: number;
  Install_qty?: number;
  Eqp_Type?: string;
}

@Component({
  selector: 'app-po-summary-consignee-ho',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MaterialModule,
    MatSortModule,
    MatPaginatorModule,
    MatTableModule,
    SupplierPageSkeletonComponent,
  ],
  templateUrl: './po-summary-consignee-ho.component.html',
  styleUrls: [
    '../../component/Suppliers/supplier-po-pages.shared.css',
    './po-summary-consignee-ho.component.css'
  ],
})
export class PoSummaryConsigneeHoComponent implements OnInit, OnDestroy {
  Yearlist: any[] = [];
  Diectoratelist: any[] = [];
  selectedYear: any;
  selectedDirectorate: any;
  rows: PoSummaryConsigneeHoDTO[] = [];
  loading = false;
  exporting = false;

  /** Server-side paging: each call fetches only the rows of the current page. */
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

  @ViewChild('sort') sort?: MatSort;

  /** Grid order; also the Excel columns. */
  private readonly columns: [keyof PoSummaryConsigneeHoDTO, string][] = [
    ['sno', 'S.No'], ['outward_no', 'Outward No'], ['potype', 'PO Type'], ['po_no', 'PO No'], ['podate', 'PO Date'],
    ['name', 'Supplier Name'], ['item_code_as_per_tender', 'Item Code'], ['item_name', 'Item Name'],
    ['DBStart_Name_En', 'District'], ['location_name', 'Location'], ['po_qty', 'PO Qty'], ['supply_qty', 'Supply Qty'],
    ['received_qty', 'Received Qty'], ['Install_qty', 'Install Qty'], ['Eqp_Type', 'Eqp Type'],
  ];
  readonly displayedColumns: string[] = this.columns.map(([key]) => key);

  constructor(private api: ApiService, public toastr: ToastrService) {}

  ngOnInit() {
    this.GetYearsList();
    this.GetDiectorate();
    this.loadData();
  }

  ngOnDestroy() {
    this.searchSub.unsubscribe();
    this.pageSub?.unsubscribe();
    this.exportSub?.unsubscribe();
  }

  GetYearsList() {
    this.api.get(`Reports/GetFinancialYear`).subscribe({
      next: (res: any) => {
        this.Yearlist = res;
      },
      error: (err: any) => {
        console.error(err);
      },
    });
  }

  GetDiectorate() {
    this.api.get(`Reports/GetDiectorate`).subscribe({
      next: (res: any) => {
        this.Diectoratelist = res;
      },
      error: (err: any) => {
        console.error(err);
      },
    });
  }

  onSearch(event: Event) {
    this.search$.next((event.target as HTMLInputElement).value.trim());
  }

  onPage(event: PageEvent) {
    this.pageIndex = event.pageIndex;
    this.pageSize = event.pageSize;
    this.fetchPage();
  }

  /** A filter, the search or the sort changed: start again from the first page. */
  loadData() {
    this.pageIndex = 0;
    this.fetchPage();
  }

  private params(page: number): Record<string, string | number> {
    const params: Record<string, string | number> = {
      financialYearId: this.selectedYear || 0,
      directorateId: this.selectedDirectorate || 0,
      page,
      pageSize: this.pageSize,
    };
    if (this.searchText) params['search'] = this.searchText;
    if (this.sort?.direction) {
      params['sortBy'] = this.sort.active;
      params['sortDir'] = this.sort.direction;
    }
    return params;
  }

  private fetchPage() {
    this.pageSub?.unsubscribe(); // a newer filter replaces the running request
    this.loading = true;
    const offset = this.pageIndex * this.pageSize;
    this.pageSub = this.api.get('Reports/po-summary-consignee-ho', { params: this.params(this.pageIndex + 1) }).subscribe({
      next: (res: any) => {
        this.totalCount = res?.TotalCount ?? 0;
        this.rows = (res?.Items ?? []).map((row: PoSummaryConsigneeHoDTO, i: number) => ({ ...row, sno: offset + i + 1 }));
        this.loading = false;
      },
      error: (err: any) => {
        this.totalCount = 0;
        this.rows = [];
        this.loading = false;
        this.toastr.error(err.error?.message || 'Error fetching data');
        console.error('Error fetching data:', err);
      },
    });
  }

  /** Excel has every matching row, so it asks the API for the full list (page 0). */
  exportToExcel() {
    this.exporting = true;
    this.exportSub = this.api.get('Reports/po-summary-consignee-ho', { params: this.params(0) })
      .pipe(finalize(() => (this.exporting = false))).subscribe({
        next: (rows: any) => {
          const book = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(book, this.buildSheet(rows ?? []), 'Data');
          XLSX.writeFile(book, 'POSummaryConsigneeHO.xlsx');
        },
        error: (err: any) => this.toastr.error(err.error?.message || 'Export failed'),
      });
  }

  buildSheet(rows: PoSummaryConsigneeHoDTO[]): XLSX.WorkSheet {
    return XLSX.utils.aoa_to_sheet([
      this.columns.map(([, label]) => label),
      ...rows.map((row, i) => this.columns.map(([key]) => (key === 'sno' ? i + 1 : row[key] ?? ''))),
    ]);
  }
}

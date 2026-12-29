import { CommonModule, DatePipe } from '@angular/common';
import { Component, ChangeDetectorRef, ViewChild } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { ToastrService } from 'ngx-toastr';
import { NgbCollapseModule } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/service/api.service';
import { CollapseModule } from 'src/app/collapse';
import { MatTableExporterDirective, MatTableExporterModule } from 'mat-table-exporter';
import { MaterialModule } from 'src/app/material-module';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatOptionModule } from '@angular/material/core';
import { MatSelectModule } from '@angular/material/select';
import { SupplierPageSkeletonComponent } from '../../component/Suppliers/supplier-page-skeleton/supplier-page-skeleton.component';
import { Subscription } from 'rxjs';
import { connectSort, latestFirst } from '../report-grid';

@Component({
  selector: 'app-tender-wise-po-details',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    NgSelectModule,
    MaterialModule,
    MatSortModule,
    MatPaginatorModule,
    MatTableModule,
    MatTableExporterModule,
    CollapseModule,
    NgbCollapseModule,
    MatSelectModule,
    MatOptionModule,
    SupplierPageSkeletonComponent,
  ],
  templateUrl: './tender-wise-po-details.component.html',
  styleUrls: [
    '../../component/Suppliers/supplier-po-pages.shared.css',
    './tender-wise-po-details.component.css'
  ],
})
export class TenderWisePoDetailsComponent {
  tenderList: any[] = [];
  selectedTenderId: string = '';
  dispatchData: any[] = [];
  dataSource!: MatTableDataSource<any>;
  loading: boolean = false;

  // The grid is created after loading, so these connect when it appears.
  @ViewChild('paginator') set paginator(value: MatPaginator | undefined) { this.dataSource.paginator = value ?? null; }
  @ViewChild('exporter') exporter?: MatTableExporterDirective;
  @ViewChild('sort') set sort(value: MatSort | undefined) { connectSort(this.dataSource, value); }

  displayedColumns: string[] = [
    'sno', 'facility_aut_name', 'supplier_name', 'tender_no', 'tender_date',
    'pono', 'POdate', 'contract_date', 'contract_end_date', 'poqty',
    'Supplyqty', 'receiptQTY', 'insqty', 'basic_rate',
    'percentage', 'single_unit_price', 'item_code_as_per_tender', 'item_name'
  ];

  constructor(
    private api: ApiService,
    public toastr: ToastrService,
    private cdr: ChangeDetectorRef
  ) {
    this.dataSource = new MatTableDataSource<any>([]);
  }

  ngOnInit() {
    this.loadTenders();
    this.loadData();
  }

  loadTenders() {
    this.api.get('Reports/GetTenders').subscribe({
      next: (res: any) => {
        this.tenderList = res || [];
      },
      error: (err: any) => {
        console.error('Error loading tenders:', err);
      },
    });
  }

  private request?: Subscription;

  loadData() {
    this.loading = true;
    const apiUrl = `Reports/tender-wise-po-details?tenderId=${this.selectedTenderId || 0}`;

    this.request?.unsubscribe(); // a newer filter replaces the running request

    this.request = this.api.get(apiUrl).subscribe({
      next: (res: any) => {
        this.dispatchData = latestFirst(res, 'POdate').map((item: any, index: number) => ({
          ...item,
          sno: index + 1,
        }));
        this.dataSource.data = this.dispatchData;
        this.cdr.detectChanges();
        this.loading = false;
      },
      error: (err: any) => {
        this.loading = false;
        this.toastr.error(err.error?.message || 'Error fetching data');
        console.error('Error fetching data:', err);
      },
    });
  }

  applyTextFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
  }

  exportToExcel() {
    this.exporter?.exportTable('xlsx', {
      fileName: 'TenderWisePODetails',
      sheet: 'Data',
      Props: { Author: 'cgmsc' },
    });
  }
}

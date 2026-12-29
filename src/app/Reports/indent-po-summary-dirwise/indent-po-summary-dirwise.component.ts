import { CommonModule } from '@angular/common';
import { Component, ViewChild } from '@angular/core';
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
import { MatRadioModule } from '@angular/material/radio';
import { IndentPOSummaryDirwiseDTO } from 'src/app/Model/models';
import { SupplierPageSkeletonComponent } from '../../component/Suppliers/supplier-page-skeleton/supplier-page-skeleton.component';
import { catchError, forkJoin, map, of, Subscription, throwError } from 'rxjs';
import { connectSort, latestFirst } from '../report-grid';

@Component({
  selector: 'app-indent-po-summary-dirwise',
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
    MatRadioModule,
    CollapseModule,
    NgbCollapseModule,
    SupplierPageSkeletonComponent,
  ],
  templateUrl: './indent-po-summary-dirwise.component.html',
  styleUrls: [
    '../../component/Suppliers/supplier-po-pages.shared.css',
    './indent-po-summary-dirwise.component.css',
  ],
})
export class IndentPoSummaryDirwiseComponent {
  Yearlist: any[] = [];
  Diectoratelist: any[] = [];
  selectedYear: any;
  selectedDirectorate: any;

  dmeData: IndentPOSummaryDirwiseDTO[] = [];
  dhsData: IndentPOSummaryDirwiseDTO[] = [];
  dmeDataSource = new MatTableDataSource<IndentPOSummaryDirwiseDTO>([]);
  dhsDataSource = new MatTableDataSource<IndentPOSummaryDirwiseDTO>([]);
  loading: boolean = false;

  @ViewChild('dmePaginator') set dmePaginator(value: MatPaginator | undefined) { this.dmeDataSource.paginator = value ?? null; }
  @ViewChild('dmeSort') set dmeSort(value: MatSort | undefined) { connectSort(this.dmeDataSource, value); }
  @ViewChild('dhsPaginator') set dhsPaginator(value: MatPaginator | undefined) { this.dhsDataSource.paginator = value ?? null; }
  @ViewChild('dhsSort') set dhsSort(value: MatSort | undefined) { connectSort(this.dhsDataSource, value); }

  displayedColumns: string[] = [
    'sno',
    'indent_year',
    'Indent_Letter_no',
    'IndentDT',
    'po_no',
    'podate',
    'item_code_as_per_tender',
    'item_name',
    'eqtype',
    'Indent_Qty',
    'poqty',
    'no_of_consignee',
  ];

  private request?: Subscription;

  constructor(
    private api: ApiService,
    public toastr: ToastrService,
  ) {}

  ngOnInit() {
    this.GetYearsList();
    this.GetDiectorate();
    this.loadData();
  }

  GetYearsList() {
    this.api.get('Reports/GetFinancialYear').subscribe({
      next: (res: any) => { this.Yearlist = res; },
      error: (err: any) => { console.error(err); },
    });
  }

  GetDiectorate() {
    this.api.get('Reports/GetDiectorate').subscribe({
      next: (res: any) => { this.Diectoratelist = res; },
      error: (err: any) => { console.error(err); },
    });
  }

  applyTextFilter(event: Event, source: 'dme' | 'dhs') {
    const filterValue = (event.target as HTMLInputElement).value;
    if (source === 'dme') {
      this.dmeDataSource.filter = filterValue.trim().toLowerCase();
    } else {
      this.dhsDataSource.filter = filterValue.trim().toLowerCase();
    }
  }

  loadData() {
    this.loading = true;
    this.request?.unsubscribe(); // a newer filter replaces the running request
    this.request = forkJoin([this.rows(12), this.rows(5)]).subscribe({
      next: ([dme, dhs]) => {
        this.dmeData = this.dmeDataSource.data = dme;
        this.dhsData = this.dhsDataSource.data = dhs;
        this.loading = false;
      },
      error: (err: any) => {
        this.loading = false;
        this.toastr.error(err.error?.message || 'Error fetching data');
      },
    });
  }

  private rows(directorateId: number) {
    return this.api.get(`Reports/GetIndentPOSummaryDirwise?directorateId=${directorateId}&financialYearId=${this.selectedYear || 0}`).pipe(
      // 404 = this directorate has no rows for the year; the other table must still show.
      catchError((err: any) => (err.status === 404 ? of([]) : throwError(() => err))),
      map((res: any) => latestFirst(res, 'podate').map((item: any, index: number) => ({ ...item, sno: index + 1 }))),
    );
  }

  exportToExcel(exporter: MatTableExporterDirective, section: 'dme' | 'dhs') {
    exporter.exportTable('xlsx', {
      fileName: `IndentPOSummaryDirwise_${section.toUpperCase()}`,
      sheet: 'Data',
      Props: { Author: 'cgmsc' },
    });
  }
}

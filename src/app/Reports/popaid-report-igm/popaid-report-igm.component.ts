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
import { MatRadioModule } from '@angular/material/radio';
import { SupplierPageSkeletonComponent } from '../../component/Suppliers/supplier-page-skeleton/supplier-page-skeleton.component';
import { DateInputDirective } from '../../directives/date-input.directive';
import { Subscription } from 'rxjs';
import { connectSort, dateRange, latestFirst } from '../report-grid';

@Component({
  selector: 'app-popaid-report-igm',
  standalone: true,
  imports: [DateInputDirective, 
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
    MatRadioModule,
    SupplierPageSkeletonComponent,
  ],
  templateUrl: './popaid-report-igm.component.html',
  styleUrls: [
    '../../component/Suppliers/supplier-po-pages.shared.css',
    './popaid-report-igm.component.css'
  ],
})
export class PopaidReportIgmComponent {
  fromDate: string = '';
  toDate: string = '';
  poType: string = 'All';
  dispatchData: any[] = [];
  dataSource!: MatTableDataSource<any>;
  loading: boolean = false;

  // The grid is created after loading, so these connect when it appears.
  @ViewChild('paginator') set paginator(value: MatPaginator | undefined) { this.dataSource.paginator = value ?? null; }
  @ViewChild('exporter') exporter?: MatTableExporterDirective;
  @ViewChild('sort') set sort(value: MatSort | undefined) { connectSort(this.dataSource, value); }

  displayedColumns: string[] = [
    'sno', 'poNo', 'poDate', 'outwardNo', 'supplierName', 'sanctionDate',
    'grossAmount', 'totalDeduction', 'totalAddition', 'chequeAmount',
    'aidNo', 'chequeDate', 'budgetName', 'poType'
  ];

  constructor(
    private api: ApiService,
    public toastr: ToastrService,
    private cdr: ChangeDetectorRef
  ) {
    this.dataSource = new MatTableDataSource<any>([]);
  }

  ngOnInit() {
    this.loadData();
  }

  private request?: Subscription;

  loadData() {
    const { fromDate, toDate } = dateRange(this.fromDate, this.toDate);
    this.loading = true;
    const apiUrl = `Reports/popaid-report-igm?poType=${this.poType}&fromDate=${fromDate}&toDate=${toDate}`;

    this.request?.unsubscribe(); // a newer filter replaces the running request

    this.request = this.api.get(apiUrl).subscribe({
      next: (res: any) => {
        this.dispatchData = latestFirst(res, 'chequeDate').map((item: any, index: number) => ({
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
      fileName: 'POPaidReportIGM',
      sheet: 'Data',
      Props: { Author: 'cgmsc' },
    });
  }
}

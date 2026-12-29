import { CommonModule } from '@angular/common';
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
import { ActivatedRoute } from '@angular/router';
import { Location } from '@angular/common';
import { SupplierPageSkeletonComponent } from '../../component/Suppliers/supplier-page-skeleton/supplier-page-skeleton.component';
import { Subscription } from 'rxjs';
import { connectSort } from '../report-grid';

@Component({
  selector: 'app-indent-report-pocell',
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
    SupplierPageSkeletonComponent,
  ],
  templateUrl: './indent-report-pocell.component.html',
  styleUrls: [
    '../../component/Suppliers/supplier-po-pages.shared.css',
    './indent-report-pocell.component.css'
  ],
})
export class IndentReportPocellComponent {
  indentConsolidationId: number = 0;
  dispatchData: any[] = [];
  dataSource = new MatTableDataSource<any>([]);
  loading: boolean = false;
  headerInfo: any = {};

  // The grid is created after loading, so these connect when it appears.
  @ViewChild('paginator') set paginator(value: MatPaginator | undefined) { this.dataSource.paginator = value ?? null; }
  @ViewChild('exporter') exporter?: MatTableExporterDirective;
  @ViewChild('sort') set sort(value: MatSort | undefined) { connectSort(this.dataSource, value); }

  displayedColumns: string[] = [
    'sno', 'location', 'current_stock', 'pipeline', 'item',
    'indent_qty', 'estimated_cost', 'supplier', 'rate_contract', 'tender_status'
  ];

  constructor(
    private api: ApiService,
    public toastr: ToastrService,
    private cdr: ChangeDetectorRef,
    private route: ActivatedRoute,
    private location: Location,
  ) {}

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      this.indentConsolidationId = params['indentConsolidationId']
        ? Number(params['indentConsolidationId'])
        : 0;
      if (this.indentConsolidationId) {
        this.loadData();
      }
    });
  }

  private request?: Subscription;

  loadData() {
    this.loading = true;
    this.request?.unsubscribe(); // a newer filter replaces the running request
    this.request = this.api.get(`Reports/indent-report-pocell?indentConsolidationId=${this.indentConsolidationId}`).subscribe({
      next: (res: any) => {
        const data = Array.isArray(res) ? res : (res?.data || []);
        this.dispatchData = data.map((item: any, index: number) => ({
          ...item,
          sno: index + 1,
        }));
        this.dataSource.data = this.dispatchData;
        if (this.dispatchData.length > 0) {
          this.headerInfo = res?.header || this.dispatchData[0];
        }
        this.cdr.detectChanges();
        this.loading = false;
      },
      error: (err: any) => {
        this.loading = false;
        this.toastr.error(err.error?.message || 'Error loading data');
        console.error(err);
      },
    });
  }

  goBack() {
    this.location.back();
  }

  applyTextFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
  }

  exportToExcel() {
    this.exporter?.exportTable('xlsx', {
      fileName: 'IndentReportPOCell',
      sheet: 'Data',
      Props: { Author: 'cgmsc' },
    });
  }
}

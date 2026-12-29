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
import { Router } from '@angular/router';
import { OpeningStockSummaryDTO } from 'src/app/Model/models';
import { SupplierPageSkeletonComponent } from '../../component/Suppliers/supplier-page-skeleton/supplier-page-skeleton.component';
import { Subscription } from 'rxjs';
import { connectSort } from '../report-grid';

@Component({
  selector: 'app-opening-stock-summary',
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
  templateUrl: './opening-stock-summary.component.html',
  styleUrls: [
    '../../component/Suppliers/supplier-po-pages.shared.css',
    './opening-stock-summary.component.css'
  ],
})
export class OpeningStockSummaryComponent {
  directoratelist: any[] = [];
  selectedDirectorate: any;
  dispatchData: OpeningStockSummaryDTO[] = [];
  dataSource = new MatTableDataSource<OpeningStockSummaryDTO>([]);
  loading: boolean = false;

  // The grid is created after loading, so these connect when it appears.
  @ViewChild('paginator') set paginator(value: MatPaginator | undefined) { this.dataSource.paginator = value ?? null; }
  @ViewChild('exporter') exporter?: MatTableExporterDirective;
  @ViewChild('sort') set sort(value: MatSort | undefined) { connectSort(this.dataSource, value); }

  displayedColumns: string[] = [
    'sno',
    'user_name',
    'nos',
  ];

  constructor(
    private api: ApiService,
    public toastr: ToastrService,
    private cdr: ChangeDetectorRef,
    private router: Router,
  ) {}

  ngOnInit() {
    this.loadDirectorates();
    this.loadData();
  }

  loadDirectorates() {
    this.api.get('Reports/GetDiectorate').subscribe({
      next: (res: any) => {
        this.directoratelist = res;
      },
      error: (err: any) => {
        console.error(err);
      },
    });
  }

  private request?: Subscription;

  loadData() {
    this.loading = true;
    // No directorate selected: omit the param so the API default applies (blank fails int binding).
    const query = this.selectedDirectorate ? `?directorateId=${this.selectedDirectorate}` : '';
    this.request?.unsubscribe(); // a newer filter replaces the running request
    this.request = this.api.get(`Reports/opening-stock-summary${query}`).subscribe({
      next: (res: any) => {
        this.dispatchData = (res || []).map(
          (item: OpeningStockSummaryDTO, index: number) => ({
            ...item,
            sno: index + 1,
          }),
        );
        this.dataSource.data = this.dispatchData;
        this.cdr.detectChanges();
        this.loading = false;
      },
      error: (err: any) => {
        this.loading = false;
        console.error(err);
        this.toastr.error(err.error?.message || 'Failed to load data.');
      },
    });
  }

  openDrillDown(element: OpeningStockSummaryDTO) {
    this.router.navigate(['/reports/opening-stock-drilldown'], {
      queryParams: {
        userId: element.user_id,
        directorateId: this.selectedDirectorate,
      },
    });
  }

  applyTextFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
  }

  exportToExcel() {
    this.exporter?.exportTable('xlsx', {
      fileName: 'OpeningStockSummary',
      sheet: 'Data',
      Props: { Author: 'cgmsc' },
    });
  }
}

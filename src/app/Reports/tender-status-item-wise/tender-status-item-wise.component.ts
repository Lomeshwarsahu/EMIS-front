import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ChangeDetectorRef, ViewChild } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { ToastrService } from 'ngx-toastr';
import { NgxSpinnerService } from 'ngx-spinner';
import { NgbCollapseModule } from '@ng-bootstrap/ng-bootstrap';
import { CollapseModule } from 'src/app/collapse';
import { MatTableExporterDirective, MatTableExporterModule } from 'mat-table-exporter';
import { MaterialModule } from 'src/app/material-module';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { Router, ActivatedRoute } from '@angular/router';
import { ApiService } from 'src/app/service/api.service';
import { SupplierPageSkeletonComponent } from 'src/app/component/Suppliers/supplier-page-skeleton/supplier-page-skeleton.component';
import { debounceTime, distinctUntilChanged, Subject, Subscription } from 'rxjs';
import { connectSort, latestFirst } from '../report-grid';

@Component({
  selector: 'app-tender-status-item-wise',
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
  templateUrl: './tender-status-item-wise.component.html',
  styleUrls: [
    '../../component/Suppliers/supplier-po-pages.shared.css',
    './tender-status-item-wise.component.css'
  ],
})
export class TenderStatusItemWiseComponent implements OnInit {
  searchText: string = '';
  reportData: any[] = [];
  dataSource!: MatTableDataSource<any>;
  loading: boolean = false;

  // The grid is created after loading, so these connect when it appears.
  @ViewChild('paginator') set paginator(value: MatPaginator | undefined) { this.dataSource.paginator = value ?? null; }
  @ViewChild('exporter') exporter?: MatTableExporterDirective;
  @ViewChild('sort') set sort(value: MatSort | undefined) { connectSort(this.dataSource, value); }

  displayedColumns: string[] = [
    'sno', 'tender_id', 'tender_no', 'item_code', 'item_name',
    'tender_date', 'end_date', 'final_status', 'item_id', 'csid'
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

  readonly search$ = new Subject<string>();
  private readonly searchSub = this.search$.pipe(debounceTime(400), distinctUntilChanged()).subscribe(() => this.loadData());
  private request?: Subscription;

  ngOnDestroy() {
    this.searchSub.unsubscribe();
  }

  loadData() {
    this.loading = true;
    this.request?.unsubscribe(); // a newer filter replaces the running request
    this.request = this.api.get(`Reports/tender-status-item-wise?itemId=${encodeURIComponent(this.searchText.trim())}`)
      .subscribe({
        next: (res: any) => {
          this.reportData = latestFirst(res, 'tender_date').map((item: any, index: number) => ({
            ...item,
            sno: index + 1,
          }));
          this.dataSource.data = this.reportData;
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

  exportToExcel() {
    this.exporter?.exportTable('xlsx', {
      fileName: 'TenderStatusItemWise',
      sheet: 'Data',
      Props: { Author: 'cgmsc' },
    });
  }
}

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
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { IndentPoTenderSummaryDTO } from 'src/app/Model/models';
import { SupplierPageSkeletonComponent } from '../../component/Suppliers/supplier-page-skeleton/supplier-page-skeleton.component';
import { Subscription } from 'rxjs';
import { connectSort } from '../report-grid';

@Component({
  selector: 'app-indent-po-tender-summary',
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
    RouterModule,
    SupplierPageSkeletonComponent,
  ],
  templateUrl: './indent-po-tender-summary.component.html',
  styleUrls: [
    '../../component/Suppliers/supplier-po-pages.shared.css',
    './indent-po-tender-summary.component.css'
  ],
})
export class IndentPoTenderSummaryComponent {
  Yearlist: any = [];
  yearId: number = 0;
  dispatchData: IndentPoTenderSummaryDTO[] = [];
  dataSource!: MatTableDataSource<IndentPoTenderSummaryDTO>;
  loading: boolean = false;

  // The grid is created after loading, so these connect when it appears.
  @ViewChild('paginator') set paginator(value: MatPaginator | undefined) { this.dataSource.paginator = value ?? null; }
  @ViewChild('exporter') exporter?: MatTableExporterDirective;
  @ViewChild('sort') set sort(value: MatSort | undefined) { connectSort(this.dataSource, value); }

  displayedColumns: string[] = [
    'sno', 'user_name', 'noscountItem', 'NoofEqIndent',
    'NoofEqPO', 'NoofEqBal', 'netvalue', 'grossvalue', 'NoEQLivInTender'
  ];

  constructor(
    private api: ApiService,
    public toastr: ToastrService,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.dataSource = new MatTableDataSource<IndentPoTenderSummaryDTO>([]);
  }

  ngOnInit() {
    this.GetYearsList();
    this.loadData();
  }

  GetYearsList() {
    this.api.get(`GenerateNasti/Getyear`).subscribe({
      next: (res: any) => {
        this.Yearlist = res;
      },
      error: (err: any) => {
        console.error(err);
      },
    });
  }

  private request?: Subscription;

  loadData() {
    this.loading = true;
    this.request?.unsubscribe(); // a newer filter replaces the running request
    this.request = this.api.get(`Reports/indentpotendersummary?financialYearId=${this.yearId || 0}`).subscribe({
      next: (res: any) => {
        this.dispatchData = res.map((item: IndentPoTenderSummaryDTO, index: number) => ({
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

  navigateToDrilldown(userId: number, flag: string) {
    this.router.navigate(['/reports/indent-po-tender-summary-drilldown'], {
      queryParams: { userId, flag, yearId: this.yearId },
    });
  }

  applyTextFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
  }

  exportToExcel() {
    this.exporter?.exportTable('xlsx', {
      fileName: 'IndentPoTenderSummary',
      sheet: 'Summary',
      Props: { Author: 'cgmsc' },
    });
  }
}

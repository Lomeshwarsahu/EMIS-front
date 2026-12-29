import { CommonModule } from '@angular/common';
import { Component, ChangeDetectorRef, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/service/api.service';
import { MatTableExporterDirective, MatTableExporterModule } from 'mat-table-exporter';
import { MaterialModule } from 'src/app/material-module';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { IndentItemSummaryDTO } from 'src/app/Model/models';
import { SupplierPageSkeletonComponent } from '../../component/Suppliers/supplier-page-skeleton/supplier-page-skeleton.component';
import { Subscription } from 'rxjs';
import { connectSort } from '../report-grid';

@Component({
  selector: 'app-cmho-po-summary',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MaterialModule,
    MatSortModule,
    MatPaginatorModule,
    MatTableModule,
    MatTableExporterModule,
    SupplierPageSkeletonComponent,
  ],
  templateUrl: './cmho-po-summary.component.html',
  styleUrls: [
    '../../component/Suppliers/supplier-po-pages.shared.css',
    './cmho-po-summary.component.css'
  ],
})
export class CmhoPoSummaryComponent {
  Yearlist: any[] = [];
  Itemlist: any[] = [];
  selectedYear: any;
  selectedItem: any;
  summaryData: IndentItemSummaryDTO[] = [];
  dataSource!: MatTableDataSource<IndentItemSummaryDTO>;
  loading: boolean = false;
  totalQuantity: number = 0;
  totalPOValue: number = 0;

  // The grid is created after loading, so these connect when it appears.
  @ViewChild('paginator') set paginator(value: MatPaginator | undefined) { this.dataSource.paginator = value ?? null; }
  @ViewChild('exporter') exporter?: MatTableExporterDirective;
  @ViewChild('sort') set sort(value: MatSort | undefined) { connectSort(this.dataSource, value); }

  displayedColumns: string[] = [
    'sno', 'Code', 'ItemName', 'Quantity',
    'BasicRate', 'Percentage', 'SingleUnitPrice', 'TotalPOValue'
  ];

  constructor(
    private api: ApiService,
    public toastr: ToastrService,
    private cdr: ChangeDetectorRef,
    private router: Router
  ) {
    this.dataSource = new MatTableDataSource<IndentItemSummaryDTO>([]);
  }

  ngOnInit() {
    this.GetYearsList();
    this.GetItemsList();
    this.loadData();
  }

  GetYearsList() {
    this.api.get(`Reports/GetFinancialYear`).subscribe({
      next: (res: any) => {
        this.Yearlist = res || [];
      },
      error: (err: any) => {
        console.error(err);
      },
    });
  }

  GetItemsList() {
    this.api.get(`Reports/items/5`).subscribe({
      next: (res: any) => {
        this.Itemlist = res || [];
      },
      error: (err: any) => {
        console.error(err);
      },
    });
  }

  private request?: Subscription;

  loadData() {
    this.loading = true;
    const financialYearId = this.selectedYear || 0;
    const itemCode = this.selectedItem || '';

    this.request?.unsubscribe(); // a newer filter replaces the running request

    this.request = this.api.get(`Reports/po-summary?financialYearId=${financialYearId}&directorateId=5&itemCode=${itemCode}`)
      .subscribe({
        next: (res: any) => {
          // The API has no item filter; the dropdown text is "<item code>-<item name>".
          const rows = (res || []).filter((r: any) => !this.selectedItem || String(this.selectedItem).startsWith(`${String(r.CODE ?? '').trim()}-`));
          this.summaryData = rows.map((item: any, index: number) => ({
            sno: index + 1,
            Code: item.Code ?? item.code ?? item.CODE ?? '',
            ItemName: item.ItemName ?? item.itemName ?? item.item_name ?? item.ITEM_NAME ?? '',
            Quantity: item.Quantity ?? item.quantity ?? 0,
            BasicRate: item.BasicRate ?? item.basicRate ?? item.basic_rate ?? 0,
            Percentage: item.Percentage ?? item.percentage ?? 0,
            SingleUnitPrice: item.SingleUnitPrice ?? item.singleUnitPrice ?? item.single_unit_price ?? 0,
            TotalPOValue: item.TotalPOValue ?? item.totalPOValue ?? item.totalPOvalue ?? item.totalPoValue ?? item.total_po_value ?? 0,
          }));
          this.dataSource.data = this.summaryData;
          this.calcTotals();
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

  calcTotals() {
    this.totalQuantity = this.summaryData.reduce((sum, item) => sum + (Number(item.Quantity) || 0), 0);
    this.totalPOValue = this.summaryData.reduce((sum, item) => sum + (Number(item.TotalPOValue) || 0), 0);
  }

  onQuantityClick(element: IndentItemSummaryDTO) {
    this.router.navigate(['/reports/cmho-po-summary-drilldown'], {
      queryParams: {
        finYrId: this.selectedYear,
        itemCode: element.Code,
      },
    });
  }

  exportToExcel() {
    this.exporter?.exportTable('xlsx', {
      fileName: 'CMHOPOSummary',
      sheet: 'Data',
      Props: { Author: 'cgmsc' },
    });
  }
}

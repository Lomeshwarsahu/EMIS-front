import { CommonModule } from '@angular/common';
import { Component, ChangeDetectorRef, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/service/api.service';
import { MatTableExporterDirective, MatTableExporterModule } from 'mat-table-exporter';
import { MaterialModule } from 'src/app/material-module';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { IndentDetailsDTO } from 'src/app/Model/models';
import { SupplierPageSkeletonComponent } from '../../component/Suppliers/supplier-page-skeleton/supplier-page-skeleton.component';
import { Subscription } from 'rxjs';
import { connectSort, latestFirst } from '../report-grid';

export interface PoSummaryDirectorateDrilldownDTO extends IndentDetailsDTO {
  DistrictName?: string;
}

@Component({
  selector: 'app-po-summary-directorate-drilldown',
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
  templateUrl: './po-summary-directorate-drilldown.component.html',
  styleUrls: [
    '../../component/Suppliers/supplier-po-pages.shared.css',
    './po-summary-directorate-drilldown.component.css'
  ],
})
export class PoSummaryDirectorateDrilldownComponent {
  finYrId!: string;
  itemCode!: string;
  directorateId!: string;
  showAllItems: boolean = false;
  drillData: PoSummaryDirectorateDrilldownDTO[] = [];
  dataSource!: MatTableDataSource<PoSummaryDirectorateDrilldownDTO>;
  loading: boolean = false;

  // The grid is created after loading, so these connect when it appears.
  @ViewChild('paginator') set paginator(value: MatPaginator | undefined) { this.dataSource.paginator = value ?? null; }
  @ViewChild('exporter') exporter?: MatTableExporterDirective;
  @ViewChild('sort') set sort(value: MatSort | undefined) { connectSort(this.dataSource, value); }

  displayedColumns: string[] = [
    'sno', 'LocationName', 'DistrictName', 'Code', 'ItemName', 'OutwardNo', 'PoDate',
    'Quantity', 'BasicRate', 'Percentage', 'SingleUnitPrice', 'TotalPOValue',
    'SupplierName', 'MobileNo', 'TenderNo', 'Status'
  ];

  constructor(
    private api: ApiService,
    public toastr: ToastrService,
    private cdr: ChangeDetectorRef,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.dataSource = new MatTableDataSource<PoSummaryDirectorateDrilldownDTO>([]);
  }

  ngOnInit() {
    this.route.queryParams.subscribe((params) => {
      this.finYrId = params['finYrId'] || '';
      this.itemCode = params['itemCode'] || '';
      this.directorateId = params['directorateId'] || '';
      this.loadData();
    });
  }

  private request?: Subscription;

  loadData() {
    this.loading = true;

    let url = `Reports/po-summary-detail?finYrId=${this.finYrId || 0}&directorateId=${this.directorateId || 0}`;
    if (!this.showAllItems && this.itemCode) {
      url += `&itemCode=${this.itemCode}`;
    }

    this.request?.unsubscribe(); // a newer filter replaces the running request

    this.request = this.api.get(url).subscribe({
      next: (res: any) => {
        this.drillData = latestFirst(res, 'po_date').map((item: any, index: number) => ({
          sno: index + 1,
          LocationName: item.LocationName ?? item.locationName ?? item.location_name ?? '',
          Code: item.Code ?? item.code ?? item.CODE ?? '',
          ItemName: item.ItemName ?? item.itemName ?? item.item_name ?? item.ITEM_NAME ?? '',
          OutwardNo: item.OutwardNo ?? item.outwardNo ?? item.outward_no ?? item.OUTWARD_NO ?? '',
          PoDate: item.PoDate ?? item.poDate ?? item.po_date ?? '',
          Quantity: item.Quantity ?? item.quantity ?? 0,
          BasicRate: item.BasicRate ?? item.basicRate ?? item.basic_rate ?? 0,
          Percentage: item.Percentage ?? item.percentage ?? 0,
          SingleUnitPrice: item.SingleUnitPrice ?? item.singleUnitPrice ?? item.single_unit_price ?? 0,
          TotalPOValue: item.TotalPOValue ?? item.totalPOValue ?? item.totalPoValue ?? item.total_po_value ?? 0,
          SupplierName: item.SupplierName ?? item.supplierName ?? item.supplier_name ?? item.SUPPLIER_NAME ?? '',
          MobileNo: item.MobileNo ?? item.mobileNo ?? item.mobile_no ?? '',
          TenderNo: item.TenderNo ?? item.tenderNo ?? item.tender_no ?? item.TENDER_NO ?? '',
          Status: item.Status ?? item.status ?? item.STATUS ?? '',
        }));
        this.dataSource.data = this.drillData;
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

  onShowAllToggle() {
    this.loadData();
  }

  goBack() {
    this.router.navigate(['/reports/po-summary-directorate']);
  }

  exportToExcel() {
    this.exporter?.exportTable('xlsx', {
      fileName: 'POSummaryDirectorateDrilldown',
      sheet: 'Data',
      Props: { Author: 'cgmsc' },
    });
  }
}

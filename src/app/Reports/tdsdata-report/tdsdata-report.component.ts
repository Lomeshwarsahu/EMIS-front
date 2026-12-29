import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { ChangeDetectorRef, ViewChild } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { NgSelectComponent, NgSelectModule } from '@ng-select/ng-select';
import { NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from 'ngx-toastr';
import { NgbCollapseModule } from '@ng-bootstrap/ng-bootstrap';

import { ApiService } from 'src/app/service/api.service';
import { CollapseModule } from 'src/app/collapse';
import { NgForm } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { MatTableExporterModule } from 'mat-table-exporter';
import { MaterialModule } from 'src/app/material-module';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { Router } from '@angular/router';
declare var bootstrap: any;
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { MatOptionModule } from '@angular/material/core';
import { MatDialogModule } from '@angular/material/dialog';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ChequePaymentSummaryDTO } from 'src/app/Model/models';
import { DateInputDirective } from '../../directives/date-input.directive';
import { Subscription } from 'rxjs';
import { connectSort, dateRange, latestFirst } from '../report-grid';

@Component({
  selector: 'app-tdsdata-report',
  standalone: true,
  imports: [DateInputDirective, 
    NgSelectModule,
    CommonModule,
    FormsModule,
    CollapseModule,
    NgbCollapseModule,
    ReactiveFormsModule,
    MatTabsModule,
    MaterialModule,
    MatSortModule,
    MatPaginatorModule,
    MatTableModule,
    MatDialogModule,
    MatSelectModule,
    MatOptionModule,
    MatTableExporterModule,
  ],
  templateUrl: './tdsdata-report.component.html',
  styleUrls: ['../../component/Suppliers/supplier-po-pages.shared.css', './tdsdata-report.component.css'],
})
export class TDSdataReportComponent {
  Fromdt: any;
  Todt: any;
  poType: any; //1;

  dispatchData: ChequePaymentSummaryDTO[] = [];
  dataSource = new MatTableDataSource<any>([]);
  private request?: Subscription;
  @ViewChild('paginator') set paginator(value: MatPaginator | undefined) { this.dataSource.paginator = value ?? null; }
  @ViewChild('sort') set sort(value: MatSort | undefined) { connectSort(this.dataSource, value); }
  displayedColumns: string[] = [
    'sno',
    'PaidMonth',
    'OutwardNo',
    'PoNo',
    'PoDate',
    'SupplierName',
    'SupGst',
    'ChequeNo',
    'ChequeDt',
    'ChequeAmt',
    'AdminCharges',
    'GrossWithAdmiChareges',
    'TotalStDeductionIGST',
    'TotalStDeductionCGST',
    'TotalStDeductionSGST',
    'TotalStDeduction194Q',
    'TotalStDeduction',
    'Penalties',
    'TotalAddition',
    'WitheldAmt',
    'BudgetName',
    'EwayBilldt',
    'TranDt',
  ];

  constructor(
    private spinner: NgxSpinnerService,
    private api: ApiService,
    public toastr: ToastrService,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private sanitizer: DomSanitizer,
    private cd: ChangeDetectorRef,
  ) {
    this.dataSource = new MatTableDataSource<any>([]);
  }

  ngOnInit() {
    this.GetTenderSupplierData();
  }

  formatDate(date: any) {
    if (!date) return '';

    const d = new Date(date);
    const year = d.getFullYear();
    const month = ('0' + (d.getMonth() + 1)).slice(-2);
    const day = ('0' + d.getDate()).slice(-2);

    return `${day}-${month}-${year}`;
  }
  // https://localhost:7036/api/GMFI/GetSupplierDispatchReport?poType=ID&startDate=2025-04-23&endDate=2026-07-12
  GetTenderSupplierData() {
    try {
      this.spinner.show();

      // let params: any = {
      //   potype: this.poType
      // };

      // ✅ ADD DATE ONLY IF PRESENT
      // if (this.Fromdt && this.Todt) {
      //   params.fromDate = this.formatDate(this.Fromdt);
      //   params.toDate = this.formatDate(this.Todt);
      // }

      const { fromDate, toDate } = dateRange(this.Fromdt, this.Todt);
// https://localhost:7036/api/GMFI/GetPaymentStatusGrid?fromDate=2025-07-31&toDate=2026-06-16
      // 3. Dynamic API Query string path composition
      const endpointUrl = `GMFI/GetPaymentStatusGrid?fromDate=${fromDate}&toDate=${toDate}`;

      // const queryUrl = `SupplierDispatch/GetSupplierDispatchReport?poType=${this.selectedPoType}&startDate=${this.startDateVal}&endDate=${this.endDateVal}`;
      // this.api.get('GMFI/GetSupplierDispatchReport?', { params }).subscribe(
      this.request?.unsubscribe(); // a newer filter replaces the running request
    this.request = this.api.get(endpointUrl).subscribe(
        (res: any) => {
          this.dispatchData = latestFirst(res, 'ChequeDt').map((item: any, index: number) => ({
            ...item,
            sno: index + 1,
          }));
          this.dataSource.data = this.dispatchData;

          this.cdr.detectChanges();
          this.spinner.hide();
        },
        (error: any) => {
          this.spinner.hide();
          console.log('Error fetching data:', error.message);
        },
      );
    } catch (err: any) {
      this.spinner.hide();
      console.log(err);
    }
  }
  // GetTenderSupplierData() {
  //   debugger
  //   try {
  //     this.spinner.show();
  //     const params = {
  //       potype: this.poType,
  //        fromDate: this.formatDate(this.Fromdt),
  //       toDate: this.formatDate(this.Todt)
  //       // fromDate: this.Fromdt,
  //       // toDate: this.Todt,
  //     };
  //     this.api.get('Contract/FinanceRep/PaymentUnionReport?', { params }).subscribe(
  //       (res: any) => {
  //         this.dispatchData = latestFirst(res, 'ChequeDt').map(
  //           (item: PaymentPOWiseDTO, index: number) => ({
  //             ...item,
  //             sno: index + 1,
  //           }),
  //         );
  //         console.log('PaymentPOWiseDTO=:', this.dispatchData);
  //         this.dataSource.data = this.dispatchData;
  //         this.dataSource.paginator = this.paginator;
  //         this.dataSource.sort = this.sort;
  //         this.cdr.detectChanges();
  //         this.spinner.hide();
  //       },
  //       (error: { message: any }) => {
  //         this.spinner.hide();
  //         console.log('Error fetching data:', JSON.stringify(error.message));
  //         // alert(`Error fetching data: ${JSON.stringify(error.message)}`);
  //       },
  //     );
  //   } catch (err: any) {
  //     this.spinner.hide();

  //     console.log(err);
  //     // throw err;
  //   }
  // }
  applyTextFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
  }
  onButtonClick(poid: any) {
    return;
    this.router.navigate(['/InstallationDetails'], {
      queryParams: { poId: poid },
    });
    // InstallationDetails
    // alert(poid)
    // InstallationDetails
  }
  onCategoryChange() {
    this.poType;
    // force UI refresh
    this.cd.detectChanges();
  }
}

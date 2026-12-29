import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { NgxSpinnerService } from 'ngx-spinner';
import { NgbCollapseModule } from '@ng-bootstrap/ng-bootstrap';
import { CollapseModule } from 'src/app/collapse';
import { MaterialModule } from 'src/app/material-module';
import { MatSortModule } from '@angular/material/sort';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { Router, ActivatedRoute } from '@angular/router';
import { ApiService } from 'src/app/service/api.service';
import { SupplierPageSkeletonComponent } from 'src/app/component/Suppliers/supplier-page-skeleton/supplier-page-skeleton.component';
import { PagedReport } from '../report-grid';

@Component({
  selector: 'app-report-indent-po-details',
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
    CollapseModule,
    NgbCollapseModule,
    SupplierPageSkeletonComponent,
  ],
  templateUrl: './report-indent-po-details.component.html',
  styleUrls: [
    '../../component/Suppliers/supplier-po-pages.shared.css',
    './report-indent-po-details.component.css'
  ],
})
export class ReportIndentPoDetailsComponent extends PagedReport implements OnInit {
  protected readonly endpoint = 'Reports/report-indent-po-details';
  protected readonly fileName = 'ReportIndentPODetails';
  Yearlist: any[] = [];
  Itemlist: any[] = [];
  Diectoratelist: any[] = [];
  Userlist: any[] = [];
  selectedYear: any;
  selectedItem: any;
  selectedDirectorate: any;
  selectedUser: any;

  displayedColumns: string[] = [
    'sno', 'user_name', 'location', 'item_code', 'item_name',
    'indent_date', 'indent_year', 'tender_no', 'supplier_name',
    'po_no', 'po_date', 'po_year', 'po_qty', 'rate', 'total'
  ];

  constructor(private api: ApiService) {
    super();
  }

  ngOnInit() {
    this.GetYearsList();
    this.GetItems();
    this.GetDiectorate();
    this.loadData();
  }

  GetYearsList() {
    this.api.get(`Reports/GetFinancialYear`).subscribe({
      next: (res: any) => {
        this.Yearlist = res;
      },
      error: (err: any) => {
        console.error(err);
      },
    });
  }

  GetItems() {
    this.api.get(`Reports/GetItems`).subscribe({
      next: (res: any) => {
        this.Itemlist = res || [];
      },
      error: (err: any) => {
        console.error(err);
      },
    });
  }

  GetDiectorate() {
    this.api.get(`Reports/GetDiectorate`).subscribe({
      next: (res: any) => {
        this.Diectoratelist = res;
      },
      error: (err: any) => {
        console.error(err);
      },
    });
  }

  onDirectorateChange() {
    this.selectedUser = null;
    this.Userlist = [];
    if (this.selectedDirectorate) {
      this.api.get(`Reports/GetUsers?directorateId=${this.selectedDirectorate}`).subscribe({
        next: (res: any) => {
          this.Userlist = res || [];
        },
        error: (err: any) => {
          console.error(err);
        },
      });
    }
  }

  protected filters() {
    return {
      financialYearId: this.selectedYear || 0,
      directorateId: this.selectedDirectorate || 0,
      itemId: this.selectedItem || 0,
      userId: this.selectedUser || 0,
    };
  }

  protected gridColumns() {
    return this.displayedColumns;
  }
}

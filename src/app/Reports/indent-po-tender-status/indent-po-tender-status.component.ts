import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { NgbCollapseModule } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/service/api.service';
import { CollapseModule } from 'src/app/collapse';
import { MaterialModule } from 'src/app/material-module';
import { MatSortModule } from '@angular/material/sort';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { MatOptionModule } from '@angular/material/core';
import { MatSelectModule } from '@angular/material/select';
import { SupplierPageSkeletonComponent } from '../../component/Suppliers/supplier-page-skeleton/supplier-page-skeleton.component';
import { PagedReport } from '../report-grid';

@Component({
  selector: 'app-indent-po-tender-status',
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
    MatSelectModule,
    MatOptionModule,
    SupplierPageSkeletonComponent,
  ],
  templateUrl: './indent-po-tender-status.component.html',
  styleUrls: [
    '../../component/Suppliers/supplier-po-pages.shared.css',
    './indent-po-tender-status.component.css'
  ],
})
export class IndentPoTenderStatusComponent extends PagedReport implements OnInit {
  protected readonly endpoint = 'Reports/indentpotenderstatus';
  protected readonly fileName = 'IndentPoTenderStatus';
  Yearlist: any = [];
  Diectoratelist: any = [];
  Districtslist: any = [];
  selectedYear: any;
  selectedDirectorate: any;
  selectedDistrict: any;
  searchBy: string = '';

  displayedColumns: string[] = [
    'sno', 'user_name', 'year', 'consolidated_date', 'description',
    'item_code_as_per_tender', 'item_name', 'location_name', 'indentQTY',
    'POYear', 'po_date', 'po_no', 'POQTY', 'BalancePO', 'supplier_name',
    'tender_no', 'basic_rate', 'dispatchQTY', 'installedQTY'
  ];

  constructor(private api: ApiService) {
    super();
  }

  ngOnInit() {
    this.GetYearsList();
    this.GetDiectorate();
    this.GetDistricts();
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

  GetDistricts() {
    this.api.get(`Reports/GetDistricts`).subscribe({
      next: (res: any) => {
        this.Districtslist = res;
      },
      error: (err: any) => {
        console.error(err);
      },
    });
  }

  protected filters() {
    return {
      directorateId: this.selectedDirectorate || 0,
      financialYearId: this.selectedYear || 0,
      districtId: this.selectedDistrict || 0,
      searchBy: this.searchBy,
    };
  }

  protected gridColumns() {
    return this.displayedColumns;
  }
}

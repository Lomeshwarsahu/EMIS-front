import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { NgSelectModule } from '@ng-select/ng-select';
import { NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/service/api.service';
import { DateInputDirective } from '../directives/date-input.directive';
import { FreezeButtonComponent, lockShown } from '../component/freeze-button/freeze-button.component';
import { PaperSaveButtonComponent } from '../component/paper-save-button/paper-save-button.component';

// Legacy: EMSRole/Tender/TenderCoverAObClaim.aspx ("Equipment Cell: Claim Object Prepartion",
// sidebar: Tender -> Claim-Object Preparation)
@Component({
  selector: 'app-tender-cover-aob-claim',
  standalone: true,
  imports: [FreezeButtonComponent, PaperSaveButtonComponent, DateInputDirective, CommonModule, FormsModule, NgSelectModule],
  templateUrl: './tender-cover-aob-claim.component.html',
  styleUrls: ['../component/Suppliers/supplier-po-pages.shared.css', '../component/BME/tender-subpage.shared.css'],
})
export class TenderCoverAObClaimComponent implements OnInit {
  tenderList: any[] = [];
  tenderId: number | null = null;
  shown = false;
  frozen = false; // this tender was frozen just now: the button shows the closed lock
  header: any = null;
  bidders: any[] = [];
  pendingSuppliers = 0;
  eligibilityList: any[] = [];

  objStartDate = '';
  objEndDate = '';

  constructor(
    private api: ApiService,
    private router: Router,
    private spinner: NgxSpinnerService,
    public toastr: ToastrService,
  ) {}

  ngOnInit(): void {
    // Legacy FillCovATender(): Get_TendersStatus("2", "Under Prep") -> Cover A tenders with tech + finance evaluation done,
    // or (changed from legacy) frozen by either role on Evaluation A
    this.api.get('Tendercell/GetTendersStatus?stid=2&undOBClaim=Under%20Prep').subscribe({
      next: (res: any) => (this.tenderList = res || []),
      error: () => (this.tenderList = []),
    });
    // Legacy BindEligiblity(): masEligiblity
    this.api.get('BME/GetEligiblity').subscribe({
      next: (res: any) => (this.eligibilityList = res || []),
      error: (err: any) => console.log('Error fetching eligibility list:', err),
    });
  }

  // Legacy btnSave_Click ("Show")
  // Picking a tender loads it at once (no Show Data button); clearing hides the data
  onTenderChange(id: any) {
    this.tenderId = id;
    this.frozen = false;
    if (!id) {
      this.shown = false;
      this.header = null;
      this.bidders = [];
      return;
    }
    this.show();
  }

  show() {
    if (!this.tenderId) {
      this.toastr.warning('---Select Tender---');
      return;
    }
    this.load();
  }

  private load() {
    this.spinner.show();
    this.api.get(`Tendercell/GetObjClaimPrep/${this.tenderId}`).subscribe({
      next: (res: any) => {
        this.spinner.hide();
        this.header = res?.Header || null;
        this.pendingSuppliers = res?.PendingSuppliers || 0;
        // Each row keeps its own eligibility / remark (legacy ddlEli / txtReason per row)
        this.bidders = (res?.Bidders || []).map((b: any) => ({
          ...b,
          editEligibility: b.ObjEligibility || '0',
          editRemarks: b.ObjRemarks || '',
        }));
        this.shown = true;
      },
      error: (err: any) => {
        this.spinner.hide();
        this.toastr.error(err?.error?.message || 'Failed to load');
      },
    });
  }

  // After a row save: new saved values and pending count, without touching what is typed in the other rows
  private refreshSaved(tenderId: number) {
    this.api.get(`Tendercell/GetObjClaimPrep/${tenderId}`).subscribe({
      next: (res: any) => {
        if (this.tenderId !== tenderId) return; // another tender was picked meanwhile
        this.pendingSuppliers = res?.PendingSuppliers || 0;
        for (const saved of res?.Bidders || []) {
          const row = this.bidders.find((b) => b.SchStatusDid === saved.SchStatusDid);
          if (row) Object.assign(row, saved);
        }
      },
      error: (err: any) => this.toastr.error(err?.error?.message || 'Saved, but the list could not be refreshed'),
    });
  }

  // Legacy btnaccepted_Click ("Action"), shown only when the bidder has participated items
  saveRow(b: any, btn: PaperSaveButtonComponent) {
    const eli = b.editEligibility;
    const remarks = (b.editRemarks || '').trim();
    if (!eli || eli === '0') return void this.toastr.warning('Please select Eligibility');
    if (eli === 'N' && !remarks) return void this.toastr.warning('Please Enter Rejection Remark for Not Eligible');
    if (eli === 'C' && !remarks) return void this.toastr.warning('Please Enter Clarification Remarks');

    // The button itself shows "Saved" (paper plane) once the API has confirmed; the row is locked meanwhile
    const tenderId = this.tenderId!;
    b.saving = true;
    btn
      .run(
        this.api.post1('Tendercell/UpdateObjClaimPrep', {
          TenderId: b.TenderId,
          SchStatusDid: b.SchStatusDid,
          Eligibility: eli,
          Remarks: remarks,
        }),
      )
      .then(
        () => this.refreshSaved(tenderId),
        (err: any) => this.toastr.error(err?.error?.message || 'Update failed'),
      )
      .finally(() => (b.saving = false));
  }

  // Legacy "Participated Items" -> CoverAitemsReports.aspx
  openParticipatedItems(b: any) {
    this.router.navigate(['/CoverAitemsReports'], {
      queryParams: { tid: b.TenderId, sid: b.SupplierId, ssdid: b.SchStatusDid, Sname: b.SupplierName },
    });
  }

  // Legacy btnFreezCovA_Click ("Freeze for Object Claim Upload")
  freeze() {
    if (!this.objStartDate) return void this.toastr.warning('Enter Objection Claim Start Date');
    if (!this.objEndDate) return void this.toastr.warning('Enter Objection Claim End Date');

    const tenderId = this.tenderId;
    this.spinner.show();
    this.api
      .post1('Tendercell/FreezeObjClaim', {
        TenderId: this.tenderId,
        StartDate: this.objStartDate,
        EndDate: this.objEndDate,
      })
      .subscribe({
        next: async (res: any) => {
          this.spinner.hide();
          this.toastr.success(res?.message || 'Object Claim Uploaded Successfully');
          this.frozen = true;
          await lockShown();
          // The tender moves to status 7 and leaves this list (legacy re-binds the dropdown on next load)
          this.ngOnInit();
          if (this.tenderId !== tenderId) return; // another tender was picked meanwhile
          this.shown = false;
          this.tenderId = null;
          this.objStartDate = '';
          this.objEndDate = '';
        },
        error: (err: any) => {
          this.spinner.hide();
          this.toastr.error(err?.error?.message || 'Object Claim Not Saved Successfully');
        },
      });
  }
}

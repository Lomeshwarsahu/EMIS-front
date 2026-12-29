import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from 'ngx-toastr';
import { of } from 'rxjs';
import Swal from 'sweetalert2';
import { ApiService } from 'src/app/service/api.service';
import { EMSNEWRCComponent } from '../emsnewrc/emsnewrc.component';
import { EMSRCDashbordComponent } from './emsrcdashbord.component';

describe('Contract dashboard status', () => {
  for (const status of ['I', 'C']) {
    it('opens the selected contract with status ' + status, async () => {
      const contract = { AwardOfContractId: 84, ContractNumber: 'RC/84', ContractDate: '23/04/2026',
        TenderId: 5, SupplierId: 7, Status: status };
      const api = {
        get(url: string, options?: any) {
          if (url === 'BME/GetRCreports') {
            // Dashboard asks for a page; the status page asks for one contract by ID.
            if (options.params.page) return of({ Items: [contract], TotalCount: 1 });
            expect(options.params.awardOfContractId).toBe(84);
            return of([contract]);
          }
          if (url === 'BME/GetContractItemsByContractNo?contractNo=RC%2F84') {
            return of([{ AwardOfContractId: 84, ContractItemId: 6, ItemName: 'Sample equipment' }]);
          }
          return of([]);
        },
        put: jasmine.createSpy().and.returnValue(of({})),
      };
      TestBed.configureTestingModule({ providers: [
        provideRouter([{ path: 'contracts/dashboard', component: EMSRCDashbordComponent },
          { path: 'contracts/status/:awardId', component: EMSNEWRCComponent }]),
        provideNoopAnimations(), { provide: ApiService, useValue: api },
        { provide: NgxSpinnerService, useValue: { show() {}, hide() {} } },
        { provide: ToastrService, useValue: { success() {} } },
      ] });
      const harness = await RouterTestingHarness.create('/contracts/dashboard');
      const link = harness.routeNativeElement!.querySelector<HTMLAnchorElement>('td.mat-column-status a')!;
      expect(link.textContent!.trim()).toBe(status === 'I' ? 'Incomplete' : 'Complete');
      expect(link.pathname).toBe('/contracts/status/84');
      const page = await harness.navigateByUrl(link.pathname, EMSNEWRCComponent);
      harness.detectChanges();
      const view = harness.routeNativeElement!;
      expect(view.textContent).toContain('RC/84');
      expect(view.textContent).toContain('Sample equipment');
      expect(!!view.querySelector('.item-actions .add-btn')).toBe(status === 'I');
      expect(!!view.querySelector('td.mat-column-actions button')).toBe(status === 'I');
      expect(api.put).not.toHaveBeenCalled();
      if (status === 'I') {
        spyOn(Swal, 'fire');
        page.editItem(page.dispatchData[0]);
        page.onSubmitItem1({ invalid: false, resetForm() {} });
        expect(api.put).toHaveBeenCalledWith('BME/UpdateContractItems', jasmine.objectContaining({ ContractItemId: 6 }));
      }
    });
  }

  it('lists the latest year first and sends the expiry filter', () => {
    const calls: any[] = [];
    const api = { get(url: string, options?: any) {
      if (url === 'GenerateNasti/Getyear') return of([{ financial_year_id: 19 }, { financial_year_id: 18 }]);
      calls.push(options.params);
      return of({ TotalCount: 3, Items: [{ DaysToExpiry: -1 }, { DaysToExpiry: 12 }, { DaysToExpiry: 400 }] });
    } };
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideNoopAnimations(),
      { provide: ApiService, useValue: api }, { provide: ToastrService, useValue: {} },
      { provide: NgxSpinnerService, useValue: { show() {}, hide() {} } }] });
    const fixture = TestBed.createComponent(EMSRCDashbordComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance.yearlist.map(y => y.financial_year_id)).toEqual([19, 18]);
    expect(calls[0].expiry).toBeUndefined();
    fixture.componentInstance.onSelectExpiry({ value: '30' });
    expect(calls[1]).toEqual(jasmine.objectContaining({ expiry: '30', page: 1 }));
    fixture.componentInstance.onSelectExpiry(undefined);
    expect(calls[2].expiry).toBeUndefined();
    const badges = [...fixture.nativeElement.querySelectorAll('td.mat-column-expiry .badge')].map((b: any) => b.textContent.trim());
    expect(badges).toEqual(['Expired', '12 days left', 'Not expired']);
  });
});

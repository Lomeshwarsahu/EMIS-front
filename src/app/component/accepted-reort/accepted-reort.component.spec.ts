import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from 'ngx-toastr';
import { of } from 'rxjs';
import { ApiService } from 'src/app/service/api.service';
import { AcceptedReortComponent } from './accepted-reort.component';

describe('AcceptedReortComponent', () => {
  it('shows ₹ on both rates without adding it to the text that Excel exports', async () => {
    const rows = [{ ItemName: 'Sample item', BasicRate: 44000, GST: 18, AcceptedBasicRate: 43000 }];
    await TestBed.configureTestingModule({
      imports: [AcceptedReortComponent],
      providers: [provideRouter([]), provideNoopAnimations(),
        { provide: ApiService, useValue: { get: (url: string) => of(url.includes('GetTenderSupplierData') ? rows : []) } },
        { provide: ToastrService, useValue: { success() {}, warning() {}, error() {} } },
        { provide: NgxSpinnerService, useValue: { show() {}, hide() {} } }],
    }).compileComponents();
    const fixture = TestBed.createComponent(AcceptedReortComponent);
    fixture.detectChanges();
    fixture.componentInstance.CategoryType = 'tender';
    fixture.componentInstance.onSelectedItem({ tender_id: 5 });
    fixture.detectChanges();

    const cell = (column: string) => fixture.nativeElement.querySelector(`td.mat-column-${column}`) as HTMLElement;
    for (const [column, amount] of [['BasicRate', '44000'], ['AcceptedBasicRate', '43000']]) {
      expect(getComputedStyle(cell(column), '::before').content).toBe('"₹"');
      expect(cell(column).textContent!.trim()).toBe(amount);
    }
    expect(getComputedStyle(cell('GST'), '::before').content).not.toContain('₹');
  });
});

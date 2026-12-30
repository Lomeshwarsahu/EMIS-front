import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import Swal from 'sweetalert2';
import { ApiService } from 'src/app/service/api.service';
import { TenderCoverAObClaimAfterComponent } from './tender-cover-aob-claim-after.component';

describe('TenderCoverAObClaimAfterComponent', () => {
  let component: TenderCoverAObClaimAfterComponent;
  let fixture: ComponentFixture<TenderCoverAObClaimAfterComponent>;
  let api: { get: jasmine.Spy; post1: jasmine.Spy };
  let popup: jasmine.Spy;
  let close: (result: any) => void;

  beforeEach(async () => {
    api = { get: jasmine.createSpy('get').and.returnValue(of([])), post1: jasmine.createSpy('post1').and.returnValue(of({})) };
    popup = spyOn(Swal, 'fire').and.returnValue(new Promise<any>(resolve => close = resolve));
    await TestBed.configureTestingModule({
      imports: [TenderCoverAObClaimAfterComponent],
      providers: [provideRouter([]),
        { provide: ApiService, useValue: api },
        { provide: ToastrService, useValue: { success() {}, warning() {}, error() {} } },
        { provide: NgxSpinnerService, useValue: { show() {}, hide() {} } }],
    }).compileComponents();
    fixture = TestBed.createComponent(TenderCoverAObClaimAfterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    component.tenderId = 5;
    component.coverBDate = '2026-12-29';
    api.get.calls.reset();
  });

  it('locks the button, shows the success animation on finalize and then clears the tender', fakeAsync(() => {
    component.finalize();
    expect(component.frozen).toBeTrue();
    tick(1300); // the lock closes first
    expect(popup).toHaveBeenCalledTimes(1);
    expect(component.tenderId).withContext('animation still playing').toBe(5);
    close({});
    tick();
    expect(component.tenderId).toBeNull();
  }));

  it('shows no success animation when finalize fails', () => {
    api.post1.and.returnValue(throwError(() => ({ error: {} })));
    component.finalize();
    expect(popup).not.toHaveBeenCalled();
    expect(component.frozen).toBeFalse();
    expect(component.coverBDate).toBe('2026-12-29');
  });
});

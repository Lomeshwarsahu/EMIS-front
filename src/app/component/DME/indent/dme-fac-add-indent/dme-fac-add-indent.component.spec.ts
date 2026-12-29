import { HttpClient } from '@angular/common/http';
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import Swal from 'sweetalert2';
import { DmeFacAddIndentComponent } from './dme-fac-add-indent.component';

describe('DmeFacAddIndentComponent finalize', () => {
  let component: DmeFacAddIndentComponent;
  let http: { get: jasmine.Spy; post: jasmine.Spy };
  let navigate: jasmine.Spy;
  let popup: jasmine.Spy;
  let close: (result: any) => void;

  beforeEach(() => {
    http = { get: jasmine.createSpy('get').and.returnValue(of([])), post: jasmine.createSpy('post').and.returnValue(of({})) };
    popup = spyOn(Swal, 'fire').and.returnValue(new Promise<any>(resolve => close = resolve));
    TestBed.configureTestingModule({
      imports: [DmeFacAddIndentComponent],
      providers: [provideRouter([]),
        { provide: HttpClient, useValue: http },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({}), queryParamMap: convertToParamMap({}) } } },
        { provide: ToastrService, useValue: { success() {}, warning() {}, error() {}, info() {} } }],
    });
    component = TestBed.createComponent(DmeFacAddIndentComponent).componentInstance; // page data is not loaded
    navigate = spyOn(TestBed.inject(Router), 'navigate');
    Object.assign(component, { finalizeOtp: '1234', finalizeDispatchNo: 'D1', finalizeDispatchDate: '2026-12-29',
      letterFile: new File(['x'], 'letter.pdf') });
  });

  it('opens the indent list only after the success animation', fakeAsync(() => {
    component.submitFinalize();
    tick();
    expect(popup).toHaveBeenCalledTimes(1);
    expect(navigate).withContext('animation still playing').not.toHaveBeenCalled();
    close({});
    tick();
    expect(navigate).toHaveBeenCalledOnceWith(['/indents/annual-indent']);
  }));

  it('stays on the page without the animation when finalize fails', () => {
    http.post.and.returnValue(throwError(() => ({ error: {} })));
    component.submitFinalize();
    expect(popup).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });
});

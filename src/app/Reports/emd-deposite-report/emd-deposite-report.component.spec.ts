import { DatePipe } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { ToastrModule } from 'ngx-toastr';

import { EmdDepositeReportComponent } from './emd-deposite-report.component';

describe('EmdDepositeReportComponent', () => {
  let component: EmdDepositeReportComponent;
  let fixture: ComponentFixture<EmdDepositeReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmdDepositeReportComponent, ToastrModule.forRoot()],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideNoopAnimations(), DatePipe]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EmdDepositeReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

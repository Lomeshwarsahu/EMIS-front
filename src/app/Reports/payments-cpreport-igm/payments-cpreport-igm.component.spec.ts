import { DatePipe } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { ToastrModule } from 'ngx-toastr';

import { PaymentsCpreportIgmComponent } from './payments-cpreport-igm.component';

describe('PaymentsCpreportIgmComponent', () => {
  let component: PaymentsCpreportIgmComponent;
  let fixture: ComponentFixture<PaymentsCpreportIgmComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PaymentsCpreportIgmComponent, ToastrModule.forRoot()],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideNoopAnimations(), DatePipe]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PaymentsCpreportIgmComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

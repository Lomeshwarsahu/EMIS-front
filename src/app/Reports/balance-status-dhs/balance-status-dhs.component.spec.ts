import { DatePipe } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { ToastrModule } from 'ngx-toastr';

import { BalanceStatusDhsComponent } from './balance-status-dhs.component';

describe('BalanceStatusDhsComponent', () => {
  let component: BalanceStatusDhsComponent;
  let fixture: ComponentFixture<BalanceStatusDhsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BalanceStatusDhsComponent, ToastrModule.forRoot()],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideNoopAnimations(), DatePipe]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BalanceStatusDhsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

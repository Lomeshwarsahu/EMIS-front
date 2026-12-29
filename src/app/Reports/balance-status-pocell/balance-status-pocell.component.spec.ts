import { DatePipe } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { ToastrModule } from 'ngx-toastr';

import { BalanceStatusPocellComponent } from './balance-status-pocell.component';

describe('BalanceStatusPocellComponent', () => {
  let component: BalanceStatusPocellComponent;
  let fixture: ComponentFixture<BalanceStatusPocellComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BalanceStatusPocellComponent, ToastrModule.forRoot()],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideNoopAnimations(), DatePipe]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BalanceStatusPocellComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

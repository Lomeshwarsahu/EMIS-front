import { DatePipe } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { ToastrModule } from 'ngx-toastr';

import { OpeningStockDrilldownComponent } from './opening-stock-drilldown.component';

describe('OpeningStockDrilldownComponent', () => {
  let component: OpeningStockDrilldownComponent;
  let fixture: ComponentFixture<OpeningStockDrilldownComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OpeningStockDrilldownComponent, ToastrModule.forRoot()],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideNoopAnimations(), DatePipe]
    })
    .compileComponents();

    fixture = TestBed.createComponent(OpeningStockDrilldownComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

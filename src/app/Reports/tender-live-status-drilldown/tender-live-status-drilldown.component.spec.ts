import { DatePipe } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { ToastrModule } from 'ngx-toastr';

import { TenderLiveStatusDrilldownComponent } from './tender-live-status-drilldown.component';

describe('TenderLiveStatusDrilldownComponent', () => {
  let component: TenderLiveStatusDrilldownComponent;
  let fixture: ComponentFixture<TenderLiveStatusDrilldownComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TenderLiveStatusDrilldownComponent, ToastrModule.forRoot()],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideNoopAnimations(), DatePipe]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TenderLiveStatusDrilldownComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

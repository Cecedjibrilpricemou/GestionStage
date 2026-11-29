import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Parametreadmin } from './parametreadmin';

describe('Parametreadmin', () => {
  let component: Parametreadmin;
  let fixture: ComponentFixture<Parametreadmin>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Parametreadmin]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Parametreadmin);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

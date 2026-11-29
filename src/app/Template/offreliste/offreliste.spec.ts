import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Offreliste } from './offreliste';

describe('Offreliste', () => {
  let component: Offreliste;
  let fixture: ComponentFixture<Offreliste>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Offreliste]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Offreliste);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

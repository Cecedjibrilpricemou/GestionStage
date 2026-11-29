import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Candidatureliste } from './candidatureliste';

describe('Candidatureliste', () => {
  let component: Candidatureliste;
  let fixture: ComponentFixture<Candidatureliste>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Candidatureliste]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Candidatureliste);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

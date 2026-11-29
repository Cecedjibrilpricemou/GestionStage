import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Ajouteroffre } from './ajouteroffre';

describe('Ajouteroffre', () => {
  let component: Ajouteroffre;
  let fixture: ComponentFixture<Ajouteroffre>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Ajouteroffre]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Ajouteroffre);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

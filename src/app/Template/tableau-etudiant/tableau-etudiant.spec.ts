import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TableauEtudiant } from './tableau-etudiant';

describe('TableauEtudiant', () => {
  let component: TableauEtudiant;
  let fixture: ComponentFixture<TableauEtudiant>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TableauEtudiant]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TableauEtudiant);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

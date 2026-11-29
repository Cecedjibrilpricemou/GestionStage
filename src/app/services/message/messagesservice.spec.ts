import { TestBed } from '@angular/core/testing';

import { Messagesservice } from './messagesservice';

describe('Messagesservice', () => {
  let service: Messagesservice;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Messagesservice);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});

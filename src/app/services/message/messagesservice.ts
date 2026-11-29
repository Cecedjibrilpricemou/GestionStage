import { inject, Injectable } from '@angular/core';
import { MessageModel, MessageResponse } from '../../models/message-model/message-model';
import { map, Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class Messagesservice {
  private httpclient = inject(HttpClient)
  private urlbase = environment.API_BASE
  // envoi des messages depuis le front
  sendmessage(data: MessageModel): Observable<MessageResponse> {
    return this.httpclient.post<MessageResponse>(`${this.urlbase}/envoyer-message`, data, {
      headers: { 'Content-Type': 'application/json' }
    });
  }
  // recuperation des messages
  getmessages(): Observable<MessageModel[]> {
    return this.httpclient.get<MessageResponse>(`${this.urlbase}/messages`).pipe(
      map((res: MessageResponse) => res.data)
    );
  }




}

import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { DeviceLinkEvent, deviceLinkEventFromMessage } from '../interfaces/device-link';

const CLOSE_MESSAGES: Record<number, string> = {
  4404: 'No encontramos esta sesión del código QR.',
  4409: 'Este código QR ya no está pendiente.',
  4410: 'Este código QR ya venció.',
  4001: 'Se abrió otra conexión para este código QR.',
  1001: 'Se interrumpió la conexión. Genera un nuevo código QR.',
};

@Injectable({
  providedIn: 'root',
})
export class DeviceLinkService {
  listen(sessionId: string, identityId: string): Observable<DeviceLinkEvent> {
    const url = new URL(environment.deviceLinkSocketUrl);
    url.searchParams.set('sessionId', sessionId);
    url.searchParams.set('identityId', identityId);

    return new Observable((subscriber) => {
      const socket = new WebSocket(url);
      let closedByClient = false;

      socket.onmessage = (event) => {
        if (typeof event.data !== 'string') {
          return;
        }
        const message = deviceLinkEventFromMessage(event.data);
        if (message) {
          subscriber.next(message);
        }
      };

      socket.onclose = (event) => {
        if (closedByClient || event.code === 1000 || event.code === 1005) {
          subscriber.complete();
          return;
        }
        subscriber.error(new Error(CLOSE_MESSAGES[event.code] ?? 'No se pudo escuchar el código QR.'));
      };

      return () => {
        closedByClient = true;
        if (socket.readyState === WebSocket.CONNECTING || socket.readyState === WebSocket.OPEN) {
          socket.close();
        }
      };
    });
  }
}

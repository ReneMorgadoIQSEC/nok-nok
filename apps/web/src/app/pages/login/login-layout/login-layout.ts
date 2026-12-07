import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnDestroy, signal } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { Subscription } from 'rxjs';
import { Modal } from '../../../components/modal/modal';
import { passkeyLoginOptionsFromResult } from '../../../interfaces/auth';
import { EAuthenticatedPages, ELoginStep } from '../../../interfaces/IState';
import { registrationErrorMessage } from '../../../interfaces/registration';
import { AuthService } from '../../../services/auth';
import { StateService } from '../../../services/state';
import {
  passkeyLoginExceptionMessage,
  serializeAssertion,
  toRequestOptions,
} from '../../../services/webauthn';
import { Mobile } from '../../../components/mobile/mobile';
import { VerificationService } from '../../../services/verification';
import { phoneQrFromResult } from '../../../interfaces/utilities';
import { DeviceLinkEvent, LinkedDevice } from '../../../interfaces/device-link';
import { DeviceLinkService } from '../../../services/device-link';

const OPTIONS_ERROR = 'No logramos preparar el passkey. Por favor, vuelve a intentarlo.';
const VALIDATE_ERROR = 'No logramos validar el passkey. Por favor, vuelve a intentarlo.';
const ACCOUNT_ERROR =
  'No encontramos los datos de tu cuenta. Vuelve al inicio e inténtalo de nuevo.';
const UNSUPPORTED_ERROR = 'Este navegador no puede iniciar sesión con passkey.';
const QR_CODE_ERROR = 'No logramos obtener el código QR. Por favor, vuelve a intentarlo.';
const QR_EXPIRED_ERROR = 'Este código QR ya venció. Genera uno nuevo.';
const QR_CANCELED_ERROR = 'Se generó otro código QR. Vuelve a intentarlo.';

@Component({
  selector: 'app-login-layout',
  imports: [RouterOutlet, RouterLink, Modal, Mobile],
  templateUrl: './login-layout.html',
})
export class LoginLayout implements OnDestroy {
  readonly stateService = inject(StateService);
  readonly verificationService = inject(VerificationService);
  private readonly deviceLink = inject(DeviceLinkService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  readonly ELoginStep = ELoginStep;
  private pending = false;
  private qrSessionId = '';
  private qrSettled = false;
  private deviceLinkSub: Subscription | null = null;
  showQRScreen = signal(false);
  qrCodeBase64 = signal('');
  qrExpiresIn = signal(120);
  linkedDevice = signal<LinkedDevice | null>(null);
  onPhoneClick(): void {
    if (this.pending) {
      return;
    }

    const state = this.stateService.state();
    if (!state.identityId) {
      this.showErrorModal(ACCOUNT_ERROR, 'Aceptar', () => this.hideModal());
      return;
    }

    this.pending = true;
    this.showLoaderModal('Iniciando sesión a través del celular');
    this.verificationService.getPhoneQRCode(state.identityId).subscribe({
      next: (result) => this.handleGetPhoneQRCodeResult(result),
      error: (error: unknown) => this.failQr(error),
    });
  }

  handleGetPhoneQRCodeResult(payload: unknown) {
    const message = registrationErrorMessage(payload, QR_CODE_ERROR);
    const qr = phoneQrFromResult(payload);
    if (message || !qr) {
      this.pending = false;
      this.showErrorModal(message ?? QR_CODE_ERROR, 'Reintentar', () => this.onPhoneClick());
      return;
    }

    this.qrCodeBase64.set(qr.qrImage);
    this.qrExpiresIn.set(qr.expiresIn);
    this.qrSessionId = qr.sessionId;
    this.linkedDevice.set(null);
    this.pending = false;
    this.hideModal();
    this.showQRScreen.set(true);
    this.listenForQr(qr.sessionId, this.stateService.state().identityId);
  }

  closeQr(): void {
    this.showQRScreen.set(false);
    this.stopDeviceLink();
  }

  ngOnDestroy(): void {
    this.stopDeviceLink();
  }

  private listenForQr(sessionId: string, identityId: string): void {
    this.qrSettled = false;
    this.deviceLinkSub?.unsubscribe();
    this.deviceLinkSub = this.deviceLink.listen(sessionId, identityId).subscribe({
      next: (event) => this.handleDeviceLink(event),
      error: (error: unknown) => {
        if (this.qrSettled) {
          return;
        }
        this.qrExpiresIn.set(0);
        this.failQr(error);
      },
    });
  }

  private handleDeviceLink(event: DeviceLinkEvent): void {
    if (event.sessionId && event.sessionId !== this.qrSessionId) {
      return;
    }

    if (event.status === 'LISTENING' && event.expiresAt) {
      const remaining = event.expiresAt - Math.floor(Date.now() / 1000);
      if (remaining >= 0) {
        this.qrExpiresIn.set(remaining);
      }
      return;
    }

    if (event.status === 'LINKED' && event.device) {
      this.finishQrLogin(event.device);
      return;
    }

    if (event.status === 'EXPIRED') {
      this.qrSettled = true;
      this.qrExpiresIn.set(0);
      this.showErrorModal(QR_EXPIRED_ERROR, 'Reintentar', () => this.onPhoneClick());
      return;
    }

    if (event.status === 'CANCELED') {
      this.qrSettled = true;
      this.qrExpiresIn.set(0);
      this.showErrorModal(QR_CANCELED_ERROR, 'Reintentar', () => this.onPhoneClick());
    }
  }

  private finishQrLogin(device: LinkedDevice): void {
    this.qrSettled = true;
    this.linkedDevice.set(device);
    this.stopDeviceLink();
    this.showQRScreen.set(false);
    this.hideModal();
    this.authService.saveLinkedSession(device.deviceId);
    void this.router.navigate([EAuthenticatedPages.Home]);
  }

  private stopDeviceLink(): void {
    this.deviceLinkSub?.unsubscribe();
    this.deviceLinkSub = null;
  }

  private failQr(error: unknown) {
    this.pending = false;
    const payload = this.errorPayload(error);
    const description =
      !(error instanceof HttpErrorResponse) && error instanceof Error && error.message.trim()
        ? error.message.trim()
        : typeof payload === 'string'
          ? payload
          : registrationErrorMessage(payload, QR_CODE_ERROR);
    this.showErrorModal(description ?? QR_CODE_ERROR, 'Reintentar', () => this.onPhoneClick());
  }

  onPasskeyClick(): void {
    if (this.pending) {
      return;
    }

    const state = this.stateService.state();
    if (!state.identityId || !state.email) {
      this.showErrorModal(ACCOUNT_ERROR, 'Aceptar', () => this.hideModal());
      return;
    }
    if (!window.PublicKeyCredential || !window.isSecureContext) {
      this.showErrorModal(UNSUPPORTED_ERROR, 'Aceptar', () => this.hideModal());
      return;
    }

    this.pending = true;
    this.showLoaderModal('Iniciando sesión con passkey');
    this.authService
      .passkeyLoginOptions({
        identityId: state.identityId,
        email: state.email,
      })
      .subscribe({
        next: (result) => void this.requestCredential(result),
        error: (error: unknown) => this.fail(this.errorPayload(error), OPTIONS_ERROR),
      });
  }

  private async requestCredential(payload: unknown) {
    const message = registrationErrorMessage(payload, OPTIONS_ERROR);
    const options = passkeyLoginOptionsFromResult(payload);
    if (message || !options) {
      this.fail(message ?? OPTIONS_ERROR);
      return;
    }

    try {
      const credential = await navigator.credentials.get({
        publicKey: toRequestOptions(options),
      });
      if (!(credential instanceof PublicKeyCredential)) {
        this.fail('No se obtuvo el passkey. Vuelve a intentarlo.');
        return;
      }

      this.authService
        .validatePasskey({
          credential: serializeAssertion(credential),
          challenge: options.challenge,
          identityId: options.identityId || this.stateService.state().identityId,
        })
        .subscribe({
          next: (result) => this.handleValidateResult(result),
          error: (error: unknown) => this.fail(this.errorPayload(error), VALIDATE_ERROR),
        });
    } catch (error) {
      console.error(error);
      this.fail(passkeyLoginExceptionMessage(error));
    }
  }

  private handleValidateResult(payload: unknown) {
    const message = registrationErrorMessage(payload, VALIDATE_ERROR);
    if (message || !this.authService.saveSession(payload)) {
      this.fail(message ?? VALIDATE_ERROR);
      return;
    }

    this.pending = false;
    this.hideModal();
    void this.router.navigate([EAuthenticatedPages.Home]);
  }

  private fail(payload: unknown, fallback = VALIDATE_ERROR) {
    this.pending = false;
    const description =
      typeof payload === 'string' ? payload : registrationErrorMessage(payload, fallback);
    this.showErrorModal(description ?? fallback, 'Reintentar', () => this.onPasskeyClick());
  }

  private errorPayload(error: unknown) {
    return error instanceof HttpErrorResponse ? error.error : error;
  }

  private hideModal() {
    this.stateService.setModalData({
      show: false,
    });
  }

  private showLoaderModal(title: string) {
    this.stateService.setModalData({
      show: true,
      imageSize: 'small',
      title,
      description: 'Espera un momento, por favor...',
      image: 'images/loader.gif',
    });
  }

  private showErrorModal(description: string, buttonText: string, buttonAction: () => void) {
    this.stateService.setModalData({
      show: true,
      imageSize: 'large',
      title: 'Algo salió mal',
      description,
      image: 'images/error.svg',
      buttonText,
      closeable: true,
      buttonAction,
    });
  }
}

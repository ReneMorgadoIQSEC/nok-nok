import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  computed,
  signal,
} from '@angular/core';
import { LinkedDevice } from '../../interfaces/device-link';

@Component({
  selector: 'app-mobile',
  templateUrl: './mobile.html',
})
export class Mobile implements OnChanges, OnDestroy {
  @Input() show = false;
  @Input() qrCodeBase64 = '';
  @Input() expiresIn = 120;
  @Input() linkedDevice: LinkedDevice | null = null;
  @Output() onClose = new EventEmitter<void>();
  @Output() onRestart = new EventEmitter<void>();

  codeRemainingTime = signal(this.expiresIn);
  formattedCodeRemainingTime = computed(() => {
    const minutes = Math.floor(this.codeRemainingTime() / 60)
      .toString()
      .padStart(2, '0');
    const seconds = (this.codeRemainingTime() % 60).toString().padStart(2, '0');
    return `${minutes}:${seconds}`;
  });
  showQRCode = signal(true);

  private countdownId: ReturnType<typeof setInterval> | undefined;

  ngOnChanges(changes: SimpleChanges): void {
    if (!this.show) {
      this.stopCountdown();
      return;
    }

    const becameVisible = changes['show']?.currentValue === true && changes['show']?.previousValue !== true;
    const qrChanged = !!changes['qrCodeBase64'] && !changes['qrCodeBase64'].firstChange;
    const expiresChanged = !!changes['expiresIn'] && !changes['expiresIn'].firstChange;
    if (becameVisible || qrChanged || expiresChanged) {
      this.resetCountdown();
    }
  }

  ngOnDestroy(): void {
    this.stopCountdown();
  }

  onScanQRCode(): void {
    this.showQRCode.set(true);
  }

  restart(): void {
    this.onRestart.emit();
  }

  deviceLabel(device: LinkedDevice): string {
    return [device.marca, device.modelo].filter(Boolean).join(' ');
  }

  closeModal(): void {
    this.stopCountdown();
    this.onClose.emit();
  }

  private countdownTimer(): void {
    this.stopCountdown();
    this.countdownId = setInterval(() => {
      const next = this.codeRemainingTime() - 1;
      this.codeRemainingTime.set(Math.max(next, 0));
      if (next <= 0) {
        this.stopCountdown();
      }
    }, 1000);
  }

  private stopCountdown(): void {
    if (this.countdownId !== undefined) {
      clearInterval(this.countdownId);
      this.countdownId = undefined;
    }
  }

  private resetCountdown(): void {
    const seconds = Number.isFinite(this.expiresIn) && this.expiresIn > 0 ? Math.floor(this.expiresIn) : 0;
    this.codeRemainingTime.set(seconds);
    if (seconds > 0) {
      this.countdownTimer();
      return;
    }
    this.stopCountdown();
  }
}

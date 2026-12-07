import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnDestroy,
  OnInit,
  Output,
  computed,
  signal,
  viewChildren,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-code',
  imports: [ReactiveFormsModule],
  templateUrl: './code.html',
})
export class Code implements OnInit, OnDestroy {
  @Input() show: boolean = false;
  @Output() onClose: EventEmitter<void> = new EventEmitter<void>();
  @Output() onVerify: EventEmitter<string> = new EventEmitter<string>();
  @Output() onResend: EventEmitter<void> = new EventEmitter<void>();

  codeExpiresIn = 120;
  codeRemainingTime = signal(this.codeExpiresIn);
  formattedCodeRemainingTime = computed(() => {
    const minutes = Math.floor(this.codeRemainingTime() / 60).toString().padStart(2, '0');
    const seconds = (this.codeRemainingTime() % 60).toString().padStart(2, '0');
    return `${minutes}:${seconds}`;
  });

  private countdownId: ReturnType<typeof setInterval> | undefined;

  countdownTimer() {
    this.stopCountdown();
    this.countdownId = setInterval(() => {
      const next = this.codeRemainingTime() - 1;
      this.codeRemainingTime.set(Math.max(next, 0));
      if (next <= 0) {
        this.stopCountdown();
      }
    }, 1000);
  }

  private stopCountdown() {
    if (this.countdownId !== undefined) {
      clearInterval(this.countdownId);
      this.countdownId = undefined;
    }
  }

  private resetCountdown() {
    this.codeRemainingTime.set(this.codeExpiresIn);
    this.countdownTimer();
  }

  ngOnInit() {
    this.resetCountdown();
  }

  ngOnDestroy() {
    this.stopCountdown();
  }

  readonly digitNames = ['digit1', 'digit2', 'digit3', 'digit4', 'digit5', 'digit6'] as const;
  private readonly digitInputs = viewChildren<ElementRef<HTMLInputElement>>('digit');

  codeForm = new FormGroup({
    digit1: new FormControl('', [Validators.required, Validators.minLength(1), Validators.maxLength(1)]),
    digit2: new FormControl('', [Validators.required, Validators.minLength(1), Validators.maxLength(1)]),
    digit3: new FormControl('', [Validators.required, Validators.minLength(1), Validators.maxLength(1)]),
    digit4: new FormControl('', [Validators.required, Validators.minLength(1), Validators.maxLength(1)]),
    digit5: new FormControl('', [Validators.required, Validators.minLength(1), Validators.maxLength(1)]),
    digit6: new FormControl('', [Validators.required, Validators.minLength(1), Validators.maxLength(1)]),
  });

  onDigitInput(event: Event, index: number): void {
    const input = event.target as HTMLInputElement;
    const digit = input.value.replace(/\D/g, '').slice(-1);
    this.codeForm.controls[this.digitNames[index]].setValue(digit);
    input.value = digit;
    if (digit) {
      this.focusDigit(index + 1);
    }
  }

  onDigitKeydown(event: KeyboardEvent, index: number): void {
    if (event.key === 'Backspace') {
      if (this.codeForm.controls[this.digitNames[index]].value) {
        return;
      }
      event.preventDefault();
      const previous = index - 1;
      if (previous < 0) {
        return;
      }
      this.codeForm.controls[this.digitNames[previous]].setValue('');
      this.focusDigit(previous);
      return;
    }

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.focusDigit(index - 1);
      return;
    }

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.focusDigit(index + 1);
      return;
    }

    if (event.metaKey || event.ctrlKey || event.altKey || event.key.length !== 1) {
      return;
    }

    if (!/\d/.test(event.key)) {
      event.preventDefault();
    }
  }

  onDigitPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const digits = (event.clipboardData?.getData('text') ?? '').replace(/\D/g, '').slice(0, this.digitNames.length);
    if (!digits) {
      return;
    }

    this.digitNames.forEach((name, index) => {
      this.codeForm.controls[name].setValue(digits[index] ?? '');
    });
    this.focusDigit(Math.min(digits.length, this.digitNames.length) - 1);
  }

  private focusDigit(index: number): void {
    const input = this.digitInputs()[index]?.nativeElement;
    if (!input) {
      return;
    }
    input.focus();
    input.select();
  }

  resendCode() {
    this.resetCountdown();
    this.onResend.emit();
  }

  verifyCode() {
    const code = Object.values(this.codeForm.value).join('');
    this.onVerify.emit(code);
  }

  closeModal() {
    this.onClose.emit();
  }
}

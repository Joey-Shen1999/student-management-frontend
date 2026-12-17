import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnDestroy, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { EQAO_GRADE_9_MOCK } from './eqao-exam-name';

type Answer = string | string[] | Record<string, string> | null;
type Options = Record<string, string>;
interface Assignment { id: number; title: string; mode: string; minutes: number; public_exam_code?: string }
interface Student { id: number; first_name: string; last_name: string }
interface Score { correct: number; possible: number; answered: number; percent: number; accuracy: number }
interface AttemptRow {
  id: number; assignment_id: number; student_id: number; stage: number;
  source_attempt_id?: number; finished_at?: string; score?: Score;
}
interface Question {
  id: string; format: string; stem: string; choices: Options; tiles: string[]; slots: Record<string, Options>;
  stage: number; answer: Answer; locked: boolean; submitted?: boolean; experimental?: boolean; revision: number; flagged: boolean; correct?: boolean;

}
interface Attempt {
  id: number; mode: string; stage: number; items: Question[]; finished: boolean; sessionBPending: boolean;
  specialized: boolean; score?: Score; minutes: number; stageStartedAt: string; accommodations: string;
}
interface Report {
  question_id: string;
  question: Question;
  original_answer: Answer;
  submitted_at?: string;
}
interface Dashboard {
  assignment: Assignment;
  students: Student[];
  attempts: AttemptRow[];
}
interface Overview { role: string; assignments: Assignment[]; students?: Student[]; attempts?: AttemptRow[] }

@Component({
  selector: 'app-eqao',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './eqao.component.html',
  styleUrls: ['./eqao.component.css', './eqao-student.css', './eqao-teacher.css'],
})
export class EqaoComponent implements OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly changes = inject(ChangeDetectorRef);
  private readonly base = '/api/eqao';
  private readonly clock = window.setInterval(() => this.now.set(Date.now()), 1000);
  private readonly now = signal(Date.now());
  private readonly heartbeat = window.setInterval(() => {
    const question = this.current;
    if (question && !question.locked && this.attempt && !document.hidden && !this.busy) {
      void this.markViewed(question);
    }
  }, 10000);
  private readonly drafts = new Map<string, Promise<void>>();
  private refreshTimer?: number;

  overview?: Overview;
  attempt?: Attempt;
  studentPreview?: Attempt;
  previewSelection = false;
  previewAssignment?: Assignment;
  private previewKeys = new Map<string, Answer>();
  dashboard?: Dashboard;
  report?: Report[];
  selectedAttempt?: number;
  index = 0;
  busy = false;
  error = '';
  rosterFilter = 0;
  navigatorOpen = false;
  activeTool: 'calculator' | 'documents' | 'display' | null = null;
  questionScale = 100;
  highContrast = false;
  readonly examName = EQAO_GRADE_9_MOCK;

  constructor() {
    const auth = inject(AuthService);
    const router = inject(Router);
    if (auth.getAuthorizationHeaderValue()) void this.run(() => this.load());
    else void router.navigate(['/login'], { queryParams: { returnTo: 'eqao' } });
  }

  ngOnDestroy() {
    window.clearInterval(this.clock);
    window.clearInterval(this.heartbeat);
    window.clearInterval(this.refreshTimer);
  }

  get exam(): Attempt | undefined { return this.studentPreview ?? this.attempt; }
  get current(): Question | undefined { return this.exam?.items[this.index]; }

  openStudentPreview() {
    if (!['TEACHER', 'ADMIN'].includes(this.overview?.role ?? '') || this.attempt) return;
    this.error = '';
    this.previewSelection = true;
  }

  async previewAssessment(id: number) {
    const assignment = this.overview?.assignments.find(item => item.id === id);
    if (!this.previewSelection || !assignment || !['TEACHER', 'ADMIN'].includes(this.overview?.role ?? '')) return;
    await this.run(async () => {
      const bank = await this.get<(Question & { correctAnswer: Answer })[]>('/bank');
      this.previewAssignment = assignment;
      this.previewKeys = new Map(bank.map(item => [item.id, item.correctAnswer]));
      this.studentPreview = {
        id: 0, mode: assignment.mode, stage: 1, finished: false, sessionBPending: false,
        specialized: false, minutes: 0, stageStartedAt: '', accommodations: '',
        items: bank.map(({ id, format, stem, choices, tiles, slots }) => ({
          id, format, stem, choices, tiles, slots, stage: 1,
          answer: null, locked: false, revision: 0, flagged: false,
        })),
      };
      await this.navigate(0);
    });
  }

  quitStudentPreview() {
    this.previewSelection = false;
    this.previewAssignment = undefined;
    this.studentPreview = undefined;
    this.previewKeys.clear();
    this.error = '';
    this.index = 0;
    this.navigatorOpen = false;
    this.activeTool = null;
    this.highContrast = false;
    this.questionScale = 100;
  }
  get submittedAnswers(): Report[] {
    return this.report?.filter(row => row.submitted_at) ?? [];
  }
  get studentAttempts(): AttemptRow[] {
    return this.dashboard?.attempts.filter(entry => !this.rosterFilter || entry.student_id === this.rosterFilter) ?? [];
  }
  get reportStudent(): string {
    const attempt = this.dashboard?.attempts.find(entry => entry.id === this.selectedAttempt);
    return attempt ? this.studentName(attempt.student_id) : '';
  }
  get stageUnanswered() {
    return this.attempt?.items.filter(item => item.stage === this.attempt?.stage && !item.submitted).length ?? 0;
  }
  get atStageEnd() {
    return this.index + 1 === this.exam?.items.length;
  }
  get atExamEnd() {
    return this.atStageEnd && (this.attempt?.specialized || this.attempt?.stage === 4);
  }
  get viewingClosedStage() {
    return !this.studentPreview && this.current !== undefined && this.current.stage !== this.attempt?.stage;
  }
  questionNumber(index: number) { return index + 1; }
  get minutesLeft() {
    if (!this.attempt) return 0;
    return Math.max(0, Math.ceil((this.attempt.minutes * 60000 -
      (this.now() - Date.parse(this.attempt.stageStartedAt))) / 60000));
  }

  async run(work: () => Promise<void>) {
    if (this.busy) return;
    this.error = '';
    this.busy = true;
    try { await work(); }
    catch (failure) { this.showError(failure); }
    finally { this.busy = false; this.changes.markForCheck(); }
  }

  async load() {
    this.overview = await this.get<Overview>('');
    if (this.overview.role !== 'STUDENT' && this.overview.assignments.length === 1) {
      await this.loadTeacherDashboard(this.overview.assignments[0].id);
    }
  }

  calculate(left: string, operation: string, right: string): string {
    if (left === '' || right === '') return '';
    const a = Number(left);
    const b = Number(right);
    if (operation === '÷' && b === 0) return 'Undefined';
    const result = operation === '+' ? a + b : operation === '−' ? a - b : operation === '×' ? a * b : a / b;
    return Number.isFinite(result) ? String(Number(result.toPrecision(14))) : 'Out of range';
  }

  toggleTool(tool: 'calculator' | 'documents' | 'display') {
    this.activeTool = this.activeTool === tool ? null : tool;
  }

  async start(id: number) {
    await this.run(async () => {
      const started = await this.post<{ id: number }>('/assignments/' + id + '/start', {});
      await this.loadAttempt(started.id);
    });
  }

  async open(id: number) { await this.run(() => this.loadAttempt(id)); }

  async navigate(index: number) {
    if (!this.exam?.items[index]) return;
    this.index = index;
    this.navigatorOpen = false;
    this.changes.markForCheck();
    window.requestAnimationFrame(() => document.getElementById('eqao-stem')?.focus());
    const question = this.current!;
    if (!this.studentPreview && !question.locked) await this.markViewed(question);
  }

  private async markViewed(question: Question) {
    try { await this.post(this.questionPath(question) + '/view', {}); }
    catch (failure) { this.showError(failure); }
  }

  async submit(question: Question, answer: Answer = question.answer) {
    if (question.locked) return;
    if (this.studentPreview) {
      this.checkPreviewAnswer(question, answer);
      return;
    }
    if (!this.attempt) return;
    await this.run(async () => {
      await this.drafts.get(this.questionPath(question));
      const path = this.questionPath(question);
      await this.post(path + '/view', {});
      try {
        const result = await this.post<{ locked: boolean; correct?: boolean }>(path + '/submit', { answer });
        question.answer = answer;
        question.locked = result.locked;
        question.submitted = true;
        question.correct = result.correct;
      } catch (failure) {
        if (failure instanceof HttpErrorResponse && failure.status === 409 && this.attempt) {
          await this.loadAttempt(this.attempt.id, question.id);
        }
        throw failure;
      }
    });
  }

  private checkPreviewAnswer(question: Question, answer: Answer) {
    this.error = '';
    const key = this.previewKeys.get(question.id);
    if (key == null || answer == null || answer === '') return;
    let correct: boolean;
    if (question.format === 'KE' && typeof answer === 'string' && typeof key === 'string') {
      const value = this.previewNumber(answer);
      const expected = this.previewNumber(key);
      if (!value || !expected) {
        this.error = 'Enter a valid decimal or fraction.';
        return;
      }
      correct = value[0] * expected[1] === expected[0] * value[1];
    } else if (Array.isArray(answer) && Array.isArray(key)) {
      correct = answer.length === key.length && answer.every(choice => key.includes(choice));
    } else if (typeof answer === 'object' && typeof key === 'object' && !Array.isArray(answer) && !Array.isArray(key)) {
      if (Object.keys(question.slots).some(slot => !answer[slot])) {
        this.error = 'Complete every answer field.';
        return;
      }
      correct = Object.entries(key).every(([slot, value]) => answer[slot] === value);
    } else {
      correct = answer === key;
    }
    question.answer = answer;
    question.correct = correct;
    question.locked = true;
  }

  private previewNumber(input: string): [bigint, bigint] | null {
    const text = input.replaceAll('\u2212', '-').trim();
    if (text.length > 80 || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:\s*\/\s*[+-]?\d+)?$/.test(text)) return null;
    const [decimal, divisor = '1'] = text.split('/');
    const sign = decimal.startsWith('-') ? -1n : 1n;
    const [whole, fraction = ''] = decimal.replace(/^[+-]/, '').split('.');
    const denominator = BigInt(divisor.trim()) * 10n ** BigInt(fraction.length);
    return denominator === 0n ? null : [sign * BigInt(whole + fraction), denominator];
  }

  toggle(question: Question, choice: string, checked: boolean) {
    const selected = new Set(Array.isArray(question.answer) ? question.answer : []);
    if (checked) selected.add(choice);
    else selected.delete(choice);
    this.save(question, [...selected]);
  }

  isSelected(question: Question, id: string) {
    return Array.isArray(question.answer) ? question.answer.includes(id) : question.answer === id;
  }

  slotValue(question: Question, name: string) {
    return typeof question.answer === 'object' && !Array.isArray(question.answer)
      ? question.answer?.[name] ?? '' : '';
  }

  changeSlot(question: Question, name: string, value: string) {
    const old = typeof question.answer === 'object' && !Array.isArray(question.answer) ? question.answer : {};
    this.save(question, { ...old, [name]: value });
  }

  drag(event: DragEvent, value: string) { event.dataTransfer?.setData('text/plain', value); }

  drop(event: DragEvent, question: Question, slot: string, allowed: Options) {
    event.preventDefault();
    if (question.locked || this.busy) return;
    const first = event.dataTransfer?.getData('text/plain') ?? '';
    const option = Object.entries(allowed).find(([, label]) => label === first);
    if (option) this.changeSlot(question, slot, option[0]);
  }

  dropGroup(event: DragEvent, question: Question, group: string) {
    event.preventDefault();
    if (question.locked || this.busy) return;
    const tile = event.dataTransfer?.getData('text/plain') ?? '';
    if (!Object.hasOwn(question.slots, tile)) return;
    const selected = Object.entries(question.slots[tile]).find(([, label]) => label === group);
    if (selected) this.changeSlot(question, tile, selected[0]);
  }

  save(question: Question, answer: Answer, flagged = question.flagged) {
    if (question.locked || !this.exam) return;
    question.answer = answer;
    question.flagged = flagged;
    if (this.studentPreview) return;
    const path = this.questionPath(question);
    const previous = this.drafts.get(path) ?? Promise.resolve();
    const pending = previous.then(async () => {
      const saved = await firstValueFrom(this.http.put<{ revision: number }>(this.base + path + '/draft',
        { answer, flagged, revision: question.revision }));
      question.revision = saved.revision;
    }).catch(failure => this.showError(failure));
    this.drafts.set(path, pending);
    void pending.finally(() => { if (this.drafts.get(path) === pending) this.drafts.delete(path); this.changes.markForCheck(); });
  }

  updateFlag(question: Question, flagged: boolean) {
    if (!question.locked) {
      this.save(question, question.answer, flagged);
      return;
    }
    if (this.studentPreview || !this.attempt) return;
    void this.run(async () => {
      const result = await firstValueFrom(this.http.put<{ flagged: boolean }>(
        this.base + this.questionPath(question) + '/submitted-flag', { flagged }));
      question.flagged = result.flagged;
    });
  }

  async nextQuestion() {
    if (this.studentPreview) {
      await this.navigate(this.index + 1);
      return;
    }
    if (!this.attempt || this.busy) return;
    if (!this.atStageEnd) {
      await this.navigate(this.index + 1);
      return;
    }
    await this.run(async () => {
      await Promise.all(this.drafts.values());
      const state = this.attempt!;
      this.attempt = await this.post<Attempt>('/attempts/' + state.id + '/finish-stage/' + state.stage, {});
      if (this.attempt.sessionBPending) {
        this.attempt = await this.post<Attempt>('/attempts/' + state.id + '/start-session-b', {});
      }
      if (this.attempt.items.length) await this.selectCurrent();
      else this.focusTransition();
    });
  }

  async startSessionB() {
    if (!this.attempt?.sessionBPending) return;
    await this.run(async () => {
      this.attempt = await this.post<Attempt>('/attempts/' + this.attempt!.id + '/start-session-b', {});
      await this.selectCurrent();
    });
  }

  private focusTransition() {
    this.changes.markForCheck();
    window.requestAnimationFrame(() => document.getElementById('exam-transition-heading')?.focus());
  }

  async back() {
    await this.run(async () => {
      await Promise.all(this.drafts.values());
      this.attempt = undefined;
      this.activeTool = null;
      this.navigatorOpen = false;
      await this.load();
    });
  }

  async openDashboard(id: number) {
    await this.run(() => this.loadTeacherDashboard(id));
  }

  private async loadTeacherDashboard(id: number) {
    const data = await this.get<Dashboard>('/assignments/' + id + '/dashboard');
    this.dashboard = data;
    this.report = undefined;
    this.selectedAttempt = undefined;
    this.rosterFilter = data.students.length === 1 ? data.students[0].id : 0;
    window.clearInterval(this.refreshTimer);
    this.refreshTimer = window.setInterval(() => {
      if (!this.busy && this.dashboard?.assignment.id === id) {
        void this.get<Dashboard>('/assignments/' + id + '/dashboard').then(updated => {
          if (this.dashboard?.assignment.id === id) {
            this.dashboard = updated;
            this.changes.markForCheck();
          }
        }).catch(failure => this.showError(failure));
      }
    }, 8000);
  }

  chooseReportStudent(id: number) {
    this.rosterFilter = id;
    this.report = undefined;
    this.selectedAttempt = undefined;
  }

  studentName(id: number): string {
    const student = this.dashboard?.students.find(entry => entry.id === id);
    return student ? student.first_name + ' ' + student.last_name : 'Student';
  }

  async openReport(id: number, focus = true) {
    await this.run(async () => {
      this.report = await this.get<Report[]>('/teacher/attempts/' + id);
      this.selectedAttempt = id;
      if (focus) {
        this.changes.markForCheck();
        window.requestAnimationFrame(() => document.getElementById('eqao-answers')?.focus());
      }
    });
  }

  display(question: Question, answer: Answer): string {
    if (answer === null) return '—';
    if (Array.isArray(answer)) return answer.map(id => question.choices[id] ?? id).join(', ');
    if (typeof answer === 'object') return Object.entries(answer)
      .map(([key, id]) => key + ': ' + (question.slots[key]?.[id] ?? id)).join(' / ');
    return question.choices[answer] ?? answer;
  }

  private async loadAttempt(id: number, questionId?: string) {
    this.attempt = await this.get<Attempt>('/attempts/' + id);
    if (this.attempt.items.length) await this.selectCurrent(questionId);
    else this.focusTransition();
  }

  private async selectCurrent(questionId?: string) {
    if (!this.attempt) return;
    const items = this.attempt.items;
    const preferred = items.findIndex(item => questionId ? item.id === questionId :
      item.stage === this.attempt!.stage && !item.locked);
    const stageFirst = items.findIndex(item => item.stage === this.attempt!.stage);
    await this.navigate(Math.max(0, preferred < 0 ? stageFirst : preferred));
  }

  private questionPath(question: Question) {
    return '/attempts/' + this.attempt!.id + '/questions/' + question.id;
  }

  private get<T>(path: string) { return firstValueFrom(this.http.get<T>(this.base + path)); }
  private post<T = unknown>(path: string, data: unknown) { return firstValueFrom(this.http.post<T>(this.base + path, data)); }
  private showError(failure: unknown) {
    this.error = failure instanceof HttpErrorResponse
      ? (failure.error?.message || (failure.status === 409 ? 'This action conflicts with a saved answer or exam setting.' :
        failure.status === 0 ? 'Connection lost. Reopen the attempt after reconnecting.' : 'Request could not be completed.'))
      : 'Request could not be completed.';
    this.changes.markForCheck();
  }
}

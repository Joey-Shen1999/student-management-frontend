import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { LucideChevronLeft, LucideChevronRight } from '@lucide/angular';
import { OSSLT_DEMO } from './osslt-demo';

@Component({
  selector: 'app-osslt-practice',
  imports: [RouterLink, LucideChevronLeft, LucideChevronRight],
  templateUrl: './osslt-practice.component.html',
  styleUrl: './osslt-practice.component.css',
})
export class OssltPracticeComponent {
  readonly teacherPreview = inject(ActivatedRoute).snapshot.data['teacherPreview'] === true;
  readonly officialPapers = [
    {
      name: 'Official Standard Practice Test',
      format: 'Session A and B · Selection, interactive and written questions',
      url: 'https://eqao.vretta.com/#/en/student/osslt-assessment/sample/886',
    },
    {
      name: 'Official Alternative Practice Test',
      format: 'Session A and B · Single-selection and written questions only',
      url: 'https://d1c1qqn86e6v14.cloudfront.net/#/en/student/osslt-assessment/sample/888',
    },
  ];
  readonly pages = OSSLT_DEMO.flatMap(session => session.sections.flatMap(section =>
    section.items.map(item => ({ session: session.label, section, item }))));
  readonly index = signal(0);
  readonly page = computed(() => this.pages[this.index()]);
  readonly answers = signal<Record<string, number[] | string>>({});
  readonly state = signal<'intro' | 'exam' | 'results'>('intro');
  readonly review = computed(() => this.pages.map(({ item }) => {
    const answer = this.answers()[item.id];
    if (item.kind === 'written') return { id: item.id, prompt: item.prompt, written: typeof answer === 'string' ? answer : '', correct: null, expected: '' };
    const selected = Array.isArray(answer) ? answer : [];
    return { id: item.id, prompt: item.prompt, written: null,
      correct: selected.length === item.key.length && item.key.every(key => selected.includes(key)),
      expected: item.key.map(key => item.options[key]).join(', ') };
  }));
  readonly objective = computed(() => this.review().filter(item => item.correct !== null));
  readonly correctCount = computed(() => this.objective().filter(item => item.correct).length);

  choose(option: number, checked: boolean) {
    const { item } = this.page();
    if (item.kind === 'written') return;
    const current = this.answers()[item.id];
    const selected = Array.isArray(current) ? current : [];
    this.setAnswer(item.id, item.kind === 'single' ? [option] :
      checked ? [...new Set([...selected, option])] : selected.filter(value => value !== option));
  }

  setAnswer(id: string, answer: number[] | string) {
    this.answers.update(current => ({ ...current, [id]: answer }));
  }

  selected(id: string, option: number) {
    const answer = this.answers()[id];
    return Array.isArray(answer) && answer.includes(option);
  }

  go(index: number) {
    this.index.set(index);
    requestAnimationFrame(() => document.getElementById('osslt-question')?.focus());
  }

  restart() {
    this.answers.set({});
    this.index.set(0);
    this.state.set('intro');
  }
}

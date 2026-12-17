import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../shared/i18n/translate.pipe';
import { uiText } from '../../shared/i18n/ui-translations';
import { EQAO_GRADE_9_MOCK } from '../eqao/eqao-exam-name';

@Component({
  selector: 'app-mock-exams',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './mock-exams.component.html',
  styleUrl: './mock-exams.component.css',
})
export class MockExamsComponent {
  readonly back = uiText('← 学生工作台', '← Student Dashboard');
  readonly title = uiText('模拟考试', 'Mock Exams');
  readonly eqao = uiText(EQAO_GRADE_9_MOCK.titleZh, EQAO_GRADE_9_MOCK.title);
  readonly courseCode = EQAO_GRADE_9_MOCK.courseCode;
  readonly english = uiText('考试语言为英语', 'Exam language: English');
  readonly open = uiText('进入考试', 'Open Exam');
  readonly osslt = uiText('OSSLT 练习', 'OSSLT Practice');
  readonly ossltDemo = uiText('流程测试版 · 非官方试题', 'Workflow demo · Not official questions');
}

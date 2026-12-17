import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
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
  readonly teacher = inject(ActivatedRoute).snapshot.data['teacher'] === true;
  readonly back = this.teacher ? uiText('教师工作台', 'Teacher Dashboard') : uiText('学生工作台', 'Student Dashboard');
  readonly title = uiText('模拟考试', 'Mock Exams');
  readonly eqao = uiText(EQAO_GRADE_9_MOCK.titleZh, EQAO_GRADE_9_MOCK.title);
  readonly courseCode = EQAO_GRADE_9_MOCK.courseCode;
  readonly english = uiText('考试语言为英语', 'Exam language: English');
  readonly open = uiText('进入分类', 'Open Category');
  readonly ossltDemo = uiText('官方标准版、替代版与站内示例', 'Official standard and alternative tests · In-site demo');
}

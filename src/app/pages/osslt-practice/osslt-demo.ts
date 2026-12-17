type Item =
  | { id: string; kind: 'single' | 'multiple'; prompt: string; options: string[]; key: number[] }
  | { id: string; kind: 'written'; prompt: string };

interface Section { label: string; passageTitle?: string; passage?: string[]; items: Item[] }
interface Session { label: string; sections: Section[] }

export const OSSLT_DEMO: Session[] = [
  {
    label: 'Session A',
    sections: [{
      label: 'Reading', passageTitle: 'A Library of Tools',
      passage: [
        'On Saturday mornings, the community centre lends tools as well as books. Its volunteers noticed that many neighbours needed a drill or a wrench for only one small job, so they began collecting equipment for people to share.',
        'Before borrowing a tool, members attend a short safety demonstration. Volunteers also record which items are requested most often so the centre can decide what to add next.',
      ],
      items: [
        { id: 'A1', kind: 'single', prompt: 'Why did the volunteers begin collecting tools?',
          options: ['To replace the books', 'To help neighbours share equipment', 'To sell equipment', 'To shorten opening hours'], key: [1] },
        { id: 'A2', kind: 'multiple', prompt: 'Which two steps does the passage describe?',
          options: ['A safety demonstration', 'A weekly repair contest', 'Tracking requests', 'A delivery service'], key: [0, 2] },
        { id: 'A3', kind: 'written', prompt: 'Explain how tracking requests could help the centre. Use a detail from the passage.' },
      ],
    }],
  },
  {
    label: 'Session B',
    sections: [
      { label: 'Writing conventions', items: [
        { id: 'B1', kind: 'single', prompt: 'Which sentence is punctuated correctly?',
          options: ['Before the meeting we, checked the room.', 'Before the meeting, we checked the room.',
            'Before, the meeting we checked the room.', 'Before the meeting we checked, the room.'], key: [1] },
      ] },
      { label: 'Opinion writing', items: [
        { id: 'B2', kind: 'written', prompt: 'Should schools set aside time for student-led clubs during the school day? State your opinion and support it with specific reasons and examples.' },
      ] },
    ],
  },
];

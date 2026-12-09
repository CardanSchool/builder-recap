// Datos de ejemplo de la edición Live (los que calcula la web de Cardan School para un alumno). Inventados.
const ses = (course, title, concepts, built, commands) => ({ course, title, concepts, built, commands });
export const liveSample = () => ({
  edition: 'live', year: 2026, user: 'Alex', options: { hours: 'directo', cmp: 'arriba' },
  live: { label: 'Octubre 2026', weeks: 8, hour: 19, hoursPer: 1, sessions: [['15', 'oct'], ['20', 'oct'], ['27', 'oct']], attended: [0, 2], recordings: [1] },
  courses: [{ name: 'Agentes en Local', videos: [25, 25], ex: [8, 8] }, { name: 'Digital Workers', videos: [2, 8], ex: [0, 5] }],
  videoHours: null, questions: { asked: 3, resolved: 2 }, quiz: { answered: 40, firstTry: 0.8 },
  exams: { taken: 2, avg: 8.4, best: 9, podium: false }, sense: { answered: 10, bestStreak: 5 },
  rhythm: { peakHour: 22, day: 'domingo', activeDays: 20, hours: Array(24).fill(1) }, cohort: { people: 12, exAvg: 9, exP90: 13, examAvg: 7.2 },
  learn: {
    sessions: [
      ses('Agentes en Local', 'Tu primer agente', ['Claude Code', 'Agente', 'Tools'], ['Instala Claude Code'], ['claude', 'pwd']),
      ses('Agentes en Local', 'Un agente que te conoce', ['CLAUDE.md', 'Skills'], ['Tu propio CLAUDE.md'], ['/init']),
      ses('Arquitectura Software para Product People', 'De tu ordenador a producción', ['Git', 'GitHub', 'Vercel'], [], ['git push origin rama']),
    ],
    tools: ['Claude Code', 'Git', 'GitHub', 'Vercel'],
    layers: [{ name: 'En producción', detail: 'GitHub · Vercel' }],
  },
});
